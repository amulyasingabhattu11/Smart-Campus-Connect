const express        = require("express");
const db             = require("../config/db");
const authMiddleware = require("../middleware/auth");

const router = express.Router();
router.use(authMiddleware);

// ─── GET /api/interests ───────────────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT id, name FROM interests ORDER BY name");
    res.json({ interests: rows });
  } catch (err) {
    console.error("Get interests error:", err);
    res.status(500).json({ message: "Server error." });
  }
});

module.exports = router;