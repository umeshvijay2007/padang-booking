require("dotenv").config();
const pool = require("../config/db");

async function migrate() {
  const columns = [
    ["payment_reference", "VARCHAR(100) NULL"],
    ["payment_method", "VARCHAR(50) NULL"],
    ["payment_submitted_at", "TIMESTAMP NULL DEFAULT NULL"],
    ["deposit_required", "DECIMAL(10,2) NULL"],
    ["expires_at", "TIMESTAMP NULL DEFAULT NULL"]
  ];

  try {
    for (const [name, definition] of columns) {
      const [rows] = await pool.query(
        `SELECT COLUMN_NAME
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'bookings'
         AND COLUMN_NAME = ?`,
        [name]
      );

      if (!rows.length) {
        await pool.query(
          `ALTER TABLE bookings ADD COLUMN ${name} ${definition}`
        );

        console.log("Added:", name);
      } else {
        console.log("Already exists:", name);
      }
    }

    console.log("Payment migration completed successfully");

  } catch (err) {
    console.error("Migration failed:", err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

migrate();