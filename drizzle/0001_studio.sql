CREATE TABLE IF NOT EXISTS api_cache (id TEXT PRIMARY KEY, payload TEXT, fetched_at INTEGER NOT NULL DEFAULT 0, lease_until INTEGER NOT NULL DEFAULT 0, retry_at INTEGER NOT NULL DEFAULT 0, error TEXT);
CREATE TABLE IF NOT EXISTS resource_access (owner TEXT NOT NULL, account_id TEXT NOT NULL, resource_id TEXT NOT NULL, parent_id TEXT, kind TEXT NOT NULL, PRIMARY KEY(owner,account_id,resource_id));
CREATE TABLE IF NOT EXISTS upload_sessions (id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, duration REAL, expires_at INTEGER NOT NULL, completed_at INTEGER);
ALTER TABLE posts ADD COLUMN share_to_feed INTEGER NOT NULL DEFAULT 1;
CREATE INDEX IF NOT EXISTS resource_parent ON resource_access(owner,account_id,parent_id);
CREATE TABLE IF NOT EXISTS api_rate (id TEXT PRIMARY KEY, window_start INTEGER NOT NULL, calls INTEGER NOT NULL DEFAULT 0, blocked_until INTEGER NOT NULL DEFAULT 0);
