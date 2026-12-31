-- The event log: one row for each event, such as a Jyutdle solved. Which events
-- and fields there are is decided in src/lib/tally/events.ts, so a new one
-- needs no migration.
CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  timestamp TEXT NOT NULL, -- UTC, such as 2027-01-04T13:05:22Z
  event TEXT NOT NULL,     -- Such as jyutdle-ended
  fields TEXT NOT NULL     -- JSON, and {} for none
);

-- A row may be deleted, such as a false event, but never changed
CREATE TRIGGER events_never_change BEFORE UPDATE ON events
BEGIN
  SELECT RAISE(ABORT, 'events never change');
END;
