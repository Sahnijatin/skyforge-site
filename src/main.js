import "./style.css";

const root = document.documentElement;
root.classList.add("js");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("ready")));

/* ---------- nav ---------- */
const nav = $("[data-nav]");
const onScroll = () => nav.classList.toggle("scrolled", scrollY > 24);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- copy install ---------- */
$$("[data-copy]").forEach((btn) => {
  const state = $("[data-state]", btn);
  let t;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: btn.dataset.copy });
      document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    btn.classList.add("copied");
    state.textContent = "Copied";
    clearTimeout(t);
    t = setTimeout(() => { btn.classList.remove("copied"); state.textContent = "Copy"; }, 1800);
  });
});

/* ---------- OS detection for download ---------- */
(() => {
  const ua = navigator.userAgent;
  const platform = navigator.userAgentData?.platform || navigator.platform || "";
  let os = null, label = "Download the desktop app";
  if (/Mac/i.test(platform) || /Macintosh/.test(ua)) { os = "mac"; label = "Download for macOS"; }
  else if (/Win/i.test(platform) || /Windows/.test(ua)) { os = /ARM|aarch64/i.test(ua) ? "win-arm" : "win"; label = "Download for Windows"; }
  else if (/Linux/i.test(platform) && !/Android/i.test(ua)) { os = "linux"; label = "Download for Linux"; }
  const hero = $("[data-download]");
  if (os) {
    const link = $(`.dl-grid a[data-os="${os}"]`);
    link?.classList.add("mine");
    hero.textContent = label;
    hero.href = link.href;
    hero.insertAdjacentHTML("afterend", "");
  }
})();

/* ---------- hero session (the authored moment) ---------- */
const PROMPT = "When a VIP calls in, set the incident priority to High. Build it as a new business rule in its own update set, don't change any existing rules, and test it.";
const EVENTS = [
  ["skill", "servicenow-dev"],
  ["skill", "business-rule-patterns"],
  ["tool", "sn_update_set_manage · Feature: VIP Incident Priority"],
  ["tool", "sn_get_table_metadata · incident, sys_user.vip"],
  ["tool", "sn_create_business_rule · VIP caller priority"],
  ["bad", "test · priority came out 5 · Planning"],
  ["skill", "debugging-mutations · priority matrix reset it, fixing"],
  ["good", "retest · INC0010010 · priority 2 · High"],
];
const typed = $("[data-typed]");
const events = $("[data-events]");
const result = $("[data-result]");
const prompt = $("[data-prompt]");

function evNode([kind, text]) {
  const li = document.createElement("li");
  const tag = kind === "bad" || kind === "good" ? (kind === "bad" ? "test" : "retest") : kind;
  li.className = "ev" + (kind === "bad" ? " bad" : kind === "good" ? " good" : "");
  li.innerHTML = `<span class="tag ${kind === "tool" ? "tool" : ""}">${tag}</span><span>${text.replace(/^(test|retest) · /, "")}</span><span class="spin"></span>`;
  return li;
}

let heroVisible = true;
new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting), { threshold: 0.15 }).observe($(".stage"));

async function heroLoop() {
  if (reduce) {
    typed.textContent = PROMPT;
    EVENTS.slice(-3).forEach((e) => { const n = evNode(e); n.querySelector(".spin").outerHTML = '<span class="st">' + (e[0] === "bad" ? "✕" : "✓") + "</span>"; events.append(n); });
    return;
  }
  await wait(900);
  for (;;) {
    while (!heroVisible) await wait(400);
    typed.textContent = ""; events.innerHTML = ""; result.classList.remove("show"); prompt.classList.remove("sent");
    for (let i = 0; i < PROMPT.length; i++) {
      typed.textContent += PROMPT[i];
      await wait(PROMPT[i] === "," || PROMPT[i] === "." ? 160 : 18 + Math.random() * 22);
    }
    await wait(350);
    prompt.classList.add("sent");
    await wait(160);
    prompt.classList.remove("sent");
    const visibleMax = 5;
    for (const e of EVENTS) {
      const n = evNode(e);
      events.append(n);
      if (events.children.length > visibleMax) events.firstElementChild.remove();
      await wait(e[0] === "bad" ? 900 : 520 + Math.random() * 240);
      n.querySelector(".spin").outerHTML = '<span class="st">' + (e[0] === "bad" ? "✕" : "✓") + "</span>";
      await wait(e[0] === "bad" ? 500 : 140);
    }
    await wait(700);
    result.classList.add("show");
    await wait(5200);
  }
}
heroLoop();

