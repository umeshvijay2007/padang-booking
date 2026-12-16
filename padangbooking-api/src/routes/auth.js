const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../config/db");
const { signToken, requireAuth } = require("../middleware/auth");
const { buildDefaultConfig, seedVenueData } = require("../utils/seed");

const router = express.Router();

const PHONE_RE = /^[0-9+\-\s]{9,14}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TRIAL_DAYS = 30;

// POST /api/auth/trial-signup
router.post("/trial-signup", async (req, res) => {
  const venue = String(req.body.venue || "").trim();
  const name = String(req.body.name || "").trim();
  const phone = String(req.body.phone || "").trim();
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();
  const pass = String(req.body.pass || "");

  if (!venue) return res.status(400).json({ error: "Enter your venue's name." });
  if (!name) return res.status(400).json({ error: "Enter your name." });
  if (!PHONE_RE.test(phone))
    return res
      .status(400)
      .json({ error: "Enter a WhatsApp number with 9 to 12 digits." });
  if (!EMAIL_RE.test(email))
    return res
      .status(400)
      .json({ error: "Enter an email address like name@example.com." });
  if (pass.length < 8)
    return res
      .status(400)
      .json({ error: "Use a password with at least 8 characters." });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [existing] = await conn.query(
      "SELECT id FROM venues WHERE email = ?",
      [email]
    );
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        error: "There's already an account with this email. Log in instead.",
      });
    }

    const now = new Date();
    const ends = new Date(now.getTime() + TRIAL_DAYS * 864e5);
    const trialSql = ends.toISOString().slice(0, 19).replace("T", " ");
    const passwordHash = await bcrypt.hash(pass, 8);
    const defaultCfg = buildDefaultConfig();
    const venuePay = {
      bank: "Maybank",
      name: venue,
      acct: "5123 4567 8901",
      qr: null,
      sample: true,
    };

    const [ins] = await conn.query(
      `INSERT INTO venues (name, owner_name, phone, email, password_hash, trial_ends, sub_json, payments_json, alerts_json, venue_pay_json, config_json)
       VALUES (?, ?, ?, ?, ?, ?, NULL, '[]', '{}', ?, ?)`,
      [
        venue,
        name,
        phone,
        email,
        passwordHash,
        trialSql,
        JSON.stringify(venuePay),
        JSON.stringify(defaultCfg),
      ]
    );

    const venueId = ins.insertId;
    await seedVenueData(conn, venueId, {
      venue,
      name,
      phone,
      email,
      rawPassword: pass,
    });

    await conn.commit();

    const token = signToken({ venueId, userId: "UOWN", role: "admin" });
    return res.status(201).json({
      token,
      account: {
        id: venueId,
        venue,
        name,
        phone,
        email,
        created: now.toISOString(),
        trialEnds: ends.toISOString(),
        sub: null,
        payments: [],
        alerts: {},
        venuePay,
      },
      user: {
        id: "UOWN",
        name,
        email,
        phone,
        role: "admin",
      },
    });
  } catch (err) {
    await conn.rollback();
    console.error("trial-signup error:", err);
    return res.status(500).json({ error: "Failed to create trial venue." });
  } finally {
    conn.release();
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();
  const pass = String(req.body.pass || "");
  const venueId = req.body.venueId ? Number(req.body.venueId) : null;

  if (!email || !pass) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    let rows;
    if (venueId) {
      [rows] = await pool.query(
        `SELECT u.*, v.id AS v_id, v.name AS v_name, v.owner_name, v.phone AS v_phone,
                v.email AS v_email, v.trial_ends, v.sub_json, v.payments_json, v.alerts_json, v.venue_pay_json, v.created_at AS v_created
         FROM users u
         JOIN venues v ON v.id = u.venue_id
         WHERE u.venue_id = ? AND u.email = ? LIMIT 1`,
        [venueId, email]
      );
    } else {
      [rows] = await pool.query(
        `SELECT u.*, v.id AS v_id, v.name AS v_name, v.owner_name, v.phone AS v_phone,
                v.email AS v_email, v.trial_ends, v.sub_json, v.payments_json, v.alerts_json, v.venue_pay_json, v.created_at AS v_created
         FROM users u
         JOIN venues v ON v.id = u.venue_id
         WHERE u.email = ?
         ORDER BY v.id DESC LIMIT 1`,
        [email]
      );
    }

    if (rows.length === 0) {
      return res.status(401).json({
        error:
          "That email and password don't match. Check them and try again.",
      });
    }

    const row = rows[0];
    const ok = await bcrypt.compare(pass, row.password_hash);
    if (!ok) {
      return res.status(401).json({
        error:
          "That email and password don't match. Check them and try again.",
      });
    }

    const parseJson = (v, fallback) => {
      if (v == null) return fallback;
      if (typeof v === "object") return v;
      try {
        return JSON.parse(v);
      } catch {
        return fallback;
      }
    };

    const token = signToken({
      venueId: row.v_id,
      userId: row.id,
      role: row.role,
    });

    return res.json({
      token,
      account: {
        id: row.v_id,
        venue: row.v_name,
        name: row.owner_name,
        phone: row.v_phone,
        email: row.v_email,
        created: row.v_created,
        trialEnds: new Date(row.trial_ends).toISOString(),
        sub: parseJson(row.sub_json, null),
        payments: parseJson(row.payments_json, []),
        alerts: parseJson(row.alerts_json, {}),
        venuePay: parseJson(row.venue_pay_json, null),
      },
      user: {
        id: row.id,
        name: row.name,
        team: row.team,
        phone: row.phone,
        email: row.email,
        role: row.role,
        bank: row.bank,
        acct: row.acct,
        credit: Number(row.credit),
        membership: parseJson(row.membership_json, null),
      },
    });
  } catch (err) {
    console.error("login error:", err);
    return res.status(500).json({ error: "Login failed." });
  }
});

