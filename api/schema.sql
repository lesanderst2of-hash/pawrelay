PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS demos(
  id TEXT PRIMARY KEY, owner TEXT UNIQUE NOT NULL
);
CREATE TABLE IF NOT EXISTS projects(
  room TEXT REFERENCES demos ON DELETE CASCADE, id TEXT, data TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(room,id)
);
CREATE TABLE IF NOT EXISTS orders(
  id TEXT PRIMARY KEY, room TEXT NOT NULL, projectId TEXT NOT NULL, visitor TEXT NOT NULL,
  grossSen INTEGER NOT NULL CHECK(grossSen>0), feeSen INTEGER NOT NULL,
  netSen INTEGER NOT NULL CHECK(netSen>0 AND netSen=grossSen-feeSen),
  status TEXT NOT NULL CHECK(status IN ('pending','paid','refunded','expired','failed')),
  expiresAt TEXT NOT NULL, shareCode TEXT, createdAt TEXT NOT NULL,
  FOREIGN KEY(room,projectId) REFERENCES projects(room,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS balances ON orders(room,projectId,status);
CREATE INDEX IF NOT EXISTS pending ON orders(expiresAt) WHERE status='pending';
CREATE TABLE IF NOT EXISTS reversals(
  orderId TEXT PRIMARY KEY REFERENCES orders ON DELETE CASCADE,
  reversedNetSen INTEGER NOT NULL, createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shares(
  code TEXT PRIMARY KEY, room TEXT NOT NULL, projectId TEXT NOT NULL, creator TEXT NOT NULL,
  FOREIGN KEY(room,projectId) REFERENCES projects(room,id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS updates(
  id TEXT PRIMARY KEY, room TEXT NOT NULL, projectId TEXT NOT NULL, text TEXT NOT NULL, createdAt TEXT NOT NULL,
  FOREIGN KEY(room,projectId) REFERENCES projects(room,id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS requests(
  visitor TEXT, operation TEXT, key TEXT, payload TEXT NOT NULL, result TEXT NOT NULL,
  room TEXT REFERENCES demos ON DELETE CASCADE, PRIMARY KEY(visitor,operation,key)
);
CREATE TABLE IF NOT EXISTS events(
  eventId TEXT, visitor TEXT, room TEXT NOT NULL, projectId TEXT NOT NULL, type TEXT NOT NULL,
  day TEXT NOT NULL, code TEXT NOT NULL DEFAULT '', createdAt TEXT NOT NULL, accepted INTEGER NOT NULL,
  PRIMARY KEY(visitor,eventId), FOREIGN KEY(room,projectId) REFERENCES projects(room,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS counts ON events(room,projectId,type,day,visitor,accepted);


-- Aggregate counters only. No visitor IDs, filenames or relay URLs.
CREATE TABLE IF NOT EXISTS daily_usage(
 day TEXT NOT NULL,mode TEXT NOT NULL,requests INTEGER NOT NULL,cpuMicros INTEGER NOT NULL,
 rowsReturned INTEGER NOT NULL,rowsChanged INTEGER NOT NULL,imageBytes INTEGER NOT NULL,
 dbBytes INTEGER NOT NULL,errors INTEGER NOT NULL,lastSeen TEXT NOT NULL,
 PRIMARY KEY(day,mode)
);
-- Relay credit is decided atomically when the order is reserved. Side table: no orders rebuild.
CREATE TABLE IF NOT EXISTS attributions(
  orderId TEXT PRIMARY KEY REFERENCES orders ON DELETE CASCADE,
  createdAt TEXT NOT NULL
);
-- Legacy backfill (idempotent): only opens strictly earlier than the order; same-ms is ambiguous, excluded.
INSERT OR IGNORE INTO attributions(orderId,createdAt)
SELECT o.id,o.createdAt FROM orders o WHERE (SELECT user_version FROM pragma_user_version)<3 AND o.shareCode IS NOT NULL AND EXISTS(
  SELECT 1 FROM events e WHERE e.room=o.room AND e.projectId=o.projectId AND e.visitor=o.visitor
  AND e.type='relay_open' AND e.accepted=1 AND e.code=o.shareCode AND e.createdAt<o.createdAt);
PRAGMA user_version = 3;

CREATE INDEX IF NOT EXISTS checkout_window ON orders(room,projectId,visitor,createdAt);
