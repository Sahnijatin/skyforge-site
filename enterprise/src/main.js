import "./style.css";

const root = document.documentElement;
root.classList.add("js");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- ground stop (shared state) ---------- */
let stopped = false;
const waiters = new Set();
const whileStopped = () => (stopped ? new Promise((r) => waiters.add(r)) : Promise.resolve());
const pace = async (ms) => { await sleep(ms); await whileStopped(); };

function setGroundStop(on) {
  stopped = on;
  root.classList.toggle("ground-stop", on);
  $("[data-stopbar]").hidden = !on;
  $$(".gs").forEach((b) => b.setAttribute("aria-checked", String(on)));
  const st = $("[data-gs-state]");
  if (st) st.textContent = on ? "Ground stop. Every write is refused until you resume." : "Writes flowing. Try it: this page will stop too.";
  $("[data-live]").textContent = on ? "paused" : "live";
  audit(on
    ? `{"t":"${clock()}","src":"hub","event":"kill_switch","state":"on","writes":"paused"}`
    : `{"t":"${clock()}","src":"hub","event":"kill_switch","state":"off","writes":"resumed"}`, on ? "v-stop" : "v-allow");
  boardLog(on ? `<span class="x">ground stop · all ServiceNow writes paused, reads keep working</span>` : `<b>resumed</b> · writes allowed again`);
  if (!on) { waiters.forEach((r) => r()); waiters.clear(); }
}
$$("[data-ground-toggle]").forEach((b) => b.addEventListener("click", () => setGroundStop(!stopped)));

/* ---------- nav ---------- */
const nav = $("[data-nav]");
const onScroll = () => nav.classList.toggle("scrolled", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- copy ---------- */
$$("[data-copy]").forEach((btn) => {
  const state = $("[data-state]", btn);
  const wrap = btn.closest("[data-copy-wrap]");
  let t;
  btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(btn.dataset.copy); }
    catch {
      const ta = Object.assign(document.createElement("textarea"), { value: btn.dataset.copy });
      document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    wrap?.classList.add("copied");
    state.textContent = "Copied";
    clearTimeout(t);
    t = setTimeout(() => { wrap?.classList.remove("copied"); state.textContent = "Copy"; }, 1800);
  });
});

/* ---------- OS detection ---------- */
(() => {
  const ua = navigator.userAgent;
  const platform = navigator.userAgentData?.platform || navigator.platform || "";
  let os = null, label = null;
  if (/iPhone|iPad|Android/i.test(ua)) return;
  if (/Mac/i.test(platform) || /Macintosh/.test(ua)) { os = "mac"; label = "Download for macOS"; }
  else if (/Win/i.test(platform) || /Windows/.test(ua)) { os = /ARM|aarch64/i.test(ua) ? "win-arm" : "win"; label = "Download for Windows"; }
  else if (/Linux/i.test(platform)) { os = "linux"; label = "Download for Linux"; }
  if (!os) return;
  const link = $(`.dl a[data-os="${os}"]`);
  const hero = $("[data-download]");
  if (!link || !hero) return;
  link.classList.add("mine");
  hero.firstChild.textContent = label;
  hero.href = link.href;
})();

