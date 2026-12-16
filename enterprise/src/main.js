import "./style.css";

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clock = () => new Date().toTimeString().slice(0, 8);

/* ---------- shared pause state (kill switch) ---------- */
let stopped = false;
let resumeWaiters = [];
const whileStopped = () => (stopped ? new Promise((r) => resumeWaiters.push(r)) : Promise.resolve());
async function pace(ms) {
  await sleep(ms);
  await whileStopped();
}

/* ---------- entrance ---------- */
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("ready")));

/* ---------- nav ---------- */
const nav = $("[data-nav]");
const onScrollNav = () => nav.classList.toggle("scrolled", scrollY > 12);
addEventListener("scroll", onScrollNav, { passive: true });
onScrollNav();

/* ---------- copy ---------- */
$$("[data-copy]").forEach((btn) => {
  let t;
  btn.addEventListener("click", async () => {
    const text = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    const wrap = btn.closest("[data-copy-wrap]");
    wrap.classList.add("copied");
    btn.setAttribute("aria-label", "Copied");
    clearTimeout(t);
    t = setTimeout(() => {
      wrap.classList.remove("copied");
      btn.setAttribute("aria-label", "Copy install command");
    }, 1800);
  });
});

/* ---------- OS detection ---------- */
(function detectOS() {
  const ua = navigator.userAgent;
  const plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
  let os = null;
  let label = "Download the desktop app";
  if (/Android|iPhone|iPad|iPod/i.test(ua)) return;
  if (/Win/i.test(plat) || /Windows/i.test(ua)) { os = /ARM64|aarch64/i.test(ua) ? "win-arm" : "win"; label = "Download for Windows"; }
  else if (/Mac/i.test(plat) || /Mac OS X/i.test(ua)) { os = "mac"; label = "Download for macOS"; }
  else if (/Linux/i.test(plat) || /Linux/i.test(ua)) { os = /aarch64|arm/i.test(ua) ? "linux-arm" : "linux"; label = "Download for Linux"; }
  if (!os) return;
  const link = $(`.dl a[data-os="${os}"]`);
  if (!link) return;
  link.classList.add("mine");
  const hero = $("[data-download]");
  hero.href = link.href;
  $("[data-download-label]", hero).textContent = label;
})();

/* ---------- stars ---------- */
(function stars() {
  const c = $("[data-stars]");
  if (!c || reduced) return;
  const ctx = c.getContext("2d");
  let w, h, pts, raf, visible = true;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  function size() {
    w = c.clientWidth; h = c.clientHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((w * h) / 9000);
    pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h * 0.75, r: Math.random() * 1.1 + 0.2, p: Math.random() * Math.PI * 2, s: 0.4 + Math.random() * 1.2, v: 0.03 + Math.random() * 0.08 }));
  }
  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    for (const s of pts) {
      s.y -= s.v;
      if (s.y < -4) s.y = h * 0.75;
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t / 1000 * s.s + s.p));
      const fade = Math.max(0, 1 - s.y / (h * 0.75));
      ctx.globalAlpha = a * (0.3 + fade * 0.7);
      ctx.fillStyle = "#cfd3ff";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    if (visible) raf = requestAnimationFrame(draw);
  }
  size();
  addEventListener("resize", () => { cancelAnimationFrame(raf); size(); if (visible) raf = requestAnimationFrame(draw); });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    cancelAnimationFrame(raf);
    if (visible) raf = requestAnimationFrame(draw);
  }).observe(c);
})();

