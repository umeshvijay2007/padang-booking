const express = require("express");
const pool = require("../config/db");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

const parseJson = (v, fallback) => {
  if (v == null) return fallback;
  if (typeof v === "object") return v;
  try {
    return JSON.parse(v);
  } catch {
    return fallback;
  }
};

// GET /api/state Ã¢â‚¬â€ Fetch full venue state from MySQL
router.get("/", requireAuth, requireRole("admin", "owner"), async (req, res) => {
  const venueId = req.auth.venueId;
  try {
    const [[venue]] = await pool.query("SELECT * FROM venues WHERE id = ?", [
      venueId,
    ]);
    if (!venue) return res.status(404).json({ error: "Venue not found" });

    const [users] = await pool.query(
      "SELECT id, name, team, phone, email, role, bank, acct, credit, membership_json FROM users WHERE venue_id = ?",
      [venueId]
    );
    const [bookings] = await pool.query(
      "SELECT * FROM bookings WHERE venue_id = ? ORDER BY day ASC, start_min ASC",
      [venueId]
    );
    const [waitlist] = await pool.query(
      "SELECT * FROM waitlist WHERE venue_id = ?",
      [venueId]
    );
    const [outbox] = await pool.query(
      "SELECT * FROM outbox_emails WHERE venue_id = ? ORDER BY at_iso DESC LIMIT 200",
      [venueId]
    );
    const [logs] = await pool.query(
      "SELECT at_iso AS at, user_id AS uid, text FROM activity_logs WHERE venue_id = ? ORDER BY id DESC LIMIT 400",
      [venueId]
    );
    const [sales] = await pool.query(
      "SELECT user_id AS uid, tier, price, at_iso AS at FROM member_sales WHERE venue_id = ?",
      [venueId]
    );

    return res.json({
      account: {
        id: venue.id,
        venue: venue.name,
        name: venue.owner_name,
        phone: venue.phone,
        email: venue.email,
        created: venue.created_at,
        trialEnds: new Date(venue.trial_ends).toISOString(),
        sub: parseJson(venue.sub_json, null),
        payments: parseJson(venue.payments_json, []),
        alerts: parseJson(venue.alerts_json, {}),
        venuePay: parseJson(venue.venue_pay_json, null),
      },
      config: parseJson(venue.config_json, {}),
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        team: u.team,
        phone: u.phone,
        email: u.email,
        role: u.role,
        bank: u.bank,
        acct: u.acct,
        credit: Number(u.credit),
        membership: parseJson(u.membership_json, null),
      })),
      bookings: bookings.map((b) => ({
        id: b.id,
        field: b.field_id,
        uid: b.user_id,
        day: b.day,
        start: b.start_min,
        end: b.end_min,
        base: Number(b.base_amount),
        amount: Number(b.amount),
        dep: Number(b.dep),
        depBy: b.dep_by,
        bal: Number(b.bal),
        balBy: b.bal_by,
        status: b.status,
        via: b.via,
        series: b.series_id,
        label: b.label,
        noDeposit: Boolean(b.no_deposit),
        forfeited: Boolean(b.forfeited),
        refund: b.refund,
        disc: parseJson(b.disc_json, null),
        promo: parseJson(b.promo_json, null),
        extras: parseJson(b.extras_json, []),
        answers: parseJson(b.answers_json, {}),
      })),
      waitlist: waitlist.map((w) => ({
        id: w.id,
        uid: w.user_id,
        field: w.field_id,
        day: w.day,
        start: w.start_min,
        at: w.at_iso,
        notified: Boolean(w.notified),
      })),
      outbox: outbox.map((m) => ({
        id: m.id,
        at: m.at_iso,
        kind: m.kind,
        to: m.to_email,
        uid: m.user_id,
        subject: m.subject,
        body: m.body,
      })),
      logs,
      sales: sales.map((s) => ({
        uid: s.uid,
        tier: s.tier,
        price: Number(s.price),
        at: s.at,
      })),
    });
  } catch (err) {
    console.error("GET /api/state error:", err);
    return res.status(500).json({ error: "Failed to load venue state" });
  }
});

// PUT /api/state/sync
router.put("/sync", requireAuth,
  requireRole("admin"), async (req, res) => {

  return res.status(409).json({
    error: "Bulk synchronization disabled. Use dedicated API endpoints."
  });

});

// PUT /api/state/config Ã¢â‚¬â€ Update venue configuration only (admin)
router.put(
  "/config",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    try {
      await pool.query("UPDATE venues SET config_json = ? WHERE id = ?", [
        JSON.stringify(req.body.config || {}),
        req.auth.venueId,
      ]);
      return res.json({ ok: true });
    } catch (err) {
      console.error("PUT /api/state/config error:", err);
      return res.status(500).json({ error: "Failed to save config" });
    }
  }
);

module.exports = router;
