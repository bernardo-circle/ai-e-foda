CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  day TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT '',
  place TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  featured INTEGER NOT NULL DEFAULT 0 CHECK(featured IN (0,1))
);

CREATE TABLE replies (
  event INTEGER REFERENCES events ON DELETE CASCADE,
  person TEXT NOT NULL,
  name TEXT NOT NULL,
  going INTEGER NOT NULL CHECK(going IN (0,1,2)),
  PRIMARY KEY (event, person)
);

CREATE TABLE game_highscores (
  person TEXT PRIMARY KEY,
  score INTEGER NOT NULL CHECK(score >= 0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO events(title, day, time, place, featured)
VALUES('Evento de teste — ambiente de prévia', date('now', '+7 days'), '19:00', 'Só no ambiente de teste', 1);
