-- "Estimate off? Flag meal": one row per flag, with the meal as the app had it.
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  device TEXT NOT NULL,
  entry_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  note TEXT,
  meal TEXT NOT NULL -- JSON: title, source, typed text and the foods with their numbers
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback (created_at);

-- Native-app beta waitlist. One row per email, so a second sign-up is a no-op.
CREATE TABLE IF NOT EXISTS waitlist (
  email TEXT PRIMARY KEY,
  platform TEXT NOT NULL, -- android, ios or other: which store invite to send
  device TEXT NOT NULL,
  created_at TEXT NOT NULL
);
