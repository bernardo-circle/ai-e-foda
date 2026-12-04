export const members: Record<string, string> = {
  be: "Bê", bill: "Bill", marmota: "Marmota", fred: "Fred", danilo: "Danilo",
  jony: "Jony", luca: "Luca", musa: "Musa", sergio: "Sérgio", goba: "Goba",
};

function dayString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function text(value: unknown, max: number, required = false) {
  if (typeof value !== "string" || value.trim().length > max || (required && !value.trim()))
    throw new Error("Confira os campos e tente de novo.");
  return value.trim();
}

type SqlValue = string | number | null;
export interface MuralStore {
  rows(sql: string, ...values: SqlValue[]): Promise<Record<string, unknown>[]>;
  write(sql: string, ...values: SqlValue[]): Promise<number>;
}
const localClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function muralHandler(db: MuralStore, base: string, asset: (name: string) => Response | Promise<Response>) {
  const error = (message: string, status: number) => Response.json({ message }, { status });

  async function handle(req: Request) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith(base)) return new Response("Mural não encontrado.", { status: 404 });
    const route = url.pathname.slice(base.length);
    if (req.method === "GET" && route === "") {
      const page = await (await asset("index.html")).text();
      const alphabetical = Object.entries(members).sort(([, a], [, b]) => a.localeCompare(b, "pt-BR"));
      const choices = alphabetical.map(([id, name]) =>
        `<button type="button" data-member="${id}">${name}</button>`).join("\n");
      return new Response(page.replace("<!-- membros -->", choices), {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
      });
    }
    if (req.method === "GET" && ["mural.css", "mural.js", "dino.js", "deftone-stylus.otf"].includes(route)) {
      const file = await asset(route);
      const contentType = route.endsWith(".css") ? "text/css; charset=utf-8"
        : route.endsWith(".js") ? "text/javascript; charset=utf-8"
        : "font/otf";
      return new Response(file.body, { headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
      } });
    }
    const person = req.headers.get("X-Pessoa") || "";
    if (!Object.hasOwn(members, person)) return error("Escolha seu nome para entrar na programação.", 403);
    if (route === "games/highscores" && req.method === "GET") {
      const rows = await db.rows("SELECT person, score FROM game_highscores ORDER BY score DESC, person ASC");
      return Response.json(rows.map(row => ({
        person: String(row.person), name: members[String(row.person)], score: Number(row.score),
      })), { headers: { "Cache-Control": "no-store" } });
    }
    if (route === "games/highscore" && req.method === "POST") {
      if (req.headers.get("Origin") && req.headers.get("Origin") !== url.origin)
        return error("Origem inválida.", 403);
      if (req.headers.get("Content-Type") !== "application/json") return error("Envie JSON.", 415);
      try {
        const data = await req.json();
        const score = data?.score;
        if (!Number.isSafeInteger(score) || score < 0 || score > 100_000_000)
          return error("Pontuação inválida.", 400);
        const previous = await db.rows("SELECT score FROM game_highscores WHERE person=?", person);
        const oldBest = previous.length ? Number(previous[0].score) : -1;
        await db.write(`INSERT INTO game_highscores(person,score) VALUES(?,?)
          ON CONFLICT(person) DO UPDATE SET score=MAX(game_highscores.score,excluded.score),
          updated_at=CASE WHEN excluded.score > game_highscores.score THEN CURRENT_TIMESTAMP
            ELSE game_highscores.updated_at END`, person, score);
        const best = await db.rows("SELECT score FROM game_highscores WHERE person=?", person);
        return Response.json({ best: Number(best[0].score), isRecord: score > oldBest },
          { headers: { "Cache-Control": "no-store" } });
      } catch (err) {
        if (err instanceof SyntaxError) return error("Pontuação inválida.", 400);
        console.error(err);
        return error("Não foi possível salvar a pontuação.", 500);
      }
    }
    const match = /^events(?:\/([1-9]\d*)(\/reply)?)?$/.exec(route);
    if (!match) return error("Não encontrado.", 404);
    const id = Number(match[1]);
    if (req.method === "GET" && !id) {
      const [day, time] = localClock.format(new Date()).split(" ");
      const events = await db.rows(`SELECT e.*, (SELECT json_group_array(json_object(
        'name',name,'going',going,'mine',person = ?1) ORDER BY name)
        FROM replies WHERE event=e.id) AS replies FROM events e WHERE day > ?2 OR
        (day = ?2 AND (time = '' OR time >= ?3)) ORDER BY day, time, id`, person, day, time);
      return Response.json(events.map(event => ({ ...event, replies: JSON.parse(String(event.replies)) })),
        { headers: { "Cache-Control": "no-store" } });
    }
    if (req.headers.get("Origin") && req.headers.get("Origin") !== url.origin)
      return error("Origem inválida.", 403);
    if (req.headers.get("Content-Type") !== "application/json") return error("Envie JSON.", 415);
    try {
      const data = await req.json();
      if (!data || typeof data !== "object") return error("Dados inválidos.", 400);
      if (id && !(await db.rows("SELECT id FROM events WHERE id=?", id)).length) return error("Esse evento foi excluído.", 404);
      if (match[2] && (req.method === "PUT" || req.method === "DELETE")) {
        // Mantém os clientes anteriores, que enviavam true/false para Vou/Não vou.
        const going = typeof data.going === "boolean" ? Number(data.going) : data.going;
        if (![0, 1, 2].includes(going))
          return error("Resposta inválida.", 400);
        if (req.method === "DELETE") {
          // Não remove uma opção diferente que a pessoa já marcou em outro aparelho.
          await db.write("DELETE FROM replies WHERE event=? AND person=? AND going=?", id, person, going);
        } else {
          await db.write(`INSERT INTO replies VALUES(?,?,?,?) ON CONFLICT(event,person) DO UPDATE
            SET name=excluded.name, going=excluded.going`, id, person, members[person], going);
        }
      } else if (!match[2] && id && req.method === "DELETE") {
        if (!await db.write("DELETE FROM events WHERE id=? AND version=?", id, data.version))
          return error("O evento mudou. Feche e abra o convite de novo.", 409);
      } else if ((!id && req.method === "POST") || (id && !match[2] && req.method === "PUT")) {
        const title = text(data.title, 90, true), place = text(data.place, 160);
        const day = text(data.day, 10, true), time = text(data.time, 5);
        if (!/^\d{4}-\d\d-\d\d$/.test(day) || dayString(new Date(`${day}T12:00:00`)) !== day ||
            (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) return error("Confira a data e o horário.", 400);
        if (data.featured !== undefined && typeof data.featured !== "boolean")
          return error("Opção de destaque inválida.", 400);
        const featured = data.featured === undefined ? null : Number(data.featured);
        if (!id) await db.write("INSERT INTO events(title,day,time,place,featured) VALUES(?,?,?,?,?)",
          title, day, time, place, featured ?? 0);
        else if (!await db.write(`UPDATE events SET title=?,day=?,time=?,place=?,featured=COALESCE(?,featured),version=version+1
          WHERE id=? AND version=?`, title, day, time, place, featured, id, data.version))
          return error("Outra pessoa editou esse evento. Feche e abra o convite de novo.", 409);
      } else return error("Operação inválida.", 405);
      return new Response(null, { status: 204 });
    } catch (err) {
      if (err instanceof SyntaxError || (err instanceof Error && err.message === "Confira os campos e tente de novo."))
        return error("Confira os campos e tente de novo.", 400);
      console.error(err);
      return error("Não foi possível salvar. Tente de novo.", 500);
    }
  }
  return handle;
}
