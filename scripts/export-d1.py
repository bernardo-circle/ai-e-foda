"""Exporta dados privados e esquema em uma única leitura consistente para um D1 vazio."""
from pathlib import Path
import sqlite3
import sys

root = Path(__file__).resolve().parents[1]
with sqlite3.connect((root / ".local/mural.sqlite").as_uri() + "?mode=ro", uri=True) as db:
    db.execute("BEGIN")
    if db.execute("PRAGMA user_version").fetchone()[0] != 3:
        sys.exit("Atualize o banco com bun server.ts antes de exportar.")
    for table in ("mural", "events", "replies"):
        ddl, = db.execute("SELECT sql FROM sqlite_schema WHERE type='table' AND name=?", (table,)).fetchone()
        print(ddl + ";")
        columns = [row[1] for row in db.execute(f"PRAGMA table_info({table})")]
        quoted = ", ".join(f"quote({col})" for col in columns)
        for values in db.execute(f"SELECT {quoted} FROM {table}"):
            print(f"INSERT INTO {table} ({', '.join(columns)}) VALUES ({', '.join(values)});")
    # IDs de eventos excluídos também não devem voltar a ser usados.
    sequence = db.execute("SELECT seq FROM sqlite_sequence WHERE name='events'").fetchone()
    highest, = db.execute("SELECT COALESCE(MAX(id),0) FROM events").fetchone()
    if sequence and sequence[0] > highest:
        # D1 não permite escrever diretamente nas tabelas internas do SQLite.
        last_id = int(sequence[0])
        print(f"INSERT INTO events(id,title,day,time,place) VALUES ({last_id},'','','','');")
        print(f"DELETE FROM events WHERE id={last_id};")
