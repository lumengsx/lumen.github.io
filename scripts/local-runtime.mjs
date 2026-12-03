import { DatabaseSync } from "node:sqlite";
import {
  readFileSync,
  mkdirSync,
  existsSync,
  writeFileSync,
  unlinkSync,
} from "node:fs";
import { Readable } from "node:stream";
export function database(path = ":memory:") {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys=ON;");
  const wrapper = {
    prepare(sql) {
      const statement = db.prepare(sql);
      let args = [];
      return {
        bind(...a) {
          args = a;
          return this;
        },
        async first() {
          return statement.get(...args) || null;
        },
        async all() {
          return { results: statement.all(...args) };
        },
        async run() {
          const r = statement.run(...args);
          return { meta: { changes: Number(r.changes) } };
        },
      };
    },
    async batch(statements) {
      db.exec("BEGIN");
      try {
        const result = [];
        for (const s of statements) result.push(await s.run());
        db.exec("COMMIT");
        return result;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
    exec(sql) {
      db.exec(sql);
    },
    close() {
      db.close();
    },
  };
  return wrapper;
}
export function bucket(dir) {
  mkdirSync(dir, { recursive: true });
  return {
    async put(id, body) {
      const chunks = [];
      for await (const c of body) chunks.push(Buffer.from(c));
      writeFileSync(dir + "/" + id, Buffer.concat(chunks));
    },
    async delete(id) {
      if (existsSync(dir + "/" + id)) unlinkSync(dir + "/" + id);
    },
    async get(id, opts) {
      if (!existsSync(dir + "/" + id)) return null;
      const data = readFileSync(dir + "/" + id);
      const range = opts?.range?.get("range");
      if (range) {
        const m = range.match(/bytes=(\d+)-(\d*)/);
        if (m) {
          const offset = Number(m[1]),
            end = m[2] ? Number(m[2]) : data.length - 1;
          return {
            body: Readable.toWeb(
              Readable.from([data.subarray(offset, end + 1)]),
            ),
            size: data.length,
            range: { offset, length: end - offset + 1 },
          };
        }
      }
      return { body: Readable.toWeb(Readable.from([data])), size: data.length };
    },
  };
}
