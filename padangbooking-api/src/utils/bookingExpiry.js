const pool = require("../config/db");

let running = false;

async function expireBookings() {
  if (running) return;
  running = true;

  try {
    const [result] = await pool.query(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE status = 'pending'
       AND dep = 0
       AND payment_submitted_at IS NULL
       AND expires_at IS NOT NULL
       AND expires_at <= CURRENT_TIMESTAMP`
    );

    if (result.affectedRows > 0) {
      console.log(
        "Expired bookings cancelled:",
        result.affectedRows
      );
    }

  } catch (err) {
    console.error("Booking expiry error:", err.message);
  } finally {
    running = false;
  }
}

function startBookingExpiry() {
  expireBookings();
  setInterval(expireBookings, 60000);
  console.log("Automatic booking expiry enabled");
}

module.exports = {
  expireBookings,
  startBookingExpiry
};