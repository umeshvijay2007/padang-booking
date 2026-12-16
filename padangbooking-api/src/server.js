require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const pool = require("./config/db");

const authRoutes = require("./routes/auth");
const stateRoutes = require("./routes/state");
const bookingsRoutes = require("./routes/bookings");
const reportsRoutes = require("./routes/reports");

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

// Ensure UTF-8 JSON responses across all endpoints
app.use((req, res, next) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  next();
});

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, db: "connected" });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/state", stateRoutes);
app.use("/api/bookings", bookingsRoutes);
app.use("/api/reports", reportsRoutes);

const { startBookingExpiry } = require("./utils/bookingExpiry");

app.listen(PORT, () => {
  startBookingExpiry();
  console.log(`PadangBooking API running on http://localhost:${PORT}`);
});
