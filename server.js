// server.js

const express = require("express");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "mysecret123";

// Middlewares
app.use(cors());
app.use(express.json());
// Serve files in the "public" folder (index.html, script.js, upi_qr.png, etc.)
app.use(express.static(path.join(__dirname, "public")));

// Database
const db = new sqlite3.Database(
  path.join(__dirname, "data.db"),
  sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
  (err) => {
    if (err) {
      console.error("Error opening database:", err.message);
    } else {
      console.log("Database connected");

      db.run(
        `CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          batch TEXT,
          roll TEXT,
          gold_roll TEXT,
          message TEXT,
          heart_poll TEXT,
          choco_poll TEXT,
          paid INTEGER DEFAULT 0,
          txn_id TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        (err2) => {
          if (err2) {
            console.error("Error creating table:", err2.message);
          } else {
            console.log("Table users is ready");
          }
        }
      );
    }
  }
);

// API: submit data
app.post("/api/submit", (req, res) => {
  const {
    batch,
    roll,
    goldRoll,
    message,
    heartPoll,
    chocoPoll,
    paid,
    txnId,
  } = req.body;

  console.log("SUBMIT BODY:", req.body);

  db.run(
    `INSERT INTO users (batch, roll, gold_roll, message, heart_poll, choco_poll, paid, txn_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      batch,
      roll,
      goldRoll,
      message,
      heartPoll,
      chocoPoll,
      paid ? 1 : 0,
      txnId || null,
    ],
    function (err) {
      if (err) {
        console.error("DB INSERT ERROR:", err);
        return res
          .status(500)
          .json({ success: false, error: err.message });
      }

      console.log("INSERT DONE, lastID =", this.lastID);
      res.json({ success: true });
    }
  );
});

// API: admin get all data
app.get("/admin", (req, res) => {
  const { password } = req.query;
  if (password !== ADMIN_PASSWORD) {
    return res
      .status(401)
      .json({ success: false, error: "Unauthorized" });
  }

  db.all(`SELECT * FROM users ORDER BY id DESC`, [], (err, rows) => {
    if (err) {
      console.error("DB SELECT ERROR:", err);
      return res
        .status(500)
        .json({ success: false, error: err.message });
    }
    res.json({ success: true, data: rows });
  });
});

// Example API: messages for a gold roll (if you need it later)
app.post("/api/my-messages", (req, res) => {
  const { batch, roll } = req.body;

  db.all(
    `SELECT * FROM users
     WHERE batch = ? AND gold_roll = ? AND heart_poll = 'yes'
     ORDER BY id DESC`,
    [batch, roll],
    (err, rows) => {
      if (err) {
        console.error("DB SELECT my-messages ERROR:", err);
        return res
          .status(500)
          .json({ success: false, error: err.message });
      }
      res.json({ success: true, data: rows });
    }
  );
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