/* ---------- hero window tilt, flattens as you scroll ---------- */
(function tilt() {
  const win = $("[data-window]");
  const stage = $("[data-stage]");
  if (!win) return;
  if (reduced) { win.style.setProperty("--tilt", "0deg"); win.style.setProperty("--sc", "1"); return; }
  let ticking = false;
  function update() {
    ticking = false;
    const top = stage.getBoundingClientRect().top;
    const start = innerHeight * 0.95;
    const end = innerHeight * 0.18;
    const p = Math.min(1, Math.max(0, (start - top) / (start - end)));
    const e = 1 - Math.pow(1 - p, 3);
    win.style.setProperty("--tilt", `${(18 * (1 - e)).toFixed(2)}deg`);
    win.style.setProperty("--sc", (0.94 + 0.06 * e).toFixed(4));
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();
})();

/* ---------- hero: live agent session ---------- */
(function heroRun() {
  const chat = $(".win__chat");
  if (!chat) return;
  const typed = $("[data-typed]");
  const caret = $(".caret", chat);
  const steps = $('[data-run="steps"]');
  const code = $('[data-run="code"]');
  const codeEl = $("[data-code]");
  const done = $('[data-run="done"]');
  const usState = $("[data-us-state]");
  const arts = $$("[data-artifacts] li");
  const ask = "When a VIP caller opens an incident, make it priority 1 and page the on-call manager.";
  const src = [
    "(function executeRule(current, previous) {",
    "  var caller = current.caller_id.getRefRecord();",
    "  if (!caller.isValidRecord() || !caller.vip) return;",
    "  current.impact = 1;",
    "  current.urgency = 1;",
    "  gs.eventQueue('incident.vip.p1', current);",
    "})(current, previous);",
  ].join("\n");
  const hl = (s) => esc(s)
    .replace(/(&#39;|')([^']*)'/g, '<span class="ts">\'$2\'</span>')
    .replace(/\b(function|var|if|return)\b/g, '<span class="tk">$1</span>')
    .replace(/\b(getRefRecord|isValidRecord|eventQueue|executeRule)\b/g, '<span class="tf">$1</span>')
    .replace(/\b(1)\b/g, '<span class="tn">$1</span>');

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(chat);
  const gate = async () => { while (!visible || document.hidden) await sleep(400); await whileStopped(); };

  function pill(state, cls) { usState.textContent = state; usState.className = `pill ${cls}`; }
  function step(html, state = "run", bad = false) {
    const li = document.createElement("li");
    li.innerHTML = `<span class="st st--${state}"></span><span>${html}</span>`;
    if (bad) li.classList.add("bad");
    steps.append(li);
    return li;
  }
  function settle(li, state = "ok") { li.querySelector(".st").className = `st st--${state}`; }

  function reset() {
    typed.textContent = "";
    caret.classList.remove("off");
    steps.innerHTML = "";
    code.hidden = true;
    codeEl.textContent = "";
    done.hidden = true;
    arts.forEach((a) => a.classList.remove("on"));
    pill("Waiting", "pill--muted");
  }

  if (reduced) {
    typed.textContent = ask; caret.classList.add("off");
    [["Created update set <b>Feature: VIP Incident Priority</b>"], ["Verified schema · incident.caller_id → sys_user.vip"], ["Ran test INC0010010 · priority 1"], ["Self-review · 5 of 5 lenses"]].forEach(([h]) => settle(step(h)));
    code.hidden = false; codeEl.innerHTML = hl(src); done.hidden = false;
    arts.forEach((a) => a.classList.add("on")); pill("Complete", "pill--green");
    return;
  }

  async function run() {
    reset();
    await sleep(900);
    for (const ch of ask) {
      await gate();
      typed.textContent += ch;
      await sleep(ch === " " ? 18 : 24 + Math.random() * 30);
    }
    caret.classList.add("off");
    await pace(500);

    let s = step("Creating update set…");
    await pace(700);
    s.querySelector("span:last-child").innerHTML = "Created update set <b>Feature: VIP Incident Priority</b>";
    settle(s); pill("In progress", "pill--violet");
    await pace(350);
    s = step("Verifying schema · incident.caller_id → sys_user.vip");
    await pace(800); settle(s);
    s = step("Writing business rule · before insert");
    await pace(300);
    code.hidden = false;
    for (let i = 0; i < src.length; i += 3) {
      await gate();
      codeEl.textContent = src.slice(0, i + 3);
      await sleep(14);
    }
    codeEl.innerHTML = hl(src);
    settle(s); arts[0].classList.add("on");
    await pace(500);
    code.hidden = true;
    s = step("Running test record INC0010010…");
    await pace(900);
    s.remove();
    settle(step("Test INC0010010 · priority came out 5", "run", true), "bad");
    await pace(700);
    s = step("Priority is calculated · setting impact and urgency together");
    await pace(900); settle(s);
    s = step("Re-running INC0010010…");
    await pace(800);
    s.querySelector("span:last-child").innerHTML = "Test INC0010010 · <b>priority 1</b>";
    settle(s); arts[1].classList.add("on");
    await pace(400);
    s = step("Self-review · ES5, security, performance, scope, standards");
    await pace(1000);
    s.querySelector("span:last-child").innerHTML = "Self-review · <b>5 of 5 lenses passed</b>";
    settle(s); arts[2].classList.add("on");
    await pace(500);
    done.hidden = false;
    pill("Complete", "pill--green");
    await pace(6500);
    chat.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-out" }).finished.then(() => {});
    await sleep(260);
    reset();
    chat.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
  }
  (async () => { await sleep(1100); for (;;) await run(); })();
})();

/* ---------- reveal ---------- */
const revealIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    revealIO.unobserve(e.target);
  });
}, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
$$("[data-reveal]").forEach((el) => revealIO.observe(el));