// POST /api/auth/register (customer self-registration within active venue)
router.post("/register", async (req, res) => {
  const venueId = Number(req.body.venueId);
  const name = String(req.body.name || "").trim();
  const team = String(req.body.team || "").trim();
  const phone = String(req.body.phone || "").trim();
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();
  const pass = String(req.body.pass || "");

  if (!venueId) return res.status(400).json({ error: "Venue ID required." });
  if (!name) return res.status(400).json({ error: "Enter your full name." });
  if (!PHONE_RE.test(phone))
    return res.status(400).json({ error: "Enter a valid phone number." });
  if (!EMAIL_RE.test(email))
    return res.status(400).json({ error: "Enter a valid email address." });
  if (pass.length < 8)
    return res
      .status(400)
      .json({ error: "Password must be at least 8 characters." });

  try {
    const [existing] = await pool.query(
      "SELECT id FROM users WHERE venue_id = ? AND email = ?",
      [venueId, email]
    );
    if (existing.length > 0) {
      return res
        .status(409)
        .json({ error: "An account with this email already exists." });
    }

    const [cnt] = await pool.query(
      "SELECT COUNT(*) AS c FROM users WHERE venue_id = ?",
      [venueId]
    );
    const id = "U" + String(cnt[0].c + 10).padStart(2, "0");
    const passwordHash = await bcrypt.hash(pass, 8);

    await pool.query(
      `INSERT INTO users (id, venue_id, name, team, phone, email, role, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, 'customer', ?)`,
      [id, venueId, name, team, phone, email, passwordHash]
    );

    const token = signToken({ venueId, userId: id, role: "customer" });
    return res.status(201).json({
      token,
      user: {
        id,
        name,
        team,
        phone,
        email,
        role: "customer",
        bank: "",
        acct: "",
        credit: 0,
        membership: null,
      },
    });
  } catch (err) {
    console.error("register error:", err);
    return res.status(500).json({ error: "Registration failed." });
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, team, phone, email, role, bank, acct, credit, membership_json FROM users WHERE venue_id = ? AND id = ?",
      [req.auth.venueId, req.auth.userId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    const u = rows[0];
    return res.json({
      user: {
        id: u.id,
        name: u.name,
        team: u.team,
        phone: u.phone,
        email: u.email,
        role: u.role,
        bank: u.bank,
        acct: u.acct,
        credit: Number(u.credit),
        membership:
          typeof u.membership_json === "string"
            ? JSON.parse(u.membership_json)
            : u.membership_json,
      },
    });
  } catch (err) {
    console.error("me error:", err);
    return res.status(500).json({ error: "Failed to fetch profile" });
  }
});

router.patch("/me", requireAuth, async (req,res)=>{
    if(req.auth.role !== "customer"){
        return res.status(403).json({
            error:"Customer access only"
        });
    }

    const b=req.body||{};
    const allowed=["name","team","phone"];

    if(Object.keys(b).some(k=>!allowed.includes(k))){
        return res.status(400).json({
            error:"Unsupported profile fields"
        });
    }

    const name=typeof b.name==="string"?b.name.trim():"";
    const team=typeof b.team==="string"?b.team.trim():"";
    const phone=typeof b.phone==="string"?b.phone.trim():"";

    if(!name || name.length>100 ||
       team.length>100 || !PHONE_RE.test(phone)){
        return res.status(400).json({
            error:"Enter valid profile details"
        });
    }

    try{
        await pool.query(
            `UPDATE users
             SET name=?, team=?, phone=?
             WHERE venue_id=? AND id=?
             AND role='customer'`,
            [name,team,phone,
             req.auth.venueId,req.auth.userId]
        );

        return res.json({ok:true});

    }catch(err){
        console.error("Profile update error:",err);
        return res.status(500).json({
            error:"Profile update failed"
        });
    }
});

module.exports = router;
