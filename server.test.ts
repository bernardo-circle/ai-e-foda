import { expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openMural } from "./server";

test("dois amigos criam um evento, respondem, editam e reabrem o mural", async () => {
  const dir = mkdtempSync(join(tmpdir(), "mural-test-"));
  const path = join(dir, "test.sqlite");
  let mural = openMural(path);
  const server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: req => mural.handle(req) });
  const base = new URL(mural.base, server.url);
  const api = (route: string, method = "GET", data?: object, person = "be") =>
    fetch(new URL(route, base), { method, headers: { "Content-Type": "application/json", "X-Pessoa": person },
      body: JSON.stringify(data) });
  const list = async (person = "be") => (await api("events", "GET", undefined, person)).json();
  const event = { title: "Jantar", day: "2099-03-01", time: "", place: "" };
  try {
    const page = await (await api("")).text();
    expect([...page.matchAll(/data-member="[^"]+">([^<]+)</g)].map(m => m[1])).toEqual(
      ["Bê", "Bill", "Danilo", "Fred", "Goba", "Jony", "Luca", "Marmota", "Musa", "Sérgio"]);
    expect(page).toContain('id="schedule" hidden');
    const home = page.split('<section id="home"')[1].split("</section>")[0];
    expect(home).toContain("Agenda detalhada da galera");
    expect(home).toContain("Tente ficar na frente do Goba nos rankings");
    expect(page).toContain(">Bigo Run</h1>");
    expect(home).not.toContain("O que vamos fazer?");
    expect(home).not.toContain("OLÁ,");
    expect((await fetch(new URL("events", base))).status).toBe(403);
    expect((await api("events", "POST", event, "visitante")).status).toBe(403);
    expect((await fetch(server.url)).status).toBe(404);
    expect(mural.db.query("SELECT count(*) AS total FROM events").get()).toEqual({ total: 6 });
    for (const fields of [event, { ...event, time: "22:00", featured: true }, { ...event, time: "08:00" }, { ...event, day: "2000-01-01" }])
      expect((await api("events", "POST", fields)).status).toBe(204);
    const upcoming = (await list()).filter(e => e.title === "Jantar");
    expect(upcoming.map(e => e.time)).toEqual(["", "08:00", "22:00"]);
    expect(upcoming.map(e => e.featured)).toEqual([0, 0, 1]);
    const { id, version } = upcoming[0];
    const route = `events/${id}`;
    for (const [person, going] of [["be", true], ["sergio", true], ["be", 2]] as const)
      expect((await api(`${route}/reply`, "PUT", { going }, person)).status).toBe(204);
    const replies = (await list("sergio")).find(e => e.id === id).replies;
    expect(replies).toEqual([{ name: "Bê", going: 2, mine: 0 }, { name: "Sérgio", going: 1, mine: 1 }]);
    expect((await api(`${route}/reply`, "PUT", { going: false })).status).toBe(204);
    expect((await list()).find(e => e.id === id).replies[0]).toEqual({ name: "Bê", going: 0, mine: 1 });
    expect((await api(route, "PUT", { ...event, place: "Praça", featured: true, version }, "sergio")).status).toBe(204);
    expect((await api(route, "PUT", { ...event, version })).status).toBe(409);
    expect((await api(route, "DELETE", { version })).status).toBe(409);
    expect((await api("events", "POST", { ...event, day: "2099-02-30" })).status).toBe(400);
    expect((await api("games/highscores", "GET", undefined, "visitante")).status).toBe(403);
    expect(await (await api("games/highscores")).json()).toEqual([]);
    expect((await api("games/highscore", "POST", { score: -1 })).status).toBe(400);
    expect((await api("games/highscore", "POST", { score: 12.5 })).status).toBe(400);
    expect(await (await api("games/highscore", "POST", { score: 83 })).json()).toEqual({ best: 83, isRecord: true });
    expect(await (await api("games/highscore", "POST", { score: 42 })).json()).toEqual({ best: 83, isRecord: false });
    expect(await (await api("games/highscore", "POST", { score: 120 }, "sergio")).json())
      .toEqual({ best: 120, isRecord: true });
    expect(await (await api("games/highscores")).json()).toEqual([
      { person: "sergio", name: "Sérgio", score: 120 },
      { person: "be", name: "Bê", score: 83 },
    ]);
    mural.db.close();
    mural = openMural(path);
    const saved = (await list()).find(e => e.id === id);
    expect(saved.place).toBe("Praça");
    expect(saved.replies).toHaveLength(2);
    expect(await (await api("games/highscores")).json()).toEqual([
      { person: "sergio", name: "Sérgio", score: 120 },
      { person: "be", name: "Bê", score: 83 },
    ]);
    for (const going of [0, 1, 2]) {
      expect((await api(`${route}/reply`, "PUT", { going })).status).toBe(204);
      expect((await api(`${route}/reply`, "DELETE", { going })).status).toBe(204);
      expect((await list()).find(e => e.id === id).replies).toEqual([{ name: "Sérgio", going: 1, mine: 0 }]);
    }
    expect(saved.featured).toBe(1);
    expect((await api(route, "PUT", { ...event, version: saved.version })).status).toBe(204);
    const updated = (await list()).find(e => e.id === id);
    expect(updated.featured).toBe(1);
    expect((await api(route, "PUT", { ...event, featured: false, version: updated.version })).status).toBe(204);
    const normal = (await list()).find(e => e.id === id);
    expect(normal.featured).toBe(0);
    expect((await api(route, "DELETE", { version: normal.version })).status).toBe(204);
    expect((await list()).some(e => e.id === id)).toBe(false);
  } finally {
    await server.stop(true);
    mural.db.close();
    rmSync(dir, { recursive: true });
  }
});
