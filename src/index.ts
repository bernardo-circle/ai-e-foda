import type { InferEnv } from "cf/config";
import type config from "../cloudflare.config";
import { muralHandler } from "./app";

type Env = InferEnv<typeof config.worker>;

export default {
  async fetch(request: Request, env: Env) {
    const path = new URL(request.url).pathname;
    const invite = /^\/m\/([a-f0-9-]{36})\//.exec(path);
    if (invite && !await env.DB.prepare("SELECT 1 FROM mural WHERE id=1 AND token=?")
      .bind(invite[1]).first()) return new Response("Mural não encontrado.", { status: 404 });

    const handle = muralHandler({
      rows: async (sql, ...values) => (await env.DB.prepare(sql).bind(...values).all()).results,
      write: async (sql, ...values) => (await env.DB.prepare(sql).bind(...values).run()).meta.changes,
    }, invite?.[0] ?? "/", name => env.ASSETS.fetch(new URL("/" + name, request.url)));
    return handle(request);
  },
};