/* ---------- count up ---------- */
const countIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target;
    const to = +el.dataset.count;
    const suffix = el.dataset.suffix || "";
    if (reduced) { el.textContent = to.toLocaleString("en-US") + suffix; return; }
    const t0 = performance.now();
    const dur = 1600;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const v = Math.round(to * (1 - Math.pow(2, -10 * p)));
      el.textContent = (p === 1 ? to : v).toLocaleString("en-US") + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}, { threshold: 0.6 });
$$("[data-count]").forEach((el) => { el.textContent = "0" + (el.dataset.suffix || ""); countIO.observe(el); });

/* ---------- sticky story ---------- */
(function story() {
  const chapters = $$("[data-chapter]");
  const scenes = $$("[data-scene]");
  if (!chapters.length) return;
  let current = -1;
  function activate(i) {
    if (i === current) return;
    current = i;
    chapters.forEach((c, j) => c.classList.toggle("active", j === i));
    scenes.forEach((s, j) => s.classList.toggle("on", j === i));
  }
  activate(0);
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) activate(+e.target.dataset.chapter); });
  }, { rootMargin: "-48% 0px -48% 0px" });
  chapters.forEach((c) => io.observe(c));
})();

/* ---------- portal assembly ---------- */
(function portal() {
  const mini = $("[data-portal]");
  if (!mini) return;
  const parts = $$("[data-p]", mini).sort((a, b) => a.dataset.p - b.dataset.p);
  const logs = $$("[data-portal-log] li", mini);
  if (reduced) { logs.forEach((l) => l.classList.add("on")); return; }
  mini.classList.add("building");
  let visible = false, running = false;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !running) loop();
  }, { threshold: 0.35 }).observe(mini);
  async function loop() {
    running = true;
    while (visible) {
      parts.forEach((p) => p.classList.remove("in", "just"));
      logs.forEach((l) => l.classList.remove("on"));
      await sleep(500);
      for (let i = 0; i < logs.length; i++) {
        await whileStopped();
        logs[i].classList.add("on");
        const p = parts[i - 0];
        if (p && i < parts.length) {
          parts.forEach((x) => x.classList.remove("just"));
          p.classList.add("in", "just");
        }
        await sleep(i === logs.length - 1 ? 300 : 620);
      }
      parts.forEach((x) => x.classList.remove("just"));
      await sleep(5200);
    }
    running = false;
  }
})();

/* ---------- spotlight cards ---------- */
if (finePointer) {
  $$("[data-spot]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });
}

/* ---------- segmented tabs ---------- */
function segmented(list, onSelect) {
  const btns = $$("button", list);
  const ind = $(".seg__ind", list);
  function move(btn, animate = true) {
    if (!ind) return;
    if (!animate) ind.style.transition = "none";
    ind.style.width = `${btn.offsetWidth}px`;
    ind.style.transform = `translateX(${btn.offsetLeft - 4}px)`;
    ind.style.left = "4px";
    if (!animate) { ind.offsetWidth; ind.style.transition = ""; }
  }
  function select(i, focus = false) {
    btns.forEach((b, j) => {
      const on = j === i;
      b.setAttribute("aria-selected", on);
      b.tabIndex = on ? 0 : -1;
    });
    move(btns[i]);
    if (focus) btns[i].focus();
    btns[i].scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced ? "auto" : "smooth" });
    onSelect(i, btns[i]);
  }
  btns.forEach((b, i) => {
    b.addEventListener("click", () => select(i));
    b.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      select((i + d + btns.length) % btns.length, true);
    });
  });
  const init = Math.max(0, btns.findIndex((b) => b.getAttribute("aria-selected") === "true"));
  const place = () => move(btns[btns.findIndex((b) => b.getAttribute("aria-selected") === "true")] || btns[init], false);
  document.fonts?.ready.then(place);
  addEventListener("resize", place);
  place();
  return select;
}