/* ---------- clock + timers ---------- */
let base = 8 * 3600 + 12 * 60;
const t0 = Date.now();
function clock() {
  const s = base + Math.floor((Date.now() - t0) / 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}
const clockEl = $("[data-clock]");
let remain = 599;
setInterval(() => {
  clockEl.textContent = clock();
  if (!stopped) remain = remain <= 0 ? 599 : remain - 1;
  const txt = `${Math.floor(remain / 60)}:${String(remain % 60).padStart(2, "0")}`;
  $$("[data-timer],[data-timer2],[data-timer3]").forEach((el) => (el.textContent = txt));
}, 1000);

/* ---------- strip board ---------- */
const board = $("[data-board]");
const rack = (name) => $(`[data-bay="${name}"] [data-rack]`, board);
const logEl = $("[data-log]");
function boardLog(html) {
  const li = document.createElement("li");
  li.innerHTML = `<span style="color:#6f7a85">${clock()}</span>  ${html}`;
  logEl.append(li);
  while (logEl.children.length > 6) logEl.firstElementChild.remove();
}

function makeStrip({ id, title, sub, color }) {
  const el = document.createElement("article");
  el.className = `strip strip--${color}`;
  el.innerHTML = `<div class="strip__id">${esc(id).replace(/-/g, "&#8209;")}</div><div class="strip__body"><b>${esc(title)}</b><span>${esc(sub)}</span></div><div class="strip__notes"></div>`;
  return el;
}

function moveTo(el, target, prepend = false) {
  if (!el.isConnected || reduce) { prepend ? target.prepend(el) : target.append(el); return; }
  const a = el.getBoundingClientRect();
  prepend ? target.prepend(el) : target.append(el);
  const b = el.getBoundingClientRect();
  const dx = a.left - b.left, dy = a.top - b.top;
  if (!dx && !dy) return;
  el.animate(
    [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0,0)" }],
    { duration: 720, easing: "cubic-bezier(0.65, 0, 0.35, 1)" }
  );
}

function note(el, text, bad = false) {
  const n = $(".strip__notes", el);
  const s = document.createElement("span");
  if (bad) s.className = "x";
  s.textContent = text;
  n.append(s);
}

function finish(el) {
  $(".strip__notes", el)?.remove();
  $(".strip__act", el)?.remove();
  el.classList.remove("is-active");
  el.classList.add("strip--done");
  el.insertAdjacentHTML("beforeend", `<div class="strip__mark" aria-label="cleared"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13l6 6L21 5"/></svg></div>`);
}

function trimCleared() {
  const r = rack("cleared");
  while (r.children.length > 2) r.lastElementChild.remove();
}

const scenarios = [
  {
    strip: { id: "CHG-VIP", title: "VIP caller priority", sub: "Business rule · incident", color: "blue" },
    steps: [
      ["filed", `request · “When a VIP calls in, set the incident priority to High”`],
      ["preflight", `<b>skills</b> servicenow-dev, business-rule-patterns · scope confirmed`, "scope ok"],
      [null, `<b>schema</b> incident.caller_id → sys_user.vip read from the instance`, "schema read"],
      ["build", `<b>update set</b> Feature: VIP Incident Priority · created first`, "update set"],
      [null, `<b>build</b> before-insert business rule · ES5 · self-review passed on 5 lenses`, "5 lenses"],
      [null, `<span class="x">test · priority came out 5 · Planning</span>`, "test failed", true],
      [null, `<b>fix</b> set impact + urgency together · <b>retest</b> INC0010010 → P2 High`, "retest P2"],
      ["cleared", `<b>cleared</b> · VIP caller priority · decision logged`],
    ],
  },
  {
    strip: { id: "CHG-ONB", title: "New-hire onboarding flow", sub: "Flow Designer · 3 parallel tasks", color: "blue" },
    steps: [
      ["filed", `request · “Onboarding: laptop, accounts and badge tasks in parallel, then notify the manager”`],
      ["preflight", `<b>skills</b> flow-designer · catalog variables and groups read`, "groups read"],
      ["build", `<b>update set</b> Feature: New Hire Onboarding · flow + 3 tasks + notification`, "update set"],
      [null, `<b>test</b> submitted a test request · 3 tasks created, manager notified`, "tested"],
      ["cleared", `<b>cleared</b> · New-hire onboarding flow · decision logged`],
    ],
  },
  {
    strip: { id: "CHG-USR-230", title: "Deactivate 230 stale users", sub: "Bulk update · sys_user · production", color: "pink" },
    hold: true,
    steps: [
      ["filed", `request · “Deactivate users who haven’t signed in for a year”`],
      ["preflight", `<b>query</b> 230 sys_user records match · production instance`, "230 records"],
      ["hold", `<span class="x">rule · bulk update over 10 records on production → ask + back up, verified approval only</span>`],
    ],
  },
  {
    strip: { id: "CHG-DT", title: "Assignment logic → decision table", sub: "Decision Builder · from script include", color: "blue" },
    steps: [
      ["filed", `request · “Turn the assignment if/else script into a decision table”`],
      ["preflight", `<b>blast radius</b> 4 callers of AssignmentUtils found`, "4 callers"],
      ["build", `<b>update set</b> Feature: Assignment Decision Table · 18 rows, callers updated`, "18 rows"],
      [null, `<b>ATF</b> suite run · 18 of 18 passed`, "ATF 18/18"],
      ["cleared", `<b>cleared</b> · decision table live · decision logged`],
    ],
  },
];

function wireHeld(el, { what, records }) {
  const btn = $("[data-approve]", el);
  if (!btn) return;
  btn.addEventListener("click", async () => {
    if (stopped) { boardLog(`<span class="x">ground stop · approval accepted, but the write is refused until you resume</span>`); return; }
    btn.disabled = true;
    $(".strip__act", el).innerHTML = `<span class="strip__timer" style="color:var(--ok)">verified</span>`;
    boardLog(`<b>approval</b> verified in the Hub · single-use · bound to these ${records} records`);
    audit(`{"t":"${clock()}","src":"hub","event":"approval","verified":true,"records":${records},"single_use":true}`, "v-allow");
    await sleep(reduce ? 0 : 700);
    boardLog(`<b>backup</b> XML export of ${records} records taken first`);
    await sleep(reduce ? 0 : 700);
    moveTo(el, rack("cleared"), true);
    finish(el);
    boardLog(`<b>cleared</b> · ${esc(what)} · decision logged`);
    trimCleared();
  });
}
wireHeld($("[data-held]"), { what: "14 test incidents deleted", records: 14 });

let running = false;
async function runBoard() {
  if (running) return;
  running = true;
  boardLog(`<b>connected</b> · demo instance · governance on · 393 tools available`);
  let i = -1;
  for (;;) {
    if (queued !== null) { i = queued; queued = null; } else i = (i + 1) % scenarios.length;
    markTry(i);
    const sc = scenarios[i];
    if (sc.hold && rack("hold").children.length) {
      boardLog(`<span class="x">a risky change is already holding short · approve it first</span>`);
      await pace(900);
      continue;
    }
    const el = makeStrip(sc.strip);
    el.classList.add("is-active");
    rack("filed").append(el);
    if (!reduce) el.animate([{ opacity: 0, transform: "translateY(-10px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(0.23,1,0.32,1)" });
    for (const [bay, log, n, bad] of sc.steps) {
      await pace(bay ? 1500 : 1300);
      if (bay === "cleared") { moveTo(el, rack("cleared"), true); finish(el); trimCleared(); }
      else if (bay === "hold") {
        moveTo(el, rack("hold"));
        $(".strip__notes", el)?.remove();
        el.classList.remove("is-active");
        el.insertAdjacentHTML("beforeend", `<div class="strip__act"><span class="strip__timer" data-timer>9:59</span><button type="button" class="strip__approve" data-approve>Approve</button></div>`);
        wireHeld(el, { what: "230 users deactivated", records: 230 });
        audit(`{"t":"${clock()}","src":"hub","event":"ask","rule":"system.bulk_update","table":"sys_user","records":230,"instance":"prod"}`, "v-ask");
      } else if (bay) moveTo(el, rack(bay));
      if (n) note(el, n, bad);
      boardLog(log);
    }
    markTry(-1);
    await Promise.race([pace(2400), new Promise((r) => (wake = r))]);
    wake = null;
  }
}

let queued = null, wake = null;
const tryBtns = $$("[data-file]");
function markTry(i) { tryBtns.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.file) === i))); }
tryBtns.forEach((b) => b.addEventListener("click", () => {
  queued = Number(b.dataset.file);
  b.setAttribute("aria-pressed", "true");
  if (wake) wake(); else boardLog(`queued · ${esc(scenarios[queued].strip.title)} files next`);
  runBoard();
}));

