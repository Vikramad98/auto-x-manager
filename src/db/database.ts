import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'agent.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS posted_tweets (
      id TEXT PRIMARY KEY,
      text TEXT NOT NULL,
      posted_at INTEGER NOT NULL,
      topic TEXT,
      engagement_score INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS replied_mentions (
      mention_id TEXT PRIMARY KEY,
      reply_id TEXT,
      author_id TEXT NOT NULL,
      replied_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS followed_users (
      user_id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      followed_at INTEGER NOT NULL,
      unfollowed_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS engagement_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      target_id TEXT NOT NULL,
      metadata TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS content_topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic TEXT NOT NULL,
      last_used_at INTEGER,
      use_count INTEGER DEFAULT 0
    );
  `);
}

export function recordTweet(id: string, text: string, topic?: string): void {
  getDb().prepare(`
    INSERT OR IGNORE INTO posted_tweets (id, text, posted_at, topic)
    VALUES (?, ?, ?, ?)
  `).run(id, text, Date.now(), topic ?? null);
}

export function recordReply(mentionId: string, replyId: string, authorId: string): void {
  getDb().prepare(`
    INSERT OR IGNORE INTO replied_mentions (mention_id, reply_id, author_id, replied_at)
    VALUES (?, ?, ?, ?)
  `).run(mentionId, replyId, authorId, Date.now());
}

export function hasRepliedTo(mentionId: string): boolean {
  const row = getDb().prepare(
    'SELECT 1 FROM replied_mentions WHERE mention_id = ?'
  ).get(mentionId);
  return row !== undefined;
}

export function recordFollow(userId: string, username: string): void {
  getDb().prepare(`
    INSERT OR IGNORE INTO followed_users (user_id, username, followed_at)
    VALUES (?, ?, ?)
  `).run(userId, username, Date.now());
}

export function getFollowCountToday(): number {
  const since = Date.now() - 86400000;
  const row = getDb().prepare(
    'SELECT COUNT(*) as cnt FROM followed_users WHERE followed_at > ? AND unfollowed_at IS NULL'
  ).get(since) as { cnt: number };
  return row.cnt;
}

export function logEngagement(action: string, targetId: string, metadata?: object): void {
  getDb().prepare(`
    INSERT INTO engagement_log (action, target_id, metadata, created_at)
    VALUES (?, ?, ?, ?)
  `).run(action, targetId, metadata ? JSON.stringify(metadata) : null, Date.now());
}

export function getRecentTweetTopics(limit = 5): string[] {
  const rows = getDb().prepare(
    'SELECT topic FROM posted_tweets WHERE topic IS NOT NULL ORDER BY posted_at DESC LIMIT ?'
  ).all(limit) as { topic: string }[];
  return rows.map(r => r.topic);
}
