-- One row per (day, subject). A subject is "d:<device id>" or "i:<hashed ip>".
-- `day` is the calendar day in India (IST), so quotas reset at local midnight.
CREATE TABLE IF NOT EXISTS usage (
  day TEXT NOT NULL,
  subject TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, subject)
) WITHOUT ROWID;
