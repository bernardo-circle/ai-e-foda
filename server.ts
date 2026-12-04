import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join } from "node:path";

import { members, muralHandler } from "./src/app";

const root = import.meta.dir;
export function openMural(path: string) {
  const db = new Database(path, { create: true, strict: true });
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS mural (id INTEGER PRIMARY KEY CHECK(id=1), token TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, day TEXT NOT NULL,
      time TEXT NOT NULL, place TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS replies (
      event INTEGER REFERENCES events ON DELETE CASCADE, person TEXT NOT NULL,
      name TEXT NOT NULL, going INTEGER NOT NULL, PRIMARY KEY (event, person)
    );
    CREATE TABLE IF NOT EXISTS game_highscores (
      person TEXT PRIMARY KEY, score INTEGER NOT NULL CHECK(score >= 0),
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const insert = db.query("INSERT INTO events(title,day,time,place) VALUES(?,?,?,?)");
  db.transaction(() => {
    if (db.query("PRAGMA user_version").get()?.user_version !== 0) return;
    db.query("INSERT OR IGNORE INTO mural VALUES(1,?)").run(crypto.randomUUID());
    // Retirar apenas os três exemplos originais que ninguém editou nem respondeu.
    const removeDemo = db.query(`DELETE FROM events WHERE id=? AND title=? AND version=1
      AND NOT EXISTS (SELECT 1 FROM replies WHERE event=events.id)`);
    removeDemo.run(1, "Churrasco na casa da Bia");
    removeDemo.run(2, "Cinema com a turma");
    removeDemo.run(3, "Pelada dos consagrados");
    for (const [day, title] of [
      ["2026-12-04", "Aniver Danilo"],
      ["2026-12-05", "Trêm do Samba"],
      ["2026-12-05", "Geral Feira de Futebol"],
      ["2026-12-06", "Crocoville"],
      ["2026-12-06", "Final Copa do Brasil"],
      ["2026-12-06", "Geral Feira de Futebol"],
    ] as const) {
      insert.run(title, day, "", "");
    }
    db.exec("PRAGMA user_version = 1");
  }).immediate();
  db.transaction(() => {
    if (db.query("PRAGMA user_version").get()?.user_version !== 1) return;
    db.exec(`ALTER TABLE events ADD COLUMN featured INTEGER NOT NULL DEFAULT 0 CHECK(featured IN (0,1));
      PRAGMA user_version = 2`);
  }).immediate();
  db.transaction(() => {
    if (db.query("PRAGMA user_version").get()?.user_version !== 2) return;
    // Os registros antigos usavam uma chave por navegador. Reúne os apelidos
    // reconhecidos e preserva respostas antigas que não identificam um membro.
    for (const row of db.query("SELECT rowid, * FROM replies ORDER BY rowid").all()) {
      const key = String(row.name).trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
      if (!Object.hasOwn(members, key)) continue;
      db.query("DELETE FROM replies WHERE rowid=?").run(row.rowid);
      db.query("INSERT OR REPLACE INTO replies(event,person,name,going) VALUES(?,?,?,?)")
        .run(row.event, key, members[key], row.going);
    }
    db.exec("PRAGMA user_version = 3");
  }).immediate();
  const { token } = db.query("SELECT token FROM mural").get() as { token: string };
  const base = `/m/${token}/`;
  const handle = muralHandler({
    rows: async (sql, ...values) => db.query(sql).all(...values),
    write: async (sql, ...values) => db.query(sql).run(...values).changes,
  }, base, name => new Response(Bun.file(join(root, "public", name))));
  return { db, base, handle };
}

if (import.meta.main) {
  mkdirSync(join(root, ".local"), { recursive: true });
  const mural = openMural(join(root, ".local", "mural.sqlite"));
  const server = Bun.serve({ hostname: "0.0.0.0", port: Number(process.env.PORT || 4173),
    maxRequestBodySize: 8192, fetch: mural.handle });
  console.log(`No Mac: http://localhost:${server.port}${mural.base}`);
  for (const network of Object.values(networkInterfaces()).flat())
    if (network?.family === "IPv4" && !network.internal)
      console.log(`Na rede: http://${network.address}:${server.port}${mural.base}`);
}
