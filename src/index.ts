import type { InferEnv } from "cf/config";
import type config from "../cloudflare.config";
import { muralHandler } from "./app";

type Env = InferEnv<typeof config.worker>;
let gameScoresSchema: Promise<void> | undefined;

async function ensureGameScoresSchema(env: Env) {
  if (!gameScoresSchema) {
    gameScoresSchema = env.DB.prepare(`CREATE TABLE IF NOT EXISTS game_highscores (
      person TEXT PRIMARY KEY, score INTEGER NOT NULL CHECK(score >= 0),
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`).run().then(() => undefined);
  }
  try {
    await gameScoresSchema;
  } catch (error) {
    gameScoresSchema = undefined;
    throw error;
  }
}

export default {
  async fetch(request: Request, env: Env) {
    const path = new URL(request.url).pathname;
    const invite = /^\/m\/([a-f0-9-]{36})\//.exec(path);
    // O grupo escolheu um único mural público. O UUID só resolve links da versão anterior.
    let base = "/";
    if (path.startsWith("/m/")) {
      if (!invite || !await env.DB.prepare("SELECT 1 FROM mural WHERE id=1 AND token=?")
        .bind(invite[1]).first()) return new Response("Mural não encontrado.", { status: 404 });
      if (path === invite[0] && request.method === "GET") return Response.redirect(new URL("/", request.url), 302);
      base = invite[0];
    }
    const route = path.slice(base.length);
    if (route === "games/highscores" || route === "games/highscore")
      await ensureGameScoresSchema(env);
    const handle = muralHandler({
      rows: async (sql, ...values) => (await env.DB.prepare(sql).bind(...values).all()).results,
      write: async (sql, ...values) => (await env.DB.prepare(sql).bind(...values).run()).meta.changes,
    }, base, name => env.ASSETS.fetch(new URL("/" + name, request.url)));
    return handle(request);
  },
};
