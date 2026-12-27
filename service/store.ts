import { DatabaseSync } from 'node:sqlite'
import { ensure, type Task } from './types.ts'

export class Ledger {
  private db: DatabaseSync
  constructor(file: string, bindingHash: string) {
    this.db = new DatabaseSync(file)
    this.db.exec('PRAGMA busy_timeout=3000; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON;')
    this.db.exec(
      'CREATE TABLE IF NOT EXISTS scope(single INTEGER PRIMARY KEY CHECK(single=1), hash TEXT NOT NULL);' +
        'CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY, artifact TEXT COLLATE NOCASE UNIQUE, state TEXT NOT NULL);' +
        'CREATE TABLE IF NOT EXISTS history(seq INTEGER PRIMARY KEY, id TEXT REFERENCES tasks(id), round INTEGER, ' +
        'event TEXT, details TEXT, at TEXT DEFAULT CURRENT_TIMESTAMP);' +
        'CREATE TABLE IF NOT EXISTS evidence(ref TEXT PRIMARY KEY, id TEXT, round INTEGER);',
    )
    this.db.prepare('INSERT OR IGNORE INTO scope VALUES (1,?)').run(bindingHash)
    ensure(this.db.prepare('SELECT hash FROM scope').get()?.hash === bindingHash, 'binding_changed')
  }
  transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const value = fn()
      this.db.exec('COMMIT')
      return value
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }
  load(id: string): Task | undefined {
    const row = this.db.prepare('SELECT state FROM tasks WHERE id=?').get(id)
    return row && JSON.parse(String(row.state))
  }
  get(id: string): Task {
    const t = this.load(id)
    ensure(t, 'task_not_found')
    return t
  }
  save(t: Task, event: string, details: object = {}) {
    const other = this.db.prepare('SELECT id FROM tasks WHERE artifact=?').get(t.artifact)
    ensure(!other || other.id === t.id, 'artifact_in_use')
    for (const ref of [t.proof?.dispatch, t.proof?.message, t.proof?.reply]) {
      if (!ref) continue
      this.db.prepare('INSERT OR IGNORE INTO evidence VALUES (?,?,?)').run(ref, t.id, t.round)
      const previous = this.db.prepare('SELECT * FROM evidence WHERE ref=?').get(ref)
      ensure(previous?.id === t.id && previous.round === t.round, 'reused_native_receipt')
    }
    this.db
      .prepare(
        'INSERT INTO tasks VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state',
      )
      .run(t.id, t.artifact, JSON.stringify(t))
    this.db
      .prepare('INSERT INTO history(id,round,event,details) VALUES (?,?,?,?)')
      .run(t.id, t.round, event, JSON.stringify(details))
    return t
  }
  events(id: string, after: number) {
    this.get(id)
    return this.db
      .prepare('SELECT * FROM history WHERE id=? AND seq>? ORDER BY seq LIMIT 100')
      .all(id, after)
      .map((x) => ({ ...x, details: JSON.parse(String(x.details)) }))
  }
  close() {
    this.db.close()
  }
}
