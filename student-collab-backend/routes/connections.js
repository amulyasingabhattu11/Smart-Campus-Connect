const express        = require("express");
const db             = require("../config/db");
const authMiddleware = require("../middleware/auth");

const router = express.Router();
router.use(authMiddleware);

// ─── GET /api/connections ─────────────────────────────────────────────────────
// Returns all connections for the current user
router.get("/", async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.roll_number, u.year, u.branch,
              GROUP_CONCAT(i.name ORDER BY i.name SEPARATOR ',') AS interests
       FROM connections c
       JOIN users u ON (
         (c.requester_id = ? AND u.id = c.receiver_id) OR
         (c.receiver_id  = ? AND u.id = c.requester_id)
       )
       LEFT JOIN user_interests ui ON ui.user_id = u.id
       LEFT JOIN interests i       ON i.id = ui.interest_id
       WHERE c.requester_id = ? OR c.receiver_id = ?
       GROUP BY u.id`,
      [userId, userId, userId, userId]
    );

    const connections = rows.map((u) => ({
      id:         u.id,
      name:       u.name,
      email:      u.email,
      rollNumber: u.roll_number,
      year:       u.year,
      branch:     u.branch,
      interests:  u.interests ? u.interests.split(",") : [],
    }));

    res.json({ connections, total: connections.length });
  } catch (err) {
    console.error("Get connections error:", err);
    res.status(500).json({ message: "Server error." });
  }
});

// ─── POST /api/connections/:targetId ─────────────────────────────────────────
// Connect with another user
router.post("/:targetId", async (req, res) => {
  try {
    const requesterId = req.user.id;
    const receiverId  = parseInt(req.params.targetId);

    if (requesterId === receiverId) {
      return res.status(400).json({ message: "You cannot connect with yourself." });
    }

    // Check target user exists
    const [target] = await db.query("SELECT id FROM users WHERE id = ?", [receiverId]);
    if (!target.length) {
      return res.status(404).json({ message: "User not found." });
    }

    // Check already connected
    const [existing] = await db.query(
      `SELECT id FROM connections
       WHERE (requester_id = ? AND receiver_id = ?)
          OR (requester_id = ? AND receiver_id = ?)`,
      [requesterId, receiverId, receiverId, requesterId]
    );
    if (existing.length) {
      return res.status(409).json({ message: "Already connected." });
    }

    await db.query(
      "INSERT INTO connections (requester_id, receiver_id, status) VALUES (?, ?, 'accepted')",
      [requesterId, receiverId]
    );

    res.status(201).json({ message: "Connected successfully.", connectedUserId: receiverId });
  } catch (err) {
    console.error("Connect error:", err);
    res.status(500).json({ message: "Server error." });
  }
});

// ─── DELETE /api/connections/:targetId ───────────────────────────────────────
// Disconnect from a user
router.delete("/:targetId", async (req, res) => {
  try {
    const requesterId = req.user.id;
    const receiverId  = parseInt(req.params.targetId);

    const [result] = await db.query(
      `DELETE FROM connections
       WHERE (requester_id = ? AND receiver_id = ?)
          OR (requester_id = ? AND receiver_id = ?)`,
      [requesterId, receiverId, receiverId, requesterId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Connection not found." });
    }

    res.json({ message: "Disconnected successfully." });
  } catch (err) {
    console.error("Disconnect error:", err);
    res.status(500).json({ message: "Server error." });
  }
});

module.exports = router;