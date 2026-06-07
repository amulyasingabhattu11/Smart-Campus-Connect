const express  = require("express");
const bcrypt   = require("bcryptjs");
const jwt      = require("jsonwebtoken");
const db       = require("../config/db");

const router = express.Router();

// ─── Helper: fetch full user with interests ───────────────────────────────────
async function getUserWithInterests(userId) {
  const [rows] = await db.query(
    `SELECT u.id, u.name, u.email, u.roll_number, u.year, u.branch, u.created_at,
            GROUP_CONCAT(i.name ORDER BY i.name SEPARATOR ',') AS interests
     FROM users u
     LEFT JOIN user_interests ui ON ui.user_id = u.id
     LEFT JOIN interests i       ON i.id = ui.interest_id
     WHERE u.id = ?
     GROUP BY u.id`,
    [userId]
  );
  if (!rows.length) return null;
  const user = rows[0];
  user.interests = user.interests ? user.interests.split(",") : [];
  return user;
}

// ─── POST /api/auth/register ──────────────────────────────────────────────────
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, rollNumber, year, branch, interests = [] } = req.body;

    if (!name || !email || !password || !rollNumber || !year || !branch) {
      return res.status(400).json({ message: "All fields are required." });
    }

    // Check duplicate email
    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length) {
      return res.status(409).json({ message: "Email already registered." });
    }

    // Check duplicate roll number
    const [existingRoll] = await db.query("SELECT id FROM users WHERE roll_number = ?", [rollNumber]);
    if (existingRoll.length) {
      return res.status(409).json({ message: "Roll number already registered." });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const [result] = await db.query(
      "INSERT INTO users (name, email, password, roll_number, year, branch) VALUES (?, ?, ?, ?, ?, ?)",
      [name, email, hashedPassword, rollNumber, year, branch]
    );
    const userId = result.insertId;

    // Insert interests
    if (interests.length > 0) {
      const [interestRows] = await db.query(
        "SELECT id, name FROM interests WHERE name IN (?)",
        [interests]
      );
      if (interestRows.length > 0) {
        const values = interestRows.map((i) => [userId, i.id]);
        await db.query("INSERT IGNORE INTO user_interests (user_id, interest_id) VALUES ?", [values]);
      }
    }

    const user = await getUserWithInterests(userId);

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    res.status(201).json({ message: "Account created successfully.", token, user });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Server error during registration." });
  }
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    // Find user
    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
    if (!rows.length) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const dbUser = rows[0];

    // Compare password
    const isMatch = await bcrypt.compare(password, dbUser.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = await getUserWithInterests(dbUser.id);

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    res.json({ message: "Login successful.", token, user });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error during login." });
  }
});

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
const authMiddleware = require("../middleware/auth");

router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await getUserWithInterests(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found." });
    res.json({ user });
  } catch (err) {
    console.error("Me error:", err);
    res.status(500).json({ message: "Server error." });
  }
});

module.exports = router;