/* ---------- backlog (problem) ---------- */
const TICKETS = [
  ["STRY0031", "VIP callers should get High priority", 11], ["INC0010412", "Laptop request approval stuck", 6],
  ["STRY0029", "Change approval flow", 8], ["RITM0048118", "New hire request form", 5],
  ["STRY0034", "Weekly SLA report", 9], ["INC0010455", "Notification goes to wrong group", 4],
  ["STRY0019", "Clean up old test records", 14], ["STRY0041", "Catalog item: monitors", 7],
  ["INC0010461", "Duplicate assignment rule", 2], ["STRY0022", "HR portal welcome page", 21],
  ["STRY0027", "Access request workflow", 10], ["INC0010433", "Escalation script fails", 3],
  ["STRY0044", "Decision table for routing", 12], ["STRY0038", "ATF suite for catalog", 16],
  ["INC0010470", "Approval email has no link", 5], ["STRY0046", "Workspace for facilities team", 19],
  ["STRY0050", "Dashboard for change success", 8], ["RITM0048202", "VPN access item", 6],
];
const backlog = $("[data-backlog]");
const cols = [0, 1, 2].map(() => { const c = document.createElement("div"); c.className = "bl-col"; backlog.append(c); return c; });
const ticketEls = [];
for (let r = 0; r < 2; r++) TICKETS.forEach((t, i) => {
  const el = document.createElement("div");
  el.className = "ticket";
  el.innerHTML = `<span class="id">${t[0]}</span><span class="t">${t[1]}</span><span class="w">Waiting ${t[2]} days</span>`;
  el.dataset.wait = t[2];
  cols[i % 3].append(el);
  ticketEls.push(el);
});
const problem = $("#problem");
let probRaf = 0;
function probUpdate() {
  probRaf = 0;
  const r = problem.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height + innerHeight)));
  if (!reduce) cols.forEach((c, i) => (c.style.transform = `translateY(${(i % 2 ? -1 : 1) * (p - 0.5) * 220 - (i === 1 ? 120 : 0)}px)`));
  const doneCount = Math.floor(Math.min(1, Math.max(0, (p - 0.38) / 0.3)) * ticketEls.length);
  ticketEls.forEach((el, i) => {
    const order = (i * 7) % ticketEls.length;
    const done = order < doneCount;
    if (done !== el.classList.contains("done")) {
      el.classList.toggle("done", done);
      el.querySelector(".w").textContent = done ? "Shipped today" : `Waiting ${el.dataset.wait} days`;
    }
  });
}
addEventListener("scroll", () => { if (!probRaf) probRaf = requestAnimationFrame(probUpdate); }, { passive: true });
probUpdate();

/* ---------- how it works ---------- */
const steps = $$(".how-step");
const panels = $$(".how-panel");
const setStep = (i) => {
  steps.forEach((s, j) => s.classList.toggle("is-active", i === j));
  panels.forEach((p, j) => p.classList.toggle("on", i === j));
};
setStep(0);
const stepIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) setStep(+e.target.dataset.step); });
}, { rootMargin: "-45% 0px -45% 0px" });
steps.forEach((s) => stepIO.observe(s));

/* ---------- portal forge (HTML-in-Canvas when available) ---------- */
const forge = $("[data-forge]");
const sp = $("[data-sp]");
const canvas = $("[data-forge-canvas]");
const forgeLog = $$("[data-forge-log] li");
const supportsDrawable = (() => {
  try { const c = document.createElement("canvas"); c.setAttribute("content", "drawable"); return c.content === "drawable" && "drawElementImage" in CanvasRenderingContext2D.prototype; } catch { return false; }
})();