const setupSeg = $(".term .seg");
if (setupSeg) {
  segmented(setupSeg, (i, btn) => {
    $$(".term pre").forEach((p) => { p.hidden = p.id !== btn.getAttribute("aria-controls"); });
  });
}

/* ---------- roles ---------- */
const crew = [
  { line: "Speed for the backlog, control for the platform.", ask: "Require a verified approval for every deletion on production, and deny server scripts there entirely.", gets: "Governance you set once and every agent obeys, SkyForge and every MCP client alike. Backups before risky writes, a kill switch, and a JSON-lines log of every decision for your audits." },
  { line: "Skip the boilerplate. Keep the craft.", ask: "Convert the if/else in AssignmentUtils into a Decision Builder table and update every caller.", gets: "Real artifacts in your update set: ES5 server code, schema checked against the instance, a five-lens self-review and a test run before it reaches you." },
  { line: "Configure the platform without writing script.", ask: "Add a Hardware refresh catalog item with model choice, cost center and a manager approval.", gets: "Catalog items, variables, UI policies, notifications and ACLs built the way ServiceNow expects, packaged and tested." },
  { line: "See the blast radius before anyone touches it.", ask: "Before we change how incidents are assigned, show me every script, flow and rule that depends on it.", gets: "Impact analysis across the instance before a change starts, and changes that follow your standards every time." },
  { line: "Deliver more in every engagement, consistently.", ask: "Build the customer’s facilities workspace from these six page designs, one update set per page.", gets: "Full Now Experience workspaces and Service Portals from design images, with one instance pinned per connection so client work never crosses over." },
  { line: "Describe the process. Get the flow.", ask: "When a new hire is onboarded, create the laptop, accounts and badge tasks in parallel and notify their manager.", gets: "Flow Designer flows, subflows and playbooks from plain English, tested with a real request before you see them." },
];
const roleSeg = $(".seg--roles");
const panel = $("[data-role-panel]");
if (roleSeg && panel) {
  if (!$(".seg__ind", roleSeg)) roleSeg.prepend(Object.assign(document.createElement("span"), { className: "seg__ind" }));
  const fill = (i) => {
    $("[data-role-line]", panel).textContent = crew[i].line;
    $("[data-role-ask]", panel).textContent = `“${crew[i].ask}”`;
    $("[data-role-gets]", panel).textContent = crew[i].gets;
  };
  fill(0);
  segmented(roleSeg, (i) => {
    panel.classList.remove("swap");
    fill(i);
    void panel.offsetWidth;
    panel.classList.add("swap");
  });
}

/* ---------- FAQ smooth expand ---------- */
$$(".faq details").forEach((d) => {
  const sum = $("summary", d);
  const body = $(".faq__a", d);
  sum.addEventListener("click", (e) => {
    e.preventDefault();
    if (d.open) {
      d.classList.remove("open");
      const end = () => { if (!d.classList.contains("open")) d.open = false; };
      if (reduced) end(); else body.addEventListener("transitionend", end, { once: true });
      setTimeout(end, 450);
    } else {
      d.open = true;
      requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("open")));
    }
  });
});

