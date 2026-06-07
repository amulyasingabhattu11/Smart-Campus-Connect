const express = require("express");
const cors    = require("cors");
require("dotenv").config();

// Import DB (triggers connection test)
require("./config/db");

const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
// app.use(cors({
//   origin:      process.env.CLIENT_URL || "http://localhost:5173",
//   credentials: true,
// }));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/auth",        require("./routes/auth"));
app.use("/api/users",       require("./routes/users"));
app.use("/api/connections", require("./routes/connections"));
app.use("/api/interests",   require("./routes/interests"));

// ─── Health check ─────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "Student Collab API is running" });
});

// ─── 404 handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found.` });
});

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Internal server error." });
});

// ─── Start server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀  Server running on http://localhost:${PORT}`);
  console.log(`📡  API base: http://localhost:${PORT}/api`);
});