function runLog(total) {
  forgeLog.forEach((li, i) => setTimeout(() => li.classList.add("on"), reduce ? 0 : (i + 1) * (total / (forgeLog.length + 1))));
}

if (supportsDrawable && !reduce) {
  // Real DOM rendered into canvas, then "forged" in slices.
  forge.classList.add("canvas-mode");
  canvas.setAttribute("content", "drawable");
  const holder = forge.querySelector(".forge-viewport");
  canvas.append(sp); // the portal becomes the canvas' drawable child
  sp.setAttribute("drawable", "");
  canvas.style.position = "relative";
  canvas.style.display = "block";
  holder.prepend(canvas);
  const ctx = canvas.getContext("2d");
  let start = 0, playing = false;
  const fit = () => {
    const w = holder.clientWidth;
    const dpr = devicePixelRatio || 1;
    sp.style.width = w + "px";
    const h = sp.offsetHeight || 640;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.height = h + "px";
  };
  new ResizeObserver(() => { fit(); canvas.requestPaint?.(); }).observe(holder);
  new ResizeObserver(() => { fit(); canvas.requestPaint?.(); }).observe(sp);
  fit();
  const DUR = 2600;
  const draw = () => {
    const dpr = devicePixelRatio || 1;
    const w = canvas.width / dpr, h = canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const t = playing ? Math.min(1, (performance.now() - start) / DUR) : 0;
    if (!playing) return;
    const slices = 28, sh = h / slices;
    for (let i = 0; i < slices; i++) {
      const local = Math.min(1, Math.max(0, t * 1.6 - (i / slices) * 0.6));
      if (local <= 0) continue;
      const e = 1 - Math.pow(1 - local, 4);
      const off = (1 - e) * (i % 2 ? 1 : -1) * (40 + ((i * 37) % 60));
      ctx.save();
      ctx.globalAlpha = Math.min(1, local * 2);
      ctx.beginPath(); ctx.rect(0, i * sh, w, sh + 1); ctx.clip();
      try { ctx.drawElementImage(sp, off, 0); } catch {}
      if (e < 1) { ctx.fillStyle = `rgba(184,80,47,${0.35 * (1 - e)})`; ctx.fillRect(0, i * sh, w, sh + 1); }
      ctx.restore();
    }
    if (t >= 1) forge.classList.add("done");
  };
  canvas.addEventListener("paint", draw);
  const loop = () => { canvas.requestPaint(); if (!forge.classList.contains("done")) requestAnimationFrame(loop); };
  new IntersectionObserver(([e], io) => {
    if (e.isIntersecting) { io.disconnect(); playing = true; start = performance.now(); forge.classList.add("lit"); runLog(DUR); loop(); }
  }, { threshold: 0.12 }).observe(forge);
} else {
  forge.classList.add("css-mode");
  new IntersectionObserver(([e], io) => {
    if (e.isIntersecting) { io.disconnect(); forge.classList.add("lit"); runLog(2400); }
  }, { threshold: 0.12 }).observe(forge);
}

/* ---------- capability wall ---------- */
const caps = $$("[data-caps] li");
const capsEx = $("[data-caps-ex]");
let capIdx = 0, capTimer, capHover = false;
const setCap = (i) => { capIdx = i; caps.forEach((c, j) => c.classList.toggle("on", i === j)); capsEx.textContent = "“" + caps[i].dataset.ex + "”"; };
caps.forEach((c, i) => {
  c.tabIndex = 0;
  c.addEventListener("pointerenter", () => { capHover = true; setCap(i); });
  c.addEventListener("focus", () => setCap(i));
  c.addEventListener("pointerleave", () => (capHover = false));
});
setCap(0);
const capsIO = new IntersectionObserver(([e]) => {
  clearInterval(capTimer);
  if (e.isIntersecting && !reduce) capTimer = setInterval(() => { if (!capHover) setCap((capIdx + 1) % caps.length); }, 2400);
});
capsIO.observe($("[data-caps]"));

