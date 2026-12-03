const $ = (selector, parent = document) => parent.querySelector(selector);
const editor = $("#editor");
const identity = $("#identity");
const eventForm = $("#event-form");
const schedule = $("#schedule");
const switchMember = $("#switch-member");
let member = "";
let editing = null;
let snapshot = "";
let requestNumber = 0;
let busy = false;

async function api(path, method = "GET", data) {
  const res = await fetch(path, {
    method, headers: { "Content-Type": "application/json", "X-Pessoa": member },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || "O mural não respondeu.");
  return res.status === 204 ? null : res.json();
}

function showEditor(event = null) {
  editing = event;
  eventForm.reset();
  for (const field of ["title", "day", "time", "place"]) eventForm.elements[field].value = event?.[field] || "";
  eventForm.elements.featured.checked = Boolean(event?.featured);
  $("#editor-heading").textContent = event ? "Editar evento" : "Criar um evento";
  $("#remove").hidden = !event;
  $(".error", editor).textContent = "";
  editor.showModal();
}

function peopleLine(label, names) {
  const row = document.createElement("p");
  const prefix = document.createElement("strong");
  prefix.textContent = `${label}: `;
  row.append(prefix, names.join(", "));
  return row;
}

function ticket(event) {
  const card = $("#ticket").content.firstElementChild.cloneNode(true);
  const date = new Date(`${event.day}T12:00:00`);
  const format = options => date.toLocaleDateString("pt-BR", options).replace(/\.$/, "");
  $(".day", card).textContent = format({ day: "2-digit" });
  $(".weekday", card).textContent = format({ weekday: "short" });
  $(".month", card).textContent = format({ month: "short" }) + (date.getFullYear() === new Date().getFullYear() ? "" : ` ${date.getFullYear()}`);
  card.classList.toggle("featured", Boolean(event.featured));
  $(".title", card).textContent = event.featured ? `⭐ ${event.title}` : event.title;
  $(".details", card).textContent = [event.time || "Horário a combinar", event.place].filter(Boolean).join(" · ");
  const people = $(".attendees", card);
  if (!event.replies.length) people.textContent = "Quem anima? Seja o primeiro a responder.";
  const mine = event.replies.find(r => r.mine);
  for (const [selector, going, label] of [
    [".yes", 1, "Vão"], [".maybe", 2, "Pensando"], [".no", 0, "Não vão"],
  ]) {
    const names = event.replies.filter(r => r.going === going).map(r => r.name)
      .sort((a, b) => a.localeCompare(b, "pt-BR"));
    if (names.length) people.append(peopleLine(label, names));
    const button = $(selector, card);
    button.dataset.focus = `${event.id}-${selector}`;
    const selected = mine?.going === going;
    button.setAttribute("aria-pressed", String(selected));
    if (selected) button.title = "Toque de novo para remover sua resposta";
    button.onclick = () => {
      if (busy) return;
      save(() => api(`events/${event.id}/reply`, selected ? "DELETE" : "PUT", { going }));
    };
  }
  for (const button of card.querySelectorAll(".edit")) {
    button.dataset.focus = `${event.id}-${button.className}`;
    button.onclick = () => showEditor(event);
  }
  return card;
}

async function refresh() {
  if (!member) return;
  const serial = ++requestNumber;
  try {
    const events = await api("events");
    if (serial !== requestNumber) return;
    const state = JSON.stringify(events);
    if (snapshot !== state) {
      const focused = document.activeElement?.dataset.focus;
      const list = $("#events");
      list.replaceChildren(...events.map(ticket));
      if (!events.length) list.textContent = "Nenhum evento na programação. Que tal criar o primeiro?";
      if (focused) list.querySelector(`[data-focus="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
      snapshot = state;
    }
    if ($("#status").dataset.offline) {
      $("#status").textContent = "";
      delete $("#status").dataset.offline;
    }
  } catch {
    if (serial !== requestNumber) return;
    $("#status").textContent = "Sem conexão com o mural. Tentando novamente…";
    $("#status").dataset.offline = "true";
  }
}

async function save(action, dialog = null) {
  if (busy) return;
  busy = true;
  switchMember.disabled = true;
  const notice = dialog ? $(".error", dialog) : $("#status");
  notice.textContent = "";
  const buttons = dialog?.querySelectorAll("button") || [];
  for (const button of buttons) button.disabled = true;
  try {
    await action();
    dialog?.close();
    await refresh();
  } catch (err) {
    notice.textContent = err instanceof TypeError ? "Sem conexão. Tente de novo." : err.message;
  } finally {
    for (const button of buttons) button.disabled = false;
    busy = false;
    switchMember.disabled = false;
  }
}

$("#new-event").onclick = () => showEditor();
document.querySelectorAll("[data-close]").forEach(button => button.onclick = () => button.closest("dialog").close());
eventForm.onsubmit = e => {
  e.preventDefault();
  const fields = Object.fromEntries(new FormData(eventForm));
  fields.featured = eventForm.elements.featured.checked;
  const event = editing;
  save(() => event ? api(`events/${event.id}`, "PUT", { ...fields, version: event.version })
    : api("events", "POST", fields), editor);
};
$("#remove").onclick = () => {
  const event = editing;
  if (event && confirm(`Excluir “${event.title}” e as respostas da turma?`))
    save(() => api(`events/${event.id}`, "DELETE", { version: event.version }), editor);
};
identity.onclick = e => {
  const choice = e.target.closest("button[data-member]");
  if (!choice) return;
  member = choice.dataset.member;
  switchMember.textContent = `${choice.textContent} · Trocar`;
  identity.hidden = true;
  schedule.hidden = false;
  switchMember.hidden = false;
  $("#schedule-heading").focus();
  refresh();
};
function chooseMember() {
  if (editor.open) editor.close();
  member = "";
  requestNumber++;
  snapshot = "";
  $("#events").textContent = "Carregando os convites…";
  $("#status").textContent = "";
  switchMember.hidden = true;
  schedule.hidden = true;
  identity.hidden = false;
  $("#name-heading").focus();
}
switchMember.onclick = chooseMember;
window.addEventListener("pageshow", e => { if (e.persisted) chooseMember(); });
setInterval(() => { if (!document.hidden) refresh(); }, 5000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