/* ---------- audit log ---------- */
const auditEl = $("[data-audit]");
function audit(obj) {
  if (!auditEl) return;
  const li = document.createElement("li");
  const parts = Object.entries({ t: clock(), ...obj }).map(([k, v]) => {
    const val = typeof v === "string" ? `"${esc(v)}"` : String(v);
    const cls = k === "decision" ? ` ${v}` : "";
    return `<span class="k">"${k}"</span>:<span class="v${cls}">${val}</span>`;
  });
  li.innerHTML = `{${parts.join(",")}}`;
  auditEl.append(li);
  while (auditEl.children.length > 9) auditEl.firstElementChild.remove();
}
const feed = [
  { src: "mcp", client: "claude-code", tool: "sn_query_table", table: "incident", decision: "allow" },
  { src: "hub", tool: "sn_update_set_manage", action: "create", decision: "allow" },
  { src: "mcp", client: "claude-desktop", tool: "sn_record_manage", action: "delete", records: 3, decision: "ask", backup: "xml" },
  { src: "hub", tool: "sn_script_manage", instance: "prod", decision: "deny", rule: "custom.no_server_scripts_prod" },
  { src: "mcp", client: "claude.ai", approval: "relayed", instance: "dev", decision: "allow" },
  { src: "hub", tool: "sn_get_table_metadata", table: "sys_user", decision: "allow" },
  { src: "mcp", client: "cursor", tool: "sn_record_manage", action: "update", records: 230, decision: "ask", backup: "xml" },
];
let fi = 0;
for (let i = 0; i < 6; i++) audit(feed[fi++ % feed.length]);
let auditVisible = false;
if (auditEl) new IntersectionObserver(([e]) => { auditVisible = e.isIntersecting; }).observe(auditEl);
setInterval(() => {
  if (stopped || document.hidden || !auditVisible) return;
  audit(feed[fi++ % feed.length]);
}, 2100);

/* ---------- approval demo ---------- */
(function approval() {
  const box = $("[data-approval]");
  if (!box) return;
  const ring = $("[data-ring]", box);
  const cd = $("[data-countdown]", box);
  const btns = $("[data-approval-btns]", box);
  const result = $("[data-approval-result]", box);
  const C = 175.9;
  const TOTAL = 600;
  let left = 599, decided = false, visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(box);
  const render = () => {
    cd.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    ring.style.strokeDashoffset = (C * (1 - left / TOTAL)).toFixed(2);
  };
  render();
  setInterval(() => {
    if (decided || !visible || document.hidden) return;
    left = left > 0 ? left - 1 : 599;
    render();
  }, 1000);
  function decide(ok) {
    decided = true;
    box.classList.add(ok ? "ok" : "no");
    btns.hidden = true;
    result.hidden = false;
    result.textContent = ok
      ? "Approved in the Hub · verified · single use. 3 records backed up to XML, then deleted."
      : "Rejected. Nothing was deleted, and the decision is in the audit log.";
    audit(ok
      ? { src: "hub", event: "approval", verified: true, records: 3, single_use: true, decision: "allow" }
      : { src: "hub", event: "approval", verified: true, records: 3, decision: "deny" });
    setTimeout(() => {
      box.classList.remove("ok", "no");
      result.hidden = true;
      btns.hidden = false;
      left = 599; decided = false; render();
    }, 7000);
  }
  $("[data-approve]", box).addEventListener("click", () => decide(true));
  $("[data-reject]", box).addEventListener("click", () => decide(false));
})();

/* ---------- kill switch ---------- */
(function killSwitch() {
  const sw = $(".kill[data-kill-toggle]");
  const toast = $("[data-toast]");
  const state = $("[data-kill-state]");
  const live = $("[data-live]");
  const idle = state ? state.textContent : "";
  function set(on) {
    stopped = on;
    root.classList.toggle("ground", on);
    if (sw) sw.setAttribute("aria-checked", on);
    if (state) state.textContent = on ? "All writes paused. The demos on this page stopped too." : idle;
    if (live) live.lastChild.textContent = on ? "Paused" : "Live";
    if (toast) toast.hidden = !on;
    audit({ src: "hub", event: on ? "kill_switch.on" : "kill_switch.off", scope: "all instances", decision: on ? "stop" : "allow" });
    if (!on) { const w = resumeWaiters; resumeWaiters = []; w.forEach((r) => r()); }
  }
  $$("[data-kill-toggle]").forEach((b) => b.addEventListener("click", () => set(!stopped)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && stopped) set(false); });
})();