/* count up helper */
function countUp(el, to, dur = 1600) {
  if (reduce) { el.textContent = to.toLocaleString("en-US"); return; }
  const s = performance.now();
  const tick = (n) => {
    const p = Math.min(1, (n - s) / dur);
    const e = 1 - Math.pow(1 - p, 4);
    el.textContent = Math.round(to * e).toLocaleString("en-US");
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
const once = (el, fn, threshold = 0.4) => new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { threshold }).observe(el);
once($("[data-count]"), () => countUp($("[data-count]"), 393, 1400));
$$("[data-num]").forEach((el) => once(el, () => countUp(el, +el.dataset.num, el.dataset.num > 2000 ? 2000 : 1500)));

/* ---------- claude chat ---------- */
const chatItems = $$("[data-chat] > *");
once($("[data-chat]"), async () => {
  for (const [i, el] of chatItems.entries()) {
    el.classList.add("in");
    await wait(reduce ? 0 : i === 0 ? 700 : el.classList.contains("tool") ? 420 : 300);
  }
}, 0.3);

/* tabs */
$$(".tabs").forEach((tabs) => {
  const btns = $$("button", tabs);
  btns.forEach((b) => b.addEventListener("click", () => {
    btns.forEach((x) => x.setAttribute("aria-selected", x === b));
    $$("[data-panel-tab]").forEach((p) => (p.hidden = p.dataset.panelTab !== b.dataset.tab));
  }));
});

/* ---------- phone approval ---------- */
const approve = $("[data-approve]");
const toast = $("[data-toast]");
const timer = $("[data-timer]");
const approveBtn = $("[data-approve-btn]");
once($(".device"), async () => {
  let secs = 599;
  const iv = setInterval(() => { secs--; timer.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`; }, 1000);
  for (;;) {
    await wait(3200);
    approveBtn.classList.add("press"); await wait(160); approveBtn.classList.remove("press");
    await wait(120);
    approve.classList.add("gone"); toast.classList.add("show");
    await wait(3000);
    toast.classList.remove("show"); approve.classList.remove("gone"); secs = 599;
    if (reduce) { clearInterval(iv); break; }
  }
}, 0.5);

/* ---------- personas ---------- */
const PERSONAS = {
  dev: {
    h: "Ship the backlog, not boilerplate.",
    p: "Hand off the business rules, script includes and widgets you have written a hundred times. Keep your focus on the problems that need you.",
    ask: "Pull the incident_summary widget, add a refresh every 60 seconds and a row click that opens the record, then push it back.",
    li: ["ES5-correct server code, every time", "Pulls widgets locally to edit, then pushes them back", "Self-review through five lenses before anything ships"],
  },
  admin: {
    h: "Configuration without the click maze.",
    p: "Catalog items, notifications, ACLs, scheduled reports. Describe the outcome and skip forty form screens.",
    ask: "Create a monitor request with quantity, a manager approval, and hide the justification field unless quantity is over 2.",
    li: ["Verifies tables, fields and choice values before building", "Always works inside an update set", "Asks before deleting or bulk-updating anything"],
  },
  arch: {
    h: "Know what breaks before it breaks.",
    p: "Ask for the blast radius of any change. SkyForge maps the business rules, flows, client scripts and ACLs that touch a field before anyone edits it.",
    ask: "What will break if I make the category field mandatory on incident? Show every script and flow that reads it.",
    li: ["Reverse dependency maps for fields and tables", "Converts if/else routing into decision tables", "Plans the approach first with a read-only plan agent"],
  },
  partner: {
    h: "More clients, same team.",
    p: "Run every client instance from one Hub with separate credentials, governance rules and production flags. Deliver portals and workspaces in a session instead of a sprint.",
    ask: "Build the facilities workspace from this design: left nav, list panels, and a dashboard as the home page.",
    li: ["One Hub, many instances, each pinned explicitly", "Full portals and workspaces from design images", "Exportable rules so every engagement starts governed"],
  },
  owner: {
    h: "Speed, with the guardrails you set.",
    p: "Decide what agents may do, per instance, table, tool, agent and model. Every decision lands in an audit log you can read.",
    ask: "Show me every approval and denial on production this month, and who approved each one.",
    li: ["Production flag with verified approvals", "Kill switch that pauses every write in one click", "Hours saved, tasks and tool calls measured in the Hub"],
  },
  ba: {
    h: "Say what the process should do.",
    p: "Turn a process description into flows, approvals, decision tables and ATF tests, then watch it run on a test record.",
    ask: "When a contractor is onboarded, open IT and facilities tasks in parallel and close the request when both are done.",
    li: ["Plain English in, working flows out", "Decision tables the business can maintain", "ATF tests that prove the process works"],
  },
};
const personaEl = $("[data-persona]");
const renderPersona = (k) => {
  const d = PERSONAS[k];
  personaEl.innerHTML = `<div><h3>${d.h}</h3><p class="pp">${d.p}</p></div><div><div class="ask"><small>ask SkyForge</small>${d.ask}</div><ul>${d.li.map((x) => `<li>${x}</li>`).join("")}</ul></div>`;
};
$$("[data-personas] button").forEach((b, i, all) => {
  b.addEventListener("click", () => { all.forEach((x) => x.setAttribute("aria-selected", x === b)); renderPersona(b.dataset.p); });
  b.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const n = all[(i + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length];
    n.focus(); n.click();
  });
});
renderPersona("dev");

/* ---------- governance: kill switch + audit log ---------- */
const kill = $("[data-kill]");
const killLabel = $("[data-kill-label]");
let paused = false;
kill.addEventListener("click", () => {
  paused = !paused;
  kill.setAttribute("aria-pressed", paused);
  killLabel.textContent = paused ? "All writes paused · reads continue" : "Pause all ServiceNow writes";
  pushLog(paused ? ["d", "kill_switch", "engaged · all instances · all clients"] : ["a", "kill_switch", "released"]);
});
const LOGS = [
  ["a", "allow", "read · incident · claude-code · dev"],
  ["q", "ask+backup", "delete · 14 records · incident · prod"],
  ["a", "approved", "verified link · single-use · 10m"],
  ["a", "backup", "14 records → XML · journal + attachments"],
  ["a", "allow", "write · sys_script · skyforge · dev"],
  ["d", "deny", "server script · prod · rule: no-scripts-prod"],
  ["q", "monitor", "would ask · bulk update 42 · sys_user"],
  ["a", "allow", "read · cmdb_ci · chatgpt · test"],
];
const logEl = $("[data-log]");
function pushLog([cls, what, detail]) {
  const li = document.createElement("li");
  const ts = new Date().toISOString().slice(11, 19);
  li.innerHTML = `<span>${ts}</span>  <span class="${cls}">${what.padEnd(11, " ")}</span> ${detail}`;
  logEl.prepend(li);
  while (logEl.children.length > 9) logEl.lastElementChild.remove();
}
let logI = 0;
LOGS.slice(0, 4).forEach(pushLog);
once(logEl, () => {
  if (reduce) return;
  setInterval(() => {
    const entry = LOGS[logI++ % LOGS.length];
    if (paused && entry[2].startsWith("write")) pushLog(["d", "blocked", entry[2] + " · kill switch"]);
    else pushLog(entry);
  }, 1700);
}, 0.2);

/* ---------- generic reveal ---------- */
$$(".section-head, .sec-list > div, .gov-card, .proof > *, .start > *, .persona-tabs, .phone-copy, .claude-grid > *").forEach((el) => el.setAttribute("data-reveal", ""));
const revealIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); } });
}, { rootMargin: "0px 0px -8% 0px" });
$$("[data-reveal]").forEach((el) => revealIO.observe(el));