/* only animate the board while it is on screen */
let boardVisible = false;
new IntersectionObserver(([e]) => {
  boardVisible = e.isIntersecting;
  if (boardVisible) runBoard();
}, { threshold: 0.2 }).observe(board);

/* ---------- departures-board flaps ---------- */
const flapBoard = $("[data-flapboard]");
const DIGITS = "0123456789";
$$("[data-flap]").forEach((el) => {
  const val = el.dataset.flap;
  el.setAttribute("aria-label", val);
  el.innerHTML = [...val].map((c) => `<i aria-hidden="true">${esc(c)}</i>`).join("");
});
function runFlaps() {
  if (reduce) return;
  $$("[data-flap]").forEach((el, row) => {
    const cells = $$("i", el);
    cells.forEach((cell, k) => {
      const final = cell.textContent;
      if (!/\d/.test(final)) return;
      const turns = 6 + k * 2 + row * 3;
      let n = 0;
      const tick = () => {
        if (n++ >= turns) { cell.textContent = final; return; }
        cell.textContent = DIGITS[(Number(final) + n) % 10];
        setTimeout(tick, 55);
      };
      tick();
    });
  });
}
const flapObs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { runFlaps(); flapObs.disconnect(); } }, { threshold: 0.5 });
flapObs.observe(flapBoard);

/* ---------- portal build ---------- */
const sp = $("[data-sp]");
const pieces = $$("[data-piece]", sp);
const steps = $$("[data-buildlog] li");
let buildToken = 0;
async function buildPortal() {
  const my = ++buildToken;
  if (reduce) { pieces.forEach((p) => p.classList.add("in")); steps.forEach((s) => s.classList.add("on")); return; }
  sp.classList.add("building");
  pieces.forEach((p) => p.classList.remove("in"));
  steps.forEach((s) => s.classList.remove("on"));
  await sleep(300);
  for (let i = 0; i < steps.length; i++) {
    if (my !== buildToken) return;
    steps[i].classList.add("on");
    pieces.filter((p) => Number(p.dataset.piece) === i).forEach((p) => p.classList.add("in"));
    await sleep(i === 0 ? 500 : 620);
  }
}
const spObs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { buildPortal(); spObs.disconnect(); } }, { threshold: 0.35 });
spObs.observe(sp);
$("[data-replay]").addEventListener("click", buildPortal);

