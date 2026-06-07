const express       = require("express");
const db            = require("../config/db");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// All user routes require authentication
router.use(authMiddleware);

// ─── Helper: build user object with interests ──────────────────────────────────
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

// ─── GET /api/users ───────────────────────────────────────────────────────────
// Returns all users (except current user) with connection status + match count
router.get("/", async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { search, domain } = req.query;

    let query = `
      SELECT u.id, u.name, u.email, u.roll_number, u.year, u.branch,
             GROUP_CONCAT(DISTINCT i.name ORDER BY i.name SEPARATOR ',') AS interests
      FROM users u
      LEFT JOIN user_interests ui ON ui.user_id = u.id
      LEFT JOIN interests i       ON i.id = ui.interest_id
      WHERE u.id != ?
    `;
    const params = [currentUserId];

    if (search) {
      query += ` AND (u.name LIKE ? OR u.email LIKE ? OR u.branch LIKE ? OR u.roll_number LIKE ?)`;
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    if (domain) {
      query += ` AND u.id IN (
        SELECT ui2.user_id FROM user_interests ui2
        JOIN interests i2 ON i2.id = ui2.interest_id
        WHERE i2.name = ?
      )`;
      params.push(domain);
    }

    query += ` GROUP BY u.id ORDER BY u.name`;

    const [users] = await db.query(query, params);

    // Fetch current user's interests for match count
    const [myInterests] = await db.query(
      `SELECT i.name FROM user_interests ui
       JOIN interests i ON i.id = ui.interest_id
       WHERE ui.user_id = ?`,
      [currentUserId]
    );
    const myInterestNames = myInterests.map((r) => r.name);

    // Fetch current user's connections
    const [myConns] = await db.query(
      `SELECT receiver_id AS connected_id FROM connections WHERE requester_id = ?
       UNION
       SELECT requester_id AS connected_id FROM connections WHERE receiver_id = ?`,
      [currentUserId, currentUserId]
    );
    const connectedIds = new Set(myConns.map((r) => r.connected_id));

    const enriched = users.map((u) => {
      const userInterests = u.interests ? u.interests.split(",") : [];
      const matchCount = userInterests.filter((i) => myInterestNames.includes(i)).length;
      return {
        id:          u.id,
        name:        u.name,
        email:       u.email,
        rollNumber:  u.roll_number,
        year:        u.year,
        branch:      u.branch,
        interests:   userInterests,
        matchCount,
        isConnected: connectedIds.has(u.id),
      };
    });

    // Sort: connected last, then by match count desc
    enriched.sort((a, b) => b.matchCount - a.matchCount);

    res.json({ users: enriched, total: enriched.length });
  } catch (err) {
    console.error("Get users error:", err);
    res.status(500).json({ message: "Server error." });
  }
});

// ─── GET /api/users/domain-counts ─────────────────────────────────────────────
// Returns count of students per domain (excluding current user)
router.get("/domain-counts", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT i.name AS domain, COUNT(DISTINCT ui.user_id) AS count
       FROM interests i
       LEFT JOIN user_interests ui ON ui.interest_id = i.id AND ui.user_id != ?
       GROUP BY i.id, i.name
       ORDER BY i.name`,
      [req.user.id]
    );
    res.json({ domains: rows });
  } catch (err) {
    console.error("Domain counts error:", err);
    res.status(500).json({ message: "Server error." });
  }
});

// ─── GET /api/users/:id ────────────────────────────────────────────────────────
router.get("/:id", async (req, res) => {
  try {
    const user = await getUserWithInterests(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found." });
    res.json({ user });
  } catch (err) {
    console.error("Get user error:", err);
    res.status(500).json({ message: "Server error." });
  }
});

// ─── PUT /api/users/profile ────────────────────────────────────────────────────
// Update current user's profile
router.put("/profile", async (req, res) => {
  try {
    const { name, rollNumber, year, branch, interests = [] } = req.body;
    const userId = req.user.id;

    if (!name || !rollNumber || !year || !branch) {
      return res.status(400).json({ message: "Name, roll number, year, and branch are required." });
    }

    // Check roll number not taken by another user
    const [existing] = await db.query(
      "SELECT id FROM users WHERE roll_number = ? AND id != ?",
      [rollNumber, userId]
    );
    if (existing.length) {
      return res.status(409).json({ message: "Roll number already taken." });
    }

    // Update user
    await db.query(
      "UPDATE users SET name = ?, roll_number = ?, year = ?, branch = ? WHERE id = ?",
      [name, rollNumber, year, branch, userId]
    );

    // Replace interests
    await db.query("DELETE FROM user_interests WHERE user_id = ?", [userId]);

    if (interests.length > 0) {
      const [interestRows] = await db.query(
        "SELECT id FROM interests WHERE name IN (?)",
        [interests]
      );
      if (interestRows.length > 0) {
        const values = interestRows.map((i) => [userId, i.id]);
        await db.query("INSERT IGNORE INTO user_interests (user_id, interest_id) VALUES ?", [values]);
      }
    }

    const updatedUser = await getUserWithInterests(userId);
    res.json({ message: "Profile updated successfully.", user: updatedUser });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ message: "Server error." });
  }
});

module.exports = router;