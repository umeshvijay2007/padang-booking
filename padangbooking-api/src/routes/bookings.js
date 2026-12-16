const express = require("express");
const pool = require("../config/db");
const { calculatePrice } = require("../utils/pricing");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

// GET /api/bookings?day=YYYY-MM-DD
router.get("/", requireAuth, async (req, res) => {
  const venueId = req.auth.venueId;
  const { day } = req.query;
  try {

    let sql = "SELECT * FROM bookings WHERE venue_id = ?";
    const params = [venueId];

    if (req.auth.role === "customer") {
      if (!req.auth.userId) {
        return res.status(403).json({
          error: "Customer identity required"
        });
      }

      sql += " AND user_id = ?";
      params.push(req.auth.userId);

    } else if (!["admin", "owner"].includes(req.auth.role)) {
      return res.status(403).json({
        error: "Forbidden for your role"
      });
    }

    if (day) {
      sql += " AND day = ?";
      params.push(day);
    }

    sql += " ORDER BY day ASC, start_min ASC";

    const [rows] = await pool.query(sql, params);
    return res.json({ bookings: rows });
  } catch (err) {
    console.error("GET /api/bookings error:", err);
    return res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

// POST /api/bookings ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Create a booking with double-booking guard
router.post("/", requireAuth, async (req, res) => {
  const venueId = req.auth.venueId;
  const b = req.body || {};

  if (!["customer", "admin", "owner"].includes(req.auth.role)) {
    return res.status(403).json({ error: "Forbidden for your role" });
  }

  if (!b.field || !b.day || !Number.isInteger(b.start)) {
    return res.status(400).json({ error: "Invalid booking fields" });
  }

  const uid = req.auth.role === "customer"
    ? req.auth.userId
    : (b.uid || req.auth.userId);

  if (!uid) {
    return res.status(400).json({ error: "Customer identity required" });
  }

  let conn;

  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [venues] = await conn.query(
      "SELECT config_json FROM venues WHERE id = ? FOR UPDATE",
      [venueId]
    );

    if (!venues.length) {
      await conn.rollback();
      return res.status(404).json({ error: "Venue not found" });
    }

    const config = typeof venues[0].config_json === "string"
      ? JSON.parse(venues[0].config_json)
      : venues[0].config_json;

    const [users] = await conn.query(
      `SELECT membership_json, credit FROM users
       WHERE venue_id = ? AND id = ?
       AND role = 'customer' FOR UPDATE`,
      [venueId, uid]
    );

    if (!users.length) {
      await conn.rollback();
      return res.status(404).json({ error: "Customer not found" });
    }

    const raw = users[0].membership_json;
    const membership = typeof raw === "string"
      ? JSON.parse(raw) : raw;

    const now = new Date(Date.now() + 8 * 3600000);
    const today = now.toISOString().slice(0, 10);
    const date = new Date(b.day + "T00:00:00Z");

    if (!Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== b.day ||
        b.start < 0 || b.start >= 2880 ||
        date.getTime() + b.start * 60000 <= now.getTime()) {
      await conn.rollback();
      return res.status(400).json({ error: "Invalid booking time" });
    }

    const daysAhead = (
      date.getTime() -
      new Date(today + "T00:00:00Z").getTime()
    ) / 86400000;

    if (req.auth.role === "customer" &&
        daysAhead >= Number(config.window ?? 14)) {
      await conn.rollback();
      return res.status(400).json({ error: "Outside booking window" });
    }

    const [usage] = await conn.query(
      `SELECT COUNT(*) AS used FROM bookings
       WHERE venue_id = ? AND user_id = ?
       AND LEFT(day, 7) = ?
       AND status NOT IN ('cancelled', 'no-show')
       AND JSON_UNQUOTE(
         JSON_EXTRACT(disc_json, '$.kind')
       ) = 'member'`,
      [venueId, uid, b.day.slice(0, 7)]
    );

    let price;

    try {
      price = calculatePrice(
        config, b.field, b.day, b.start,
        {
          membership,
          memberUsed: Number(usage[0].used),
          code: b.code || b.promo?.code,
          answers: b.answers || {},
          today
        }
      );
    } catch (err) {
      await conn.rollback();
      return res.status(400).json({ error: err.message });
    }

    const [conflicts] = await conn.query(
      `SELECT id FROM bookings
       WHERE venue_id = ? AND field_id = ?
       AND status NOT IN ('cancelled', 'no-show')
       AND TIMESTAMPADD(MINUTE, start_min, CAST(day AS DATETIME))
           < TIMESTAMPADD(MINUTE, ?, CAST(? AS DATETIME))
       AND TIMESTAMPADD(MINUTE, end_min, CAST(day AS DATETIME))
           > TIMESTAMPADD(MINUTE, ?, CAST(? AS DATETIME))
       FOR UPDATE`,
      [venueId, b.field, price.end, b.day, price.start, b.day]
    );

    if (conflicts.length) {
      await conn.rollback();
      return res.status(409).json({
        error: "This slot is already booked"
      });
    }

    const id = require("crypto")
      .randomBytes(9).toString("hex");

    await conn.query(
      `INSERT INTO bookings
       (id, venue_id, field_id, user_id, day,
        start_min, end_min, base_amount, amount,
        dep, dep_by, bal, bal_by, status, via,
        disc_json, promo_json, extras_json, answers_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        venueId,
        b.field,
        uid,
        b.day,
        price.start,
        price.end,
        price.base,
        price.total,
        0,
        "",
        0,
        "",
        "pending",
        req.auth.role === "customer" ? "Online" : "Front desk",
        price.disc ? JSON.stringify(price.disc) : null,
        price.promo ? JSON.stringify(price.promo) : null,
        JSON.stringify(price.extras),
        JSON.stringify(b.answers || {})
      ]
    );

    if (price.promo) {
      const promo = config.promos.find(
        p => p.code === price.promo.code
      );

      if (promo) {
        promo.used = Number(promo.used || 0) + 1;

        await conn.query(
          "UPDATE venues SET config_json = ? WHERE id = ?",
          [JSON.stringify(config), venueId]
        );
      }
    }

        const availableCredit = Number(users[0].credit || 0);

const creditUsed =
    req.auth.role === "customer" &&
    b.useCredit === true &&
    price.deposit > 0 &&
    availableCredit >= price.deposit
        ? price.deposit
        : 0;

const depositPayable = price.deposit - creditUsed;

if (creditUsed > 0) {

    const [creditResult] = await conn.query(`
        UPDATE users
        SET credit = credit - ?
        WHERE venue_id = ?
          AND id = ?
          AND credit >= ?
    `,[creditUsed,venueId,uid,creditUsed]);

    if (creditResult.affectedRows !== 1) {
        await conn.rollback();
        return res.status(409).json({
            error:"Insufficient customer credit"
        });
    }

    await conn.query(`
        UPDATE bookings
        SET dep = ?, dep_by = 'credit'
        WHERE venue_id = ? AND id = ?
    `,[creditUsed,venueId,id]);

    await conn.query(`
        INSERT INTO activity_logs
        (venue_id,at_iso,user_id,text)
        VALUES (?,?,?,?)
    `,[
        venueId,
        new Date().toISOString(),
        uid,
        "CREDIT: Booking "+id+" | RM "+creditUsed
    ]);
}

await conn.query(
      `UPDATE bookings
       SET deposit_required = ?,
           expires_at = CASE
             WHEN via = 'Online' AND ? > 0
             THEN DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 30 MINUTE)
             ELSE NULL
           END,
           status = CASE
             WHEN ? = 0 THEN 'confirmed'
             ELSE status
           END
       WHERE venue_id = ? AND id = ?`,
      [price.deposit, depositPayable, depositPayable, venueId, id]
    );

await conn.commit();

    return res.status(201).json({
      ok: true,
      id,
      amount: price.total,
      depositRequired: depositPayable, creditUsed: creditUsed,
      status: depositPayable === 0 ? "confirmed" : "pending"
    });

  } catch (err) {
    if (conn) await conn.rollback();

    console.error("POST booking error:", err);

    return res.status(500).json({
      error: "Failed to create booking"
    });

  } finally {
    if (conn) conn.release();
  }
});

// PATCH /api/bookings/:id
router.patch("/:id", requireAuth,
  requireRole("admin", "owner"), async (req, res) => {

  const venueId = req.auth.venueId;
  const bookingId = req.params.id;
  const b = req.body || {};

  const allowed = ["status"];

  if (Object.keys(b).some(k => !allowed.includes(k))) {
    return res.status(400).json({
      error: "Use a dedicated endpoint for booking or payment changes"
    });
  }

  if (!["cancelled", "completed", "no-show"].includes(b.status)) {
    return res.status(400).json({
      error: "Invalid status update"
    });
  }

  let conn;

  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    await conn.query(
      "SELECT id FROM venues WHERE id = ? FOR UPDATE",
      [venueId]
    );

    const [rows] = await conn.query(
      `SELECT * FROM bookings
       WHERE venue_id = ? AND id = ? FOR UPDATE`,
      [venueId, bookingId]
    );

    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({
        error: "Booking not found"
      });
    }

    const old=rows[0];

if(b.status==="completed"){

    const remaining=Math.max(
        0,
        Number(old.amount)-Number(old.dep)-Number(old.bal)
    );

    if(remaining>0.005){
        await conn.rollback();

        return res.status(409).json({
            error:"Outstanding balance must be paid"
        });
    }

    const endTime=new Date(
        String(old.day).slice(0,10)+"T00:00:00Z"
    ).getTime()+Number(old.end_min)*60000;

    if(!Number.isFinite(endTime) ||
       endTime>Date.now()+8*3600000){

        await conn.rollback();

        return res.status(409).json({
            error:"The booking session has not ended"
        });
    }
}

    const transitions = {
      pending: ["cancelled"],
      confirmed: ["cancelled", "completed", "no-show"],
      completed: [],
      cancelled: [],
      "no-show": []
    };

    if (!(transitions[old.status] || []).includes(b.status)) {
      await conn.rollback();
      return res.status(409).json({
        error: "Invalid booking status transition"
      });
    }

        if (b.status === "no-show") {

      const now = Date.now() + 8 * 3600000;

      const endTime =
        new Date(old.day + "T00:00:00Z").getTime() +
        Number(old.end_min) * 60000;

      if (!Number.isFinite(endTime) || now < endTime) {
        await conn.rollback();
        return res.status(400).json({
          error: "No-show can only be recorded after the booking ends"
        });
      }

      if (
    Number(old.bal || 0) > 0 ||
    Number(old.dep || 0) <= 0 ||
    Number(old.amount) - Number(old.dep || 0) <= 0.005
) {
        await conn.rollback();
        return res.status(400).json({
          error: "Booking has balance payments and requires manual review"
        });
      }

      await conn.query(
        `UPDATE bookings
         SET status = 'no-show',
             forfeited = CASE WHEN dep > 0 THEN 1 ELSE 0 END,
             expires_at = NULL
         WHERE venue_id = ? AND id = ?`,
        [venueId, bookingId]
      );

    } else {

      await conn.query(
        `UPDATE bookings SET status = ?
         WHERE venue_id = ? AND id = ?`,
        [b.status, venueId, bookingId]
      );

    }

    await conn.commit();

    return res.json({
      ok: true,
      id: bookingId,
      status: b.status
    });

  } catch (err) {
    if (conn) await conn.rollback();

    console.error("Booking update error:", err);

    return res.status(500).json({
      error: "Failed to update booking"
    });

  } finally {
    if (conn) conn.release();
  }
});

// GET /api/bookings/availability
router.get("/availability", requireAuth, async (req, res) => {
  const venueId = req.auth.venueId;
  const day = String(req.query.day || "");

  const date = new Date(day + "T00:00:00Z");

  if (!Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== day) {
    return res.status(400).json({
      error: "Valid date required (YYYY-MM-DD)"
    });
  }

  try {
    const [venues] = await pool.query(
      "SELECT config_json FROM venues WHERE id = ?",
      [venueId]
    );

    if (!venues.length) {
      return res.status(404).json({
        error: "Venue not found"
      });
    }

    const raw = venues[0].config_json;

    const config = typeof raw === "string"
      ? JSON.parse(raw) : raw;

    const [bookings] = await pool.query(
      `SELECT field_id, day, start_min, end_min
       FROM bookings
       WHERE venue_id = ?
       AND status NOT IN ('cancelled', 'no-show')
       AND day BETWEEN
         DATE_SUB(?, INTERVAL 2 DAY)
         AND DATE_ADD(?, INTERVAL 2 DAY)`,
      [venueId, day, day]
    );

    const weekday = date.getUTCDay();
    const now = new Date(Date.now() + 8 * 3600000);

    const today = new Date(
      now.toISOString().slice(0, 10) + "T00:00:00Z"
    );

    const daysAhead =
      (date.getTime() - today.getTime()) / 86400000;

    const courts = [];

    for (const field of config.fields || []) {
      if (field.active === false) continue;

      const type = config.types[field.type];

      if (!type) continue;

      const grid = type.grid[weekday] || {};

      const starts = Object.keys(grid)
        .map(Number)
        .filter(s => Number(grid[s]) > 0)
        .sort((a, b) => a - b);

      const slots = starts.map((start, i) => {
        const end = starts[i + 1] ??
          (start + (i > 0 ? start - starts[i - 1] : 120));

        const slotStart = date.getTime() + start * 60000;
        const slotEnd = date.getTime() + end * 60000;

        const blocked = (config.blocks || []).some(
          b => b.field === field.id &&
          b.day === day &&
          (b.start == null || b.start === start)
        );

        const booked = bookings.some(b => {
          if (b.field_id !== field.id) return false;

          const bookingDay = new Date(
            String(b.day).slice(0, 10) + "T00:00:00Z"
          ).getTime();

          const bookingStart =
            bookingDay + Number(b.start_min) * 60000;

          const bookingEnd =
            bookingDay + Number(b.end_min) * 60000;

          return bookingStart < slotEnd &&
                 bookingEnd > slotStart;
        });

        let status = "available";

        if (blocked) {
          status = "blocked";
        } else if (booked) {
          status = "booked";
        } else if (slotStart <= now.getTime()) {
          status = "expired";
        } else if (
          req.auth.role === "customer" &&
          daysAhead >= Number(config.window ?? 14)
        ) {
          status = "outside_window";
        }

        return {
          start,
          end,
          price: Number(grid[start]),
          status,
          available: status === "available"
        };
      });

      courts.push({
        id: field.id,
        name: field.name,
        type: field.type,
        size: field.size,
        slots
      });
    }

    return res.json({
      ok: true,
      day,
      deposit: config.deposit,
      courts
    });

  } catch (err) {
    console.error("Availability error:", err);

    return res.status(500).json({
      error: "Failed to fetch availability"
    });
  }
});

// Customer submits payment reference
router.post("/:id/submit-payment", requireAuth,
  requireRole("customer"), async (req, res) => {

  const { method, reference } = req.body || {};

  if (!["Bank transfer", "DuitNow QR"].includes(method)) {
    return res.status(400).json({
      error: "Invalid payment method"
    });
  }

  if (typeof reference !== "string" ||
      reference.trim().length < 4 ||
      reference.trim().length > 100 ||
      reference.includes(" | ")) {
    return res.status(400).json({
      error: "Invalid transaction reference"
    });
  }

  const ref = reference.trim().toUpperCase();
  const venueId = req.auth.venueId;
  const userId = req.auth.userId;
  const id = req.params.id;

  let conn;

  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    await conn.query(
      "SELECT id FROM venues WHERE id = ? FOR UPDATE",
      [venueId]
    );

    const [duplicates] = await conn.query(
      `SELECT id FROM activity_logs
       WHERE venue_id = ?
       AND text LIKE 'PAYMENT:%'
       AND SUBSTRING_INDEX(text, ' | ', 1) = ?
       LIMIT 1`,
      [venueId, "PAYMENT:" + ref]
    );

    if (duplicates.length) {
      await conn.rollback();

      return res.status(409).json({
        error: "Transaction reference already used"
      });
    }

    const [pendingDuplicates] = await conn.query(
      `SELECT id FROM bookings
       WHERE venue_id = ?
       AND id <> ?
       AND payment_reference = ?
       AND status = 'pending'
       AND payment_submitted_at IS NOT NULL
       LIMIT 1`,
      [venueId, id, ref]
    );

    if (pendingDuplicates.length) {
      await conn.rollback();

      return res.status(409).json({
        error: "Transaction reference already awaiting verification"
      });
    }

    const [result] = await conn.query(
      `UPDATE bookings
       SET payment_reference = ?,
           payment_method = ?,
           payment_submitted_at = CURRENT_TIMESTAMP
       WHERE venue_id = ?
       AND id = ?
       AND user_id = ?
       AND status = 'pending'
       AND dep = 0
       AND payment_submitted_at IS NULL
       AND expires_at > CURRENT_TIMESTAMP`,
      [ref, method, venueId, id, userId]
    );

    if (!result.affectedRows) {
      await conn.rollback();

      return res.status(409).json({
        error: "Booking expired or unavailable"
      });
    }

    await conn.commit();

    return res.json({
      ok: true,
      status: "pending",
      paymentStatus: "awaiting_verification"
    });

  } catch (err) {

    if (conn) await conn.rollback();

    console.error(err);

    return res.status(500).json({
      error: "Payment submission failed"
    });

  } finally {

    if (conn) conn.release();

  }
});

router.post("/:id/reject-payment", requireAuth,
  requireRole("admin"), async (req, res) => {

  const { reference } = req.body || {};

  if (typeof reference !== "string" ||
      reference.trim().length < 4 ||
      reference.trim().length > 100) {
    return res.status(400).json({
      error: "Invalid transaction reference"
    });
  }

  try {
    const [result] = await pool.query(
      `UPDATE bookings
       SET payment_reference = NULL,
           payment_method = NULL,
           payment_submitted_at = NULL,
           expires_at = TIMESTAMPADD(
             SECOND,
             LEAST(1800, TIMESTAMPDIFF(
               SECOND,
               DATE_ADD(UTC_TIMESTAMP(), INTERVAL 8 HOUR),
               TIMESTAMPADD(MINUTE, start_min, CAST(day AS DATETIME))
             )),
             CURRENT_TIMESTAMP
           )
       WHERE venue_id = ?
         AND id = ?
         AND status = 'pending'
         AND dep = 0
         AND bal = 0
         AND payment_submitted_at IS NOT NULL
         AND payment_reference = ?
         AND TIMESTAMPADD(MINUTE, start_min, CAST(day AS DATETIME))
             > DATE_ADD(UTC_TIMESTAMP(), INTERVAL 8 HOUR)`,
      [
        req.auth.venueId,
        req.params.id,
        reference.trim().toUpperCase()
      ]
    );

    if (!result.affectedRows) {
      return res.status(409).json({
        error: "Payment submission is no longer eligible for rejection"
      });
    }

    return res.json({
      ok: true,
      status: "pending",
      paymentStatus: "resubmission_required"
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: "Payment rejection failed"
    });
  }
});

// Admin verifies payment
router.post("/:id/confirm-payment", requireAuth,
  requireRole("admin"), async (req, res) => {

  const venueId = req.auth.venueId;
  const id = req.params.id;
  const { method, reference, receivedAmount } = req.body || {};

  if (!["Bank transfer", "DuitNow QR"].includes(method) ||
      typeof reference !== "string" ||
      reference.trim().length < 4 ||
      reference.trim().length > 100 ||
      reference.includes(" | ") ||
      typeof receivedAmount !== "number" ||
      !Number.isFinite(receivedAmount) ||
      receivedAmount <= 0) {
    return res.status(400).json({
      error: "Invalid payment details"
    });
  }

  let conn;

  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    await conn.query(
      "SELECT id FROM venues WHERE id = ? FOR UPDATE",
      [venueId]
    );

    const [rows] = await conn.query(
      `SELECT *,
       (expires_at IS NOT NULL AND
        expires_at <= CURRENT_TIMESTAMP) AS expired
       FROM bookings
       WHERE venue_id = ? AND id = ?
       FOR UPDATE`,
      [venueId, id]
    );

    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({
        error: "Booking not found"
      });
    }

    const booking = rows[0];

    if (booking.status !== "pending" ||
        Number(booking.dep) !== 0 ||
        (booking.expired && !booking.payment_submitted_at)) {
      await conn.rollback();
      return res.status(409).json({
        error: "Booking expired or already processed"
      });
    }

    const startTime = new Date(
      String(booking.day).slice(0, 10) + "T00:00:00Z"
    ).getTime() + Number(booking.start_min) * 60000;

    if (startTime <= Date.now() + 8 * 3600000) {
      await conn.rollback();
      return res.status(409).json({
        error: "Booking time has passed"
      });
    }

    const ref = reference.trim().toUpperCase();

    if (booking.via === "Online" &&
        (!booking.payment_submitted_at ||
         booking.payment_reference !== ref ||
         booking.payment_method !== method)) {
      await conn.rollback();
      return res.status(400).json({
        error: "Submitted payment details do not match"
      });
    }

    const deposit = Number(booking.deposit_required);

    if (booking.deposit_required == null ||
        deposit <= 0 ||
        Math.round(receivedAmount * 100) !==
        Math.round(deposit * 100)) {
      await conn.rollback();
      return res.status(400).json({
        error: "Incorrect deposit amount"
      });
    }

    const [duplicates] = await conn.query(
      `SELECT id FROM activity_logs
       WHERE venue_id = ?
       AND text LIKE 'PAYMENT:%'
       AND SUBSTRING_INDEX(text, ' | ', 1) = ?
       LIMIT 1`,
      [venueId, "PAYMENT:" + ref]
    );

    if (duplicates.length) {
      await conn.rollback();
      return res.status(409).json({
        error: "Transaction reference already used"
      });
    }

    await conn.query(
      `UPDATE bookings
       SET dep = ?,
           dep_by = ?,
           payment_reference = ?,
           payment_method = ?,
           status = 'confirmed',
           expires_at = NULL
       WHERE venue_id = ? AND id = ?`,
      [deposit, method, ref, method, venueId, id]
    );

    await conn.query(
      `INSERT INTO activity_logs
       (venue_id, at_iso, user_id, text)
       VALUES (?, ?, ?, ?)`,
      [
        venueId,
        new Date().toISOString(),
        req.auth.userId,
        "PAYMENT:" + ref + " | Booking " + id +
        " | RM " + deposit + " | " + method
      ]
    );

    await conn.commit();

    return res.json({
      ok: true,
      id,
      status: "confirmed",
      depositPaid: deposit,
      balance: Number(booking.amount) - deposit
    });

  } catch (err) {
    if (conn) await conn.rollback();
    console.error(err);
    return res.status(500).json({
      error: "Payment confirmation failed"
    });
  } finally {
    if (conn) conn.release();
  }
});

router.post("/:id/cancel", requireAuth,
requireRole("customer"), async (req,res)=>{

    try {

        const [result]=await pool.query(`
            UPDATE bookings
            SET status = 'cancelled',
                expires_at = NULL
            WHERE venue_id = ?
              AND id = ?
              AND user_id = ?
              AND status = 'pending'
              AND dep = 0
              AND payment_submitted_at IS NULL
              AND promo_json IS NULL
        `,[
            req.auth.venueId,
            req.params.id,
            req.auth.userId
        ]);

        if(!result.affectedRows){
            return res.status(409).json({
                error:"Booking cannot be cancelled online. Contact the front desk."
            });
        }

        return res.json({
            ok:true,
            id:req.params.id,
            status:"cancelled"
        });

    } catch(err){
        console.error("Cancellation error:",err);
        return res.status(500).json({
            error:"Cancellation failed"
        });
    }
});

router.post("/:id/collect-balance", requireAuth,
requireRole("admin"), async (req,res)=>{

    const {method,receivedAmount}=req.body||{};

    if(!["Cash","Bank transfer","DuitNow QR"].includes(method)){
        return res.status(400).json({
            error:"Invalid payment method"
        });
    }

    if(typeof receivedAmount!=="number" ||
       !Number.isFinite(receivedAmount) ||
       receivedAmount<=0){
        return res.status(400).json({
            error:"Invalid payment amount"
        });
    }

    let conn;

    try{
        conn=await pool.getConnection();
        await conn.beginTransaction();

        await conn.query(
            "SELECT id FROM venues WHERE id = ? FOR UPDATE",
            [req.auth.venueId]
        );

        const [rows]=await conn.query(`
            SELECT * FROM bookings
            WHERE venue_id = ? AND id = ?
            FOR UPDATE
        `,[req.auth.venueId,req.params.id]);

        if(!rows.length){
            await conn.rollback();
            return res.status(404).json({
                error:"Booking not found"
            });
        }

        const b=rows[0];

        if(b.status!=="confirmed"){
            await conn.rollback();
            return res.status(409).json({
                error:"Booking is not confirmed"
            });
        }

        const remaining=Math.max(
            0,Number(b.amount)-Number(b.dep)-Number(b.bal)
        );

        if(remaining<=0 ||
           Math.round(receivedAmount*100)!==
           Math.round(remaining*100)){
            await conn.rollback();
            return res.status(400).json({
                error:"Incorrect balance amount"
            });
        }

        await conn.query(`
            UPDATE bookings
            SET bal = bal + ?, bal_by = ?
            WHERE venue_id = ? AND id = ?
        `,[
            remaining,method,
            req.auth.venueId,req.params.id
        ]);

        await conn.query(`
            INSERT INTO activity_logs
            (venue_id,at_iso,user_id,text)
            VALUES (?,?,?,?)
        `,[
            req.auth.venueId,
            new Date().toISOString(),
            req.auth.userId,
            "BALANCE: Booking "+b.id+
            " | RM "+remaining+" | "+method
        ]);

        await conn.commit();

        return res.json({
            ok:true,
            id:b.id,
            balancePaid:remaining,
            remaining:0,
            status:"confirmed"
        });

    }catch(err){
        if(conn) await conn.rollback();

        console.error("Balance payment error:",err);

        return res.status(500).json({
            error:"Balance collection failed"
        });

    }finally{
        if(conn) conn.release();
    }
});

router.post("/:id/cancel-paid", requireAuth,
requireRole("admin"), async (req,res)=>{

    const venueId=req.auth.venueId;
    const id=req.params.id;

    let conn;

    try{

        conn=await pool.getConnection();
        await conn.beginTransaction();

        const [venues]=await conn.query(`
            SELECT config_json FROM venues
            WHERE id = ? FOR UPDATE
        `,[venueId]);

        if(!venues.length){
            await conn.rollback();
            return res.status(404).json({
                error:"Venue not found"
            });
        }

        const raw=venues[0].config_json;
        const cfg=typeof raw==="string"?JSON.parse(raw):raw;

        const [rows]=await conn.query(`
            SELECT * FROM bookings
            WHERE venue_id = ? AND id = ?
            FOR UPDATE
        `,[venueId,id]);

        if(!rows.length){
            await conn.rollback();
            return res.status(404).json({
                error:"Booking not found"
            });
        }

        const b=rows[0];
        const deposit=Number(b.dep);

        if(b.status!=="confirmed" ||
           deposit<=0 ||
           Number(b.bal)>0 ||
           b.refund ||
           b.forfeited){

            await conn.rollback();

            return res.status(409).json({
                error:"Booking requires manual review"
            });
        }

        const start=new Date(
            String(b.day).slice(0,10)+"T00:00:00Z"
        ).getTime()+Number(b.start_min)*60000;

        const hours=(start-(Date.now()+8*3600000))/3600000;
        const notice=Number(cfg.notice);

        if(!Number.isFinite(hours) ||
           hours<=0 ||
           !Number.isFinite(notice) ||
           notice<0 ||
           !["credit","choice"].includes(cfg.creditMode)){

            await conn.rollback();

            return res.status(400).json({
                error:"Invalid cancellation time or policy"
            });
        }

        const late=hours<notice;
        const refund=late?null:"owed";

        await conn.query(`
            UPDATE bookings
            SET status = 'cancelled',
                forfeited = ?,
                refund = ?,
                expires_at = NULL
            WHERE venue_id = ? AND id = ?
        `,[late,refund,venueId,id]);

        await conn.query(`
            INSERT INTO activity_logs
            (venue_id,at_iso,user_id,text)
            VALUES (?,?,?,?)
        `,[
            venueId,
            new Date().toISOString(),
            req.auth.userId,
            "CANCEL: Booking "+id+
            (late
                ?" | Deposit forfeited RM "+deposit
                :" | Return pending RM "+deposit)
        ]);

        await conn.commit();

        return res.json({
            ok:true,
            id,
            status:"cancelled",
            forfeited:late,
            refund,
            returnAmount:late?0:deposit
        });

    }catch(err){

        if(conn) await conn.rollback();

        console.error("Paid cancellation error:",err);

        return res.status(500).json({
            error:"Cancellation failed"
        });

    }finally{
        if(conn) conn.release();
    }
});

router.post("/:id/settle-refund", requireAuth,
requireRole("admin"), async (req,res)=>{

    const venueId=req.auth.venueId;
    const id=req.params.id;
    const {method,reference}=req.body||{};

    if(!["credit","bank"].includes(method)){
        return res.status(400).json({
            error:"Invalid refund method"
        });
    }

    if(method==="bank" &&
       (typeof reference!=="string" ||
        reference.trim().length<4 ||
        reference.trim().length>100)){
        return res.status(400).json({
            error:"Bank refund reference required"
        });
    }

    let conn;

    try{

        conn=await pool.getConnection();
        await conn.beginTransaction();

        const [venues]=await conn.query(`
            SELECT config_json FROM venues
            WHERE id = ? FOR UPDATE
        `,[venueId]);

        if(!venues.length){
            await conn.rollback();
            return res.status(404).json({
                error:"Venue not found"
            });
        }

        const raw=venues[0].config_json;
        const cfg=typeof raw==="string"
            ?JSON.parse(raw):raw;

        if(!["credit","choice"].includes(cfg.creditMode) ||
           (cfg.creditMode==="credit" && method==="bank")){
            await conn.rollback();
            return res.status(400).json({
                error:"Refund method not allowed by venue policy"
            });
        }

        const [rows]=await conn.query(`
            SELECT * FROM bookings
            WHERE venue_id = ? AND id = ?
            FOR UPDATE
        `,[venueId,id]);

        if(!rows.length){
            await conn.rollback();
            return res.status(404).json({
                error:"Booking not found"
            });
        }

        const b=rows[0];
        const amount=Number(b.dep);

        if(b.status!=="cancelled" ||
           b.refund!=="owed" ||
           b.forfeited ||
           Number(b.bal)>0 ||
           !Number.isFinite(amount) ||
           amount<=0){

            await conn.rollback();

            return res.status(409).json({
                error:"Refund unavailable or already settled"
            });
        }

        if(method==="credit"){

            const [result]=await conn.query(`
                UPDATE users
                SET credit = COALESCE(credit,0) + ?
                WHERE venue_id = ?
                  AND id = ?
                  AND role = 'customer'
            `,[amount,venueId,b.user_id]);

            if(result.affectedRows!==1){
                await conn.rollback();
                return res.status(404).json({
                    error:"Customer not found"
                });
            }

        }

        if(String(b.dep_by).toLowerCase()==="credit" &&
   method!=="credit"){

    await conn.rollback();

    return res.status(409).json({
        error:"Credit-funded deposits must return as credit"
    });
}

const refund=method==="credit"
            ?"credited":"paid";

        await conn.query(`
            UPDATE bookings
            SET refund = ?
            WHERE venue_id = ? AND id = ?
        `,[refund,venueId,id]);

        await conn.query(`
            INSERT INTO activity_logs
            (venue_id,at_iso,user_id,text)
            VALUES (?,?,?,?)
        `,[
            venueId,
            new Date().toISOString(),
            req.auth.userId,
            "REFUND: Booking "+id+
            " | RM "+amount+
            " | "+method+
            (method==="bank"
                ?" | Ref "+reference.trim():"")
        ]);

        await conn.commit();

        return res.json({
            ok:true,
            id,
            refund,
            amount,
            method
        });

    }catch(err){

        if(conn) await conn.rollback();

        console.error("Refund settlement error:",err);

        return res.status(500).json({
            error:"Refund settlement failed"
        });

    }finally{
        if(conn) conn.release();
    }
});


router.post("/:id/reschedule", requireAuth,
  requireRole("admin", "owner"), async (req, res) => {

  const venueId = req.auth.venueId;
  const id = req.params.id;
  const {day, start} = req.body || {};

  if (typeof day !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !Number.isInteger(start) ||
      start < 0 || start >= 2880) {
    return res.status(400).json({
      error: "Invalid date or time"
    });
  }

  let conn;

  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const reject = async (message, status = 400) => {
      await conn.rollback();
      return res.status(status).json({error: message});
    };

    const [venues] = await conn.query(
      "SELECT config_json FROM venues WHERE id = ? FOR UPDATE",
      [venueId]
    );

    if (!venues.length) {
      return await reject("Venue not found", 404);
    }

    const raw = venues[0].config_json;
    const config = typeof raw === "string"
      ? JSON.parse(raw) : raw;

    const [rows] = await conn.query(
      `SELECT * FROM bookings
       WHERE venue_id = ? AND id = ? FOR UPDATE`,
      [venueId, id]
    );

    if (!rows.length) {
      return await reject("Booking not found", 404);
    }

    const old = rows[0];

    if (old.status !== "confirmed" || old.series_id) {
      return await reject(
        "Only individual confirmed bookings can be moved"
      );
    }

    if (old.disc_json || old.promo_json) {
      return await reject(
        "Discounted bookings require manual review"
      );
    }

    const now = Date.now() + 8 * 3600000;

    const oldTime =
      new Date(old.day + "T00:00:00Z").getTime() +
      Number(old.start_min) * 60000;

    const date = new Date(day + "T00:00:00Z");

    if (!Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0,10) !== day ||
        !Number.isFinite(oldTime) ||
        oldTime <= now ||
        date.getTime() + start * 60000 <= now) {
      return await reject("Booking time must be in the future");
    }

    const notice = Number(config.notice ?? 48);

    if (!Number.isFinite(notice) || notice < 0 ||
        oldTime - now < notice * 3600000) {
      return await reject(
        "Late rescheduling requires manual review"
      );
    }

    const answers = typeof old.answers_json === "string"
      ? JSON.parse(old.answers_json)
      : old.answers_json || {};

    let price;

    try {
      price = calculatePrice(
        config, old.field_id, day, start,
        {
          answers,
          today: new Date(now).toISOString().slice(0,10)
        }
      );
    } catch (err) {
      return await reject(err.message);
    }

    if (Math.round(price.total * 100) !==
        Math.round(Number(old.amount) * 100) ||
        price.end - price.start !==
        Number(old.end_min) - Number(old.start_min)) {
      return await reject(
        "Choose a slot with the same price and duration"
      );
    }

    const [conflicts] = await conn.query(
      `SELECT id FROM bookings
       WHERE venue_id = ?
       AND field_id = ?
       AND id <> ?
       AND status NOT IN ('cancelled', 'no-show')
       AND TIMESTAMPADD(MINUTE, start_min, CAST(day AS DATETIME))
           < TIMESTAMPADD(MINUTE, ?, CAST(? AS DATETIME))
       AND TIMESTAMPADD(MINUTE, end_min, CAST(day AS DATETIME))
           > TIMESTAMPADD(MINUTE, ?, CAST(? AS DATETIME))
       FOR UPDATE`,
      [
        venueId, old.field_id, id,
        price.end, day, price.start, day
      ]
    );

    if (conflicts.length) {
      return await reject("This slot is already booked", 409);
    }

    await conn.query(
      `UPDATE bookings
       SET day = ?, start_min = ?, end_min = ?
       WHERE venue_id = ? AND id = ?`,
      [day, price.start, price.end, venueId, id]
    );

    await conn.commit();

    return res.json({
      ok: true,
      id,
      day,
      start: price.start,
      end: price.end,
      status: "confirmed"
    });

  } catch (err) {
    if (conn) await conn.rollback();
    console.error("Reschedule error:", err);

    return res.status(500).json({
      error: "Failed to reschedule booking"
    });

  } finally {
    if (conn) conn.release();
  }
});

module.exports = router;
