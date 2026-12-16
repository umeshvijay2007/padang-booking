const express = require("express");
const pool = require("../config/db");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

// GET /api/reports — 7-day booking summary per field
router.get(
  "/",
  requireAuth,
  requireRole("admin", "owner"),
  async (req, res) => {
    const venueId = req.auth.venueId;
    const today = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const fmt = (d) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    const startDay = fmt(today);
    const endDate = new Date(today);
    endDate.setDate(endDate.getDate() + 6);
    const endDay = fmt(endDate);

    try {
      const [rows] = await pool.query(
        `SELECT f.id AS field_id, f.name AS field_name,
                COUNT(b.id) AS booked_slots,
                COALESCE(SUM(b.amount), 0) AS total_value,
                COALESCE(SUM(b.dep), 0) AS deposits_collected
         FROM fields f
         LEFT JOIN bookings b
           ON b.venue_id = f.venue_id
          AND b.field_id = f.id
          AND b.day BETWEEN ? AND ?
          AND b.status NOT IN ('cancelled', 'no-show')
         WHERE f.venue_id = ?
         GROUP BY f.id, f.name
         ORDER BY f.id ASC`,
        [startDay, endDay, venueId]
      );
      return res.json({ startDay, endDay, fields: rows });
    } catch (err) {
      console.error("GET /api/reports error:", err);
      return res.status(500).json({ error: "Failed to generate report" });
    }
  }
);

module.exports = router;