/* ---------- audit log ---------- */
const auditEl = $("[data-audit]");
function audit(text, cls = "") {
  const li = document.createElement("li");
  li.innerHTML = esc(text)
    .replace(/&quot;(\w+)&quot;:/g, '<span class="k2">"$1"</span>:')
    .replace(/&quot;decision&quot;:&quot;(\w[\w+ ]*)&quot;/, "");
  if (cls) li.classList.add(cls);
  auditEl.append(li);
  while (auditEl.children.length > 8) auditEl.firstElementChild.remove();
}
const auditFeed = [
  ['"src":"mcp","client":"claude-code","tool":"sn_query_table","table":"incident","decision":"allow"', "v-allow"],
  ['"src":"hub","tool":"sn_update_set_manage","action":"create","decision":"allow"', "v-allow"],
  ['"src":"mcp","client":"claude-desktop","tool":"sn_record_manage","action":"delete","records":3,"decision":"ask","backup":"xml"', "v-ask"],
  ['"src":"hub","tool":"sn_script_manage","instance":"prod","decision":"deny","rule":"custom.no_server_scripts_prod"', "v-ask"],
  ['"src":"mcp","client":"claude.ai","approval":"relayed","instance":"dev","decision":"allow"', ""],
  ['"src":"hub","tool":"sn_get_table_metadata","table":"sys_user","decision":"allow"', "v-allow"],
];
let ai = 0;
for (let i = 0; i < 5; i++) { const [l, c] = auditFeed[i]; audit(`{"t":"08:1${i}:0${i}",${l}}`, c); }
setInterval(() => {
  if (stopped || document.hidden) return;
  const [l, c] = auditFeed[ai++ % auditFeed.length];
  audit(`{"t":"${clock()}",${l}}`, c);
}, 2200);

/* ---------- tabs (setup) ---------- */
function tabs(list, onSelect) {
  list.forEach((tab, i) => {
    tab.addEventListener("click", () => select(i));
    tab.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = (i + d + list.length) % list.length;
      select(n); list[n].focus();
    });
  });
  function select(i) {
    list.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    onSelect(i);
  }
}
const setupTabs = $$("[data-tab]");
tabs(setupTabs, (i) => setupTabs.forEach((t, k) => ($("#" + t.getAttribute("aria-controls")).hidden = k !== i)));

/* ---------- crew ---------- */
const crew = [
  {
    line: "Speed for the backlog, control for the platform.",
    ask: "Require a verified approval for every deletion on production, and deny server scripts there entirely.",
    gets: "Governance you set once and every agent obeys, SkyForge and every MCP client alike. Backups before risky writes, a kill switch, and a JSON-lines log of every decision for your audits.",
  },
  {
    line: "Skip the boilerplate. Keep the craft.",
    ask: "Convert the if/else in AssignmentUtils into a Decision Builder table and update every caller.",
    gets: "Real artifacts in your update set: ES5 server code, schema checked against the instance, a five-lens self-review and a test run before it reaches you.",
  },
  {
    line: "Configure the platform without writing script.",
    ask: "Add a Hardware refresh catalog item with model choice, cost center and a manager approval.",
    gets: "Catalog items, variables, UI policies, notifications and ACLs built the way ServiceNow expects, packaged and tested.",
  },
  {
    line: "See the blast radius before anyone touches it.",
    ask: "Before we change how incidents are assigned, show me every script, flow and rule that depends on it.",
    gets: "Impact analysis across the instance before a change starts, and changes that follow your standards every time.",
  },
  {
    line: "Deliver more in every engagement, consistently.",
    ask: "Build the customer’s facilities workspace from these six page designs, one update set per page.",
    gets: "Full Now Experience workspaces and Service Portals from design images, with one instance pinned per connection so client work never crosses over.",
  },
  {
    line: "Describe the process. Get the flow.",
    ask: "When a new hire is onboarded, create the laptop, accounts and badge tasks in parallel and notify their manager.",
    gets: "Flow Designer flows, subflows and playbooks from plain English, tested with a real request before you see them.",
  },
];
const crewTabs = $$("[data-crew]");
const crewPanel = $("[data-crew-panel]");
function showCrew(i) {
  const c = crew[i];
  $("[data-crew-line]").textContent = c.line;
  $("[data-crew-ask]").textContent = `“${c.ask}”`;
  $("[data-crew-gets]").textContent = c.gets;
  crewPanel.setAttribute("aria-label", crewTabs[i].textContent);
  crewPanel.classList.remove("swap"); void crewPanel.offsetWidth; crewPanel.classList.add("swap");
}
tabs(crewTabs, showCrew);
showCrew(0);
crewPanel.classList.remove("swap");
