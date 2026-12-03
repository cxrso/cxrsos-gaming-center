CREATE TABLE IF NOT EXISTS usernames (
  username_key TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  claim_token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS usernames_created_at_idx ON usernames(created_at);
