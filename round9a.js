/* round9a.js - Data Analyst Trainer, Round 9 part 1: flexible plans (any length from 1 day to 1 year,
   several plans kept side by side, topics chosen to fit the time), Laptop learning for every topic,
   phone/laptop mode, Home shows the active plan. Load AFTER round8b.js. Needs lap9.js. Data: "dat-r9-v1". */
(function () {
  "use strict";
  var main = document.getElementById("main");
  if (!main || !window.DAT7 || !window.DAT8 || typeof TOPICS === "undefined" || typeof LAP9 === "undefined") return;
  var D = window.DAT7, E = window.DAT8, esc = D.esc, header = D.header, bar = D.bar, toast = D.toast;
  var KEY = "dat-r9-v1";
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var R = load(KEY);
  R.plans = R.plans || []; R.lap = R.lap || {}; R.ticks = R.ticks || {}; R.done = R.done || {}; R.notes = R.notes || {}; R.mocks = R.mocks || []; R.snaps = R.snaps || [];
  if (!R.mode) R.mode = window.innerWidth >= 1024 ? "laptop" : "phone";
  function save() { localStorage.setItem(KEY, JSON.stringify(R)); }
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  var TBY = E.TBY, AREA = E.AREA, TREE = E.TREE, ORDER = E.ORDER, areaOf = E.areaOf;
  var T100 = typeof TOP100 !== "undefined" ? TOP100 : [];

  /* ---------- course sequence ---------- */
  var SEQ = {}, GI = {}, n = 0;
  ORDER.forEach(function (a) { (TREE[a] || []).forEach(function (g, gi) { g.ids.forEach(function (id) { SEQ[id] = n++; GI[id] = gi; }); }); });
  function groupName(id) { var g = (TREE[areaOf(id)] || []).at(GI[id] || 0); return g ? g.name : ""; }
  var LABAREA = { "Excel": "xl", "SQL": "sql", "Power BI": "pbi", "Python": "py", "Tableau": "tab", "Git & portfolio": "car", "Cloud": "de", "Career": "car" };
  var PROJS = [["recon", "fin", "Financial data reconciliation"], ["hr", "story", "HR attrition analytics"], ["churn", "story", "Customer churn analysis"], ["salesdash", "pbi", "Sales analysis dashboard"]];
  function labById(id) { return (D.labs || []).filter(function (l) { return l.id === id; }).at(0); }

  /* ---------- completion ---------- */
  function learned() { return E.learned(); }
  function srs() { return (E.R && E.R.srs) || {}; }
  function itemDone(it, plan) {
    if (R.done[it.k]) return true;
    if (it.t === "lesson") return !!learned()[it.id];
    if (it.t === "lap") return !!R.lap[it.id];
    if (it.t === "lab") return !!(D.labDone && D.labDone(it.id));
    if (it.t === "proj") { var p = (load("dat-r7a-v1").proj || {})[it.id]; return !!(p && p.done); }
    if (it.t === "rev") { var s = srs(); return it.cards.every(function (c) { return s["t:" + c]; }); }
    if (it.t === "mock") return R.mocks.filter(function (m) { return !plan || m.date >= plan.start; }).length >= it.n;
    return false;
  }
  function itemLink(it) {
    if (it.t === "lesson") return "#/topic/" + it.id;
    if (it.t === "lap") return "#/r9/lt/" + it.id;
    if (it.t === "lab") return "#/r7l/lab/" + it.id;
    if (it.t === "proj") return "#/r7p/project/" + it.id;
    if (it.t === "rev") { var s = srs(), c = it.cards.filter(function (x) { return !s["t:" + x]; }).at(0); return "#/r8/rev/card/" + (c === undefined ? it.cards.at(0) : c); }
    if (it.t === "mock") return "#/r9/mock";
    return "#/home";
  }
  var TICON = { lesson: "📘", lap: "💻", lab: "🧪", proj: "🏗️", rev: "⭐", mock: "🎤" };
  var TNAME = { lesson: "Lesson · phone", lap: "Laptop task", lab: "Laptop lab", proj: "Portfolio project", rev: "Interview revision", mock: "Mock interview" };

  /* ============================================================ PLAN BUILDER */
  function buildPlan(cfg) {
    var cap = Math.round(cfg.days * cfg.hours * 60), rem = cap, L = learned(), focus = cfg.areas, items = [], taken = {};
    var areas = ORDER.filter(function (a) { return focus.indexOf(a) >= 0; });
    var top = {}; T100.forEach(function (c) { top[c.at(5)] = 1; });
    var lessons = [];
    areas.forEach(function (a) { (TREE[a] || []).forEach(function (g, gi) { g.ids.forEach(function (id) { lessons.push({ id: id, a: a, gi: gi, pr: top[id] ? 1 : gi < 2 ? 2 : 3 }); }); }); });
    function add(it) { if (taken[it.k]) return true; if (cfg.skip && itemDone(it, null)) return true; if (it.mins > rem) return false; items.push(it); taken[it.k] = 1; rem -= it.mins; return true; }
    function lessonPair(x) {
      var ok = add({ k: "l:" + x.id, t: "lesson", id: x.id, title: TBY[x.id].at(1), mins: E.DEEP[x.id] !== undefined ? 18 : 12, a: x.a, gi: x.gi, sq: SEQ[x.id], sub: 0 });
      if (ok && cfg.laptop) add({ k: "x:" + x.id, t: "lap", id: x.id, title: "Laptop: " + TBY[x.id].at(1), mins: 25, a: x.a, gi: x.gi, sq: SEQ[x.id], sub: 1 });
    }
    function labs(setupOnly) {
      (D.labs || []).forEach(function (l, i) {
        var a = LABAREA[l.track];
        if (setupOnly ? l.track !== "Setup" : (l.track === "Setup" || !a || focus.indexOf(a) < 0)) return;
        add({ k: "b:" + l.id, t: "lab", id: l.id, title: l.t, mins: Math.min(l.mins || 45, 240), a: a || "found", gi: 98, sq: 1e5 + i, sub: 0, setup: setupOnly });
      });
    }
    function packs(max) {
      var out = 0;
      areas.forEach(function (a) {
        var idx = []; T100.forEach(function (c, i) { if (c.at(0) === a) idx.push(i); });
        for (var k = 0; k < idx.length && out < max; k += 8) { var cs = idx.slice(k, k + 8); if (add({ k: "r:" + a + ":" + k, t: "rev", cards: cs, title: "Revise " + AREA[a].name + " - Top 100 cards " + (k + 1) + "-" + (k + cs.length), mins: cs.length * 4, a: a, gi: 0, sq: k, sub: 0 })) out++; }
      });
    }
    function mocks(count) { for (var m = 1; m <= count; m++) add({ k: "m:" + m, t: "mock", n: m, title: "Mock interview " + m + " (30 min, mixed)", mins: 30, a: "car", gi: 0, sq: m, sub: 0 }); }
    var nMock = cfg.days < 2 ? (cfg.goal === "interview" ? 1 : 0) : Math.max(1, Math.min(cfg.goal === "interview" ? 5 : 4, Math.round(cfg.days / (cfg.goal === "interview" ? 2 : 21))));
    if (cfg.goal === "interview") {
      mocks(nMock); packs(99);
      lessons.filter(function (x) { return x.pr === 1; }).forEach(lessonPair);
      if (cfg.laptop) labs(true);
      lessons.filter(function (x) { return x.pr === 2; }).forEach(lessonPair);
      if (cfg.laptop) { labs(false); PROJS.forEach(function (p) { if (focus.indexOf(p.at(1)) >= 0) add({ k: "p:" + p.at(0), t: "proj", id: p.at(0), title: p.at(2), mins: 75, a: p.at(1), gi: 99, sq: 0, sub: 0 }); }); }
      lessons.filter(function (x) { return x.pr === 3; }).forEach(lessonPair);
    } else {
      var reserve = cfg.days >= 5 ? Math.round(cap * 0.12) : 0; rem -= reserve;
      if (cfg.laptop) labs(true);
      lessons.filter(function (x) { return x.pr === 1; }).forEach(lessonPair);
      lessons.filter(function (x) { return x.pr === 2; }).forEach(lessonPair);
      if (cfg.laptop) labs(false);
      if (cfg.laptop) PROJS.forEach(function (p) { if (focus.indexOf(p.at(1)) >= 0) add({ k: "p:" + p.at(0), t: "proj", id: p.at(0), title: p.at(2), mins: 75, a: p.at(1), gi: 99, sq: 0, sub: 0 }); });
      lessons.filter(function (x) { return x.pr === 3; }).forEach(lessonPair);
      rem += reserve; packs(99); mocks(nMock);
    }
    var ar = {}; ORDER.forEach(function (a, i) { ar[a] = i; });
    function phase(it) { if (it.setup) return 0; if (it.t === "rev") return cfg.goal === "interview" ? 0.5 : 3; if (it.t === "mock") return 4; if (it.t === "proj") return 2; return 1; }
    items.sort(function (x, y) { return (phase(x) - phase(y)) || ((ar[x.a] || 0) - (ar[y.a] || 0)) || (x.gi - y.gi) || (x.sq - y.sq) || (x.sub - y.sub); });
    var dayCap = cfg.hours * 60, day = 1, used = 0;
    items.forEach(function (it) { if (used > 0 && used + it.mins > dayCap * 1.1) { day++; used = 0; } it.day = Math.min(day, cfg.days); used += it.mins; });
    var all = lessons.filter(function (x) { return !(cfg.skip && L[x.id]); }).length, inPlan = items.filter(function (x) { return x.t === "lesson"; }).length;
    var cnt = {}; items.forEach(function (x) { cnt[x.t] = (cnt[x.t] || 0) + 1; });
    return { items: items, cap: cap, used: cap - rem, cnt: cnt, leftOut: Math.max(0, all - inPlan), lastDay: day };
  }

  /* ============================================================ PLAN STATE */
  function active() { return R.plans.filter(function (p) { return p.id === R.active; }).at(0) || null; }
  function dayOf(p) { var d = Math.floor((new Date(today() + "T00:00:00") - new Date(p.start + "T00:00:00")) / 864e5) + 1; return Math.max(1, Math.min(p.days, d)); }
  function prog(p) { var d = p.items.filter(function (it) { return itemDone(it, p); }).length; return { done: d, total: p.items.length, pct: p.items.length ? d / p.items.length : 0 }; }
  function durLabel(d) { return d === 1 ? "1 day" : d === 7 ? "1 week" : d === 14 ? "2 weeks" : d === 30 ? "1 month" : d === 60 ? "2 months" : d === 90 ? "3 months" : d === 180 ? "6 months" : d === 365 ? "1 year" : d + " days"; }

  var V = {};
  window.DAT9 = { V: V, R: R, save: save, active: active, dayOf: dayOf, itemDone: itemDone, itemLink: itemLink, prog: prog, TICON: TICON, render: function (k) { render(k); } };

  /* ---------- plan list ---------- */
  V.plans = function () {
    var h = header("My plans", "#/home");
    h += '<a class="btn wide" href="#/r9/new">＋ Create a new plan</a><div class="card muted">You can keep as many plans as you like. Creating a new one never deletes the old ones - switch between them at any time. Your progress is shared, so anything you finish counts in every plan.</div>';
    if (!R.plans.length) h += '<div class="card hero center"><h2>No plan yet</h2><p>Pick a time period - 1 day, 10 days, 1 month, 3 months or anything else - and the app chooses the topics, laptop tasks, labs and revision that fit.</p><a class="btn" href="#/r9/new">Create my first plan</a></div>';
    R.plans.slice().reverse().forEach(function (p) {
      var pr = prog(p), on = p.id === R.active;
      h += '<div class="card r9plan' + (on ? " on" : "") + '"><div class="pline"><b>' + esc(p.name) + "</b>" + (on ? '<span class="r9badge">Active</span>' : "") + '</div><div class="muted">' + durLabel(p.days) + " · " + p.hours + " h/day · " + (p.goal === "interview" ? "interview prep" : "full learning") + (p.laptop ? " · phone + laptop" : " · phone only") + " · started " + esc(p.start) + "</div>" + bar(pr.pct) + '<div class="muted">' + pr.done + " of " + pr.total + " items done" + (on ? " · day " + dayOf(p) + " of " + p.days : "") + '</div><div class="row">' + (on ? '<a class="btn small" href="#/r9/today">Open today</a>' : '<button type="button" class="btn small r9sw" data-p="' + p.id + '">Make active</button>') + '<a class="btn small ghost" href="#/r9/days/' + p.id + '">All days</a><button type="button" class="btn small ghost r9del" data-p="' + p.id + '">Delete</button></div></div>';
    });
    h += '<a class="card arow" href="#/plan"><span class="big">📅</span><div><b>Classic 90-day plan</b><div class="muted">The original plan is still available</div></div></a>';
    return h;
  };
  V.plans.after = function () {
    all(".r9sw").forEach(function (b) { b.onclick = function () { R.active = b.getAttribute("data-p"); save(); toast("Plan switched"); render(); }; });
    all(".r9del").forEach(function (b) { b.onclick = function () { var id = b.getAttribute("data-p"), p = R.plans.filter(function (x) { return x.id === id; }).at(0); if (!confirm("Delete the plan '" + p.name + "'? Your learning progress is NOT deleted.")) return; R.plans = R.plans.filter(function (x) { return x.id !== id; }); if (R.active === id) R.active = (R.plans.at(-1) || {}).id; save(); render(); }; });
  };

  /* ---------- new plan ---------- */
  var DURS = [[1, "1 day"], [3, "3 days"], [7, "1 week"], [10, "10 days"], [14, "2 weeks"], [30, "1 month"], [60, "2 months"], [90, "3 months"], [180, "6 months"], [365, "1 year"]];
  var HRS = [0.5, 1, 1.5, 2, 3, 4, 6, 8];
  var F = null;
  function freshForm() { var p = active(); return { days: 30, hours: p ? p.hours : 2, goal: "learn", laptop: true, skip: true, areas: ORDER.slice(), start: today(), name: "" }; }
  V.new = function () {
    if (!F) F = freshForm();
    var h = header("Create a plan", "#/r9/plans");
    h += '<div class="card"><h3>1. How long?</h3><div class="r9chips">' + DURS.map(function (d) { return '<button type="button" class="r9chip' + (F.days === d.at(0) ? " on" : "") + '" data-d="' + d.at(0) + '">' + d.at(1) + "</button>"; }).join("") + '</div><label class="muted">Or any number of days: <input id="r9days" type="number" min="1" max="730" value="' + F.days + '" class="r9num"></label></div>';
    h += '<div class="card"><h3>2. Hours per day</h3><div class="r9chips">' + HRS.map(function (x) { return '<button type="button" class="r9chip' + (F.hours === x ? " on" : "") + '" data-h="' + x + '">' + x + " h</button>"; }).join("") + "</div></div>";
    h += '<div class="card"><h3>3. Goal</h3><div class="r9chips"><button type="button" class="r9chip' + (F.goal === "learn" ? " on" : "") + '" data-g="learn">📘 Learn properly (lessons first)</button><button type="button" class="r9chip' + (F.goal === "interview" ? " on" : "") + '" data-g="interview">🎤 Interview prep (revision first)</button></div></div>';
    h += '<div class="card"><h3>4. Where will you study?</h3><div class="r9chips"><button type="button" class="r9chip' + (F.laptop ? " on" : "") + '" data-l="1">📱 + 💻 Phone and laptop</button><button type="button" class="r9chip' + (!F.laptop ? " on" : "") + '" data-l="0">📱 Phone only</button></div></div>';
    h += '<div class="card"><h3>5. Areas to include</h3><div class="r9chips">' + ORDER.map(function (a) { return '<button type="button" class="r9chip' + (F.areas.indexOf(a) >= 0 ? " on" : "") + '" data-a="' + a + '">' + AREA[a].icon + " " + esc(AREA[a].name) + "</button>"; }).join("") + '</div><div class="row"><button type="button" class="btn small ghost" id="r9all">All</button><button type="button" class="btn small ghost" id="r9core">Core: Excel, SQL, Power BI, Python, Statistics</button></div></div>';
    h += '<div class="card"><h3>6. Details</h3><label class="r9lab"><input type="checkbox" id="r9skip"' + (F.skip ? " checked" : "") + '> Skip what I have already completed</label><label class="muted">Start date <input id="r9start" type="date" value="' + esc(F.start) + '" class="r9num"></label><label class="muted">Plan name <input id="r9name" class="search" placeholder="e.g. 10-day interview sprint" value="' + esc(F.name) + '"></label></div>';
    h += '<div class="card r9prev" id="r9prev"></div><button class="btn wide ok" id="r9make">Create this plan</button>';
    return h;
  };
  function preview() {
    var b = buildPlan(F), c = b.cnt, box = $("#r9prev"); if (!box) return b;
    var hours = Math.round(b.used / 60 * 10) / 10;
    box.innerHTML = "<h3>What this plan includes</h3><div class=\"r9stats\">" + [["lesson", "lessons"], ["lap", "laptop tasks"], ["lab", "laptop labs"], ["proj", "projects"], ["rev", "revision packs"], ["mock", "mock interviews"]].map(function (x) { return "<div><b>" + (c[x.at(0)] || 0) + "</b><span>" + TICON[x.at(0)] + " " + x.at(1) + "</span></div>"; }).join("") + "</div>" +
      '<p class="muted">About ' + hours + " hours of study over " + durLabel(F.days) + " (" + Math.round(F.hours * 60) + " min/day)." + (b.leftOut ? " <b>" + b.leftOut + " lessons in the chosen areas do not fit</b> - choose a longer period or more hours to include them." : " Every lesson in the chosen areas fits.") + "</p>" +
      '<p class="muted">First items: ' + b.items.slice(0, 5).map(function (it) { return TICON[it.t] + " " + esc(it.title); }).join(" · ") + "</p>";
    return b;
  }
  V.new.after = function () {
    function redraw() { render(true); }
    all("[data-d]").forEach(function (b) { b.onclick = function () { F.days = +b.getAttribute("data-d"); if (F.days <= 3) F.goal = "interview"; redraw(); }; });
    all("[data-h]").forEach(function (b) { b.onclick = function () { F.hours = +b.getAttribute("data-h"); redraw(); }; });
    all("[data-g]").forEach(function (b) { b.onclick = function () { F.goal = b.getAttribute("data-g"); redraw(); }; });
    all("[data-l]").forEach(function (b) { b.onclick = function () { F.laptop = b.getAttribute("data-l") === "1"; redraw(); }; });
    all("[data-a]").forEach(function (b) { b.onclick = function () { var a = b.getAttribute("data-a"), i = F.areas.indexOf(a); if (i >= 0) { if (F.areas.length > 1) F.areas.splice(i, 1); } else F.areas.push(a); redraw(); }; });
    $("#r9all").onclick = function () { F.areas = ORDER.slice(); redraw(); };
    $("#r9core").onclick = function () { F.areas = ["xl", "sql", "pbi", "py", "st"]; redraw(); };
    $("#r9days").onchange = function () { F.days = Math.max(1, Math.min(730, Math.round(+this.value || 1))); redraw(); };
    $("#r9skip").onchange = function () { F.skip = this.checked; preview(); };
    $("#r9start").onchange = function () { F.start = this.value || today(); };
    $("#r9name").oninput = function () { F.name = this.value; };
    preview();
    $("#r9make").onclick = function () {
      var b = buildPlan(F);
      if (!b.items.length) { toast("Nothing to plan - add areas or turn off 'skip completed'"); return; }
      var p = { id: "p" + Date.now(), name: F.name.trim() || durLabel(F.days) + (F.goal === "interview" ? " interview plan" : " learning plan"), created: today(), start: F.start, days: F.days, hours: F.hours, goal: F.goal, laptop: F.laptop, skip: F.skip, areas: F.areas.slice(), items: b.items, leftOut: b.leftOut };
      R.plans.push(p); R.active = p.id; save(); F = null; D.confetti(); toast("Plan created - your other plans are kept"); location.hash = "#/r9/today";
    };
  };

  /* ---------- today ---------- */
  function itemRow(it, p) {
    var d = itemDone(it, p);
    return '<div class="r9it' + (d ? " done" : "") + '"><button type="button" class="r9ck" data-k="' + esc(it.k) + '" aria-label="Mark done">' + (d ? "✓" : "") + '</button><a href="' + itemLink(it) + '"><span class="r9ti">' + TICON[it.t] + '</span><span><b>' + esc(it.title) + '</b><span class="muted">' + TNAME[it.t] + " · ~" + it.mins + " min</span></span></a></div>";
  }
  V.today = function () {
    var p = active(); if (!p) { location.hash = "#/r9/plans"; return ""; }
    var d = dayOf(p), pr = prog(p), todays = p.items.filter(function (it) { return it.day === d; }), late = p.items.filter(function (it) { return it.day < d && !itemDone(it, p); }), next = p.items.filter(function (it) { return it.day === d + 1; });
    var tDone = todays.filter(function (it) { return itemDone(it, p); }).length, mins = todays.reduce(function (s, it) { return s + (itemDone(it, p) ? 0 : it.mins); }, 0);
    var behind = p.items.filter(function (it) { return it.day < d && !itemDone(it, p); }).length;
    var h = header(p.name, "#/r9/plans");
    h += '<div class="card hero"><div class="muted">Day ' + d + " of " + p.days + " · " + p.hours + " h/day · " + (p.goal === "interview" ? "interview prep" : "full learning") + '</div><h2>' + (todays.length ? tDone + " of " + todays.length + " done today" : "No items scheduled today") + "</h2>" + bar(pr.pct) + '<div class="muted">' + pr.done + " of " + pr.total + " items done overall · " + (behind ? behind + " behind schedule" : "on track 👍") + (mins ? " · ~" + mins + " min left today" : "") + "</div></div>";
    h += '<div class="r9mode"><span class="muted">Study mode:</span><button type="button" class="r9chip' + (R.mode === "phone" ? " on" : "") + '" data-m="phone">📱 Phone</button><button type="button" class="r9chip' + (R.mode === "laptop" ? " on" : "") + '" data-m="laptop">💻 Laptop</button></div>';
    if (late.length) h += '<div class="card warn"><h3>Catch up (' + late.length + ")</h3>" + late.slice(0, 12).map(function (it) { return itemRow(it, p); }).join("") + (late.length > 12 ? '<div class="muted">+' + (late.length - 12) + " more</div>" : "") + "</div>";
    var list = todays.slice(); if (R.mode === "laptop") list.sort(function (a, b) { return (a.t === "lap" || a.t === "lab" ? 0 : 1) - (b.t === "lap" || b.t === "lab" ? 0 : 1); });
    h += '<div class="card"><h3>Today · Day ' + d + "</h3>" + (list.length ? list.map(function (it) { return itemRow(it, p); }).join("") : '<p class="muted">Free day - review due cards or catch up.</p>') + "</div>";
    if (next.length) h += '<details class="card"><summary>Tomorrow (' + next.length + " items)</summary>" + next.map(function (it) { return itemRow(it, p); }).join("") + "</details>";
    h += '<div class="row"><a class="btn small ghost" href="#/r9/days/' + p.id + '">📅 All days</a><a class="btn small ghost" href="#/r9/laptop">💻 Laptop learning</a><a class="btn small ghost" href="#/r9/new">＋ New plan</a><a class="btn small ghost" href="#/r9/plans">My plans</a></div>';
    return h;
  };
  function bindChecks() {
    all(".r9ck").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-k"); if (R.done[k]) delete R.done[k]; else R.done[k] = today(); save(); render(true); }; });
    all("[data-m]").forEach(function (b) { b.onclick = function () { R.mode = b.getAttribute("data-m"); save(); toast(R.mode === "laptop" ? "Laptop mode: laptop tasks come first" : "Phone mode"); render(true); }; });
  }
  V.today.after = bindChecks;

  /* ---------- all days ---------- */
  V.days = function (id, sel) {
    var p = R.plans.filter(function (x) { return x.id === id; }).at(0) || active(); if (!p) return header("Not found", "#/r9/plans");
    var d = dayOf(p), last = Math.max.apply(null, p.items.map(function (it) { return it.day; }).concat(1)), s = +sel || d;
    var h = header(p.name + " · all days", "#/r9/plans") + '<div class="r9days">';
    for (var i = 1; i <= Math.min(p.days, Math.max(last, d)); i++) { var its = p.items.filter(function (it) { return it.day === i; }), dn = its.length && its.every(function (it) { return itemDone(it, p); }); h += '<a class="r9day' + (i === s ? " sel" : "") + (i === d ? " now" : "") + (dn ? " done" : "") + (its.length ? "" : " empty") + '" href="#/r9/days/' + p.id + "/" + i + '">' + i + "</a>"; }
    h += "</div>" + (last < p.days ? '<div class="muted">Days ' + (last + 1) + "-" + p.days + " are buffer days for revision and catch-up.</div>" : "");
    var its2 = p.items.filter(function (it) { return it.day === s; });
    h += '<div class="card"><h3>Day ' + s + (s === d ? " (today)" : "") + "</h3>" + (its2.length ? its2.map(function (it) { return itemRow(it, p); }).join("") : '<p class="muted">Buffer day.</p>') + "</div>";
    return h;
  };
  V.days.after = bindChecks;

  /* ============================================================ LAPTOP LEARNING */
  var LF = "learned";
  V.laptop = function (f) {
    LF = f || LF;
    var L = learned(), p = active(), inPlan = {}; if (p) p.items.forEach(function (it) { if (it.t === "lesson" || it.t === "lap") inPlan[it.id] = 1; });
    var ids = TOPICS.map(function (t) { return t.at(0); }).filter(function (id) { return LF === "all" || (LF === "learned" ? L[id] : LF === "plan" ? inPlan[id] : !R.lap[id] && L[id]); });
    var doneN = Object.keys(R.lap).filter(function (id) { return TBY[id]; }).length;
    var h = header("Laptop learning", "#/home");
    h += '<div class="card hero"><h2>' + doneN + " of " + TOPICS.length + ' topics practised on the laptop</h2><div class="muted">Every topic has a hands-on laptop task: the tool to use, the example to run, a practice task and how to check it. Learn on the phone, then do it here on the laptop.</div>' + bar(doneN / TOPICS.length) + '<div class="row"><a class="btn small" href="#/r7l/lab/setup-tools">🧰 Install tools</a><a class="btn small ghost" href="#/r7p/data">📁 Datasets</a><a class="btn small ghost" href="#/r7l">🧪 All laptop labs</a></div></div>';
    h += '<div class="r9chips">' + [["learned", "Learned in the app"], ["todo", "Learned, not yet on laptop"], ["plan", "In my active plan"], ["all", "All topics"]].map(function (x) { return '<a class="r9chip' + (LF === x.at(0) ? " on" : "") + '" href="#/r9/laptop/' + x.at(0) + '">' + x.at(1) + "</a>"; }).join("") + "</div>";
    if (!ids.length) h += '<div class="card muted">' + (LF === "learned" || LF === "todo" ? "Mark lessons as learned on your phone and they appear here for laptop practice. Or choose 'All topics'." : "No topics in this view yet.") + "</div>";
    ORDER.forEach(function (a) {
      var aid = ids.filter(function (id) { return areaOf(id) === a; }); if (!aid.length) return;
      var dn = aid.filter(function (id) { return R.lap[id]; }).length;
      h += '<details class="card"' + (ids.length < 40 ? " open" : "") + '><summary><span class="pline"><span>' + AREA[a].icon + " " + esc(AREA[a].name) + ' <span class="muted">· ' + esc(LAP9.tools[a] ? LAP9.tools[a].at(0) : "") + '</span></span><span class="muted">' + dn + "/" + aid.length + "</span></span></summary>";
      (TREE[a] || []).forEach(function (g) { var gi = g.ids.filter(function (id) { return aid.indexOf(id) >= 0; }); if (!gi.length) return; h += '<div class="r9gh">' + esc(g.name) + "</div>" + gi.map(function (id) { return '<a class="r9lt' + (R.lap[id] ? " done" : "") + '" href="#/r9/lt/' + id + '"><span class="r9ti">' + (R.lap[id] ? "✅" : L[id] ? "📘" : "⬜") + "</span><span>" + esc(TBY[id].at(1)) + "</span></a>"; }).join(""); });
      h += "</details>";
    });
    return h + '<div class="card muted">✅ done on laptop · 📘 learned in the app · ⬜ not started</div>';
  };
  function formulas(code) { return String(code || "").split("\n").map(function (l) { var i = l.indexOf("="); if (i < 0) return ""; var f = l.slice(i), cut = f.search(/\s{2,}|\s->|\s→/); return (cut > 0 ? f.slice(0, cut) : f).trim(); }).filter(function (f) { return f.length > 1 && /^=[A-Z]/.test(f.toUpperCase()); }); }
  function sheetTSV() { return typeof Engine !== "undefined" && Engine.SHEET ? [Engine.SHEET_HEAD].concat(Engine.SHEET).map(function (r) { return r.join("\t"); }).join("\n") : ""; }
  V.lt = function (id) {
    var t = TBY[id]; if (!t) return header("Not found", "#/r9/laptop");
    var a = areaOf(id), tool = LAP9.tools[a] || ["Laptop", "setup-files", ""], gname = groupName(id), task = ((LAP9.groups[a] || {})[gname]) || "Apply this topic to one of the practice datasets and write down what you found.";
    var lang = t.at(5) || "text", code = t.at(6), tk = R.ticks[id] || {}, L = learned();
    var labs = (D.labs || []).filter(function (l) { return (l.lessons || []).indexOf(id) >= 0; });
    var steps = [];
    steps.push(["Learn it on the phone", 'Read the lesson' + (L[id] ? " (✓ learned)" : "") + ' and do <a href="#/r7/check/' + id + '">Check your understanding</a>.', '<a class="btn small ghost" href="#/topic/' + id + '">📘 Open lesson</a>']);
    var setup = tool.at(1).split(" ").map(labById).filter(Boolean);
    steps.push(["Set up " + esc(tool.at(0)), "One-time setup - skip if already done.", setup.map(function (l) { return '<a class="btn small ghost" href="#/r7l/lab/' + l.id + '">' + l.icon + " " + esc(l.t) + (D.labDone && D.labDone(l.id) ? " ✓" : "") + "</a>"; }).join(" ")]);
    if (code) {
      var ex = '<p class="muted">' + esc(LAP9.howto[lang] || LAP9.howto.text) + '</p><pre class="pre r9code">' + esc(code) + '</pre><button type="button" class="btn small r9cp" data-c="code">Copy example</button>';
      if (lang === "python") ex += '<details><summary>Setup cell (run once)</summary><pre class="pre">' + esc(LAP9.pySetup) + '</pre><button type="button" class="btn small ghost r9cp" data-c="py">Copy setup</button></details>';
      if (lang === "excel" && sheetTSV()) ex += '<details open><summary>Practice table (paste into A1)</summary><pre class="pre">' + esc(sheetTSV()) + '</pre><button type="button" class="btn small ghost r9cp" data-c="tsv">Copy table</button></details>';
      steps.push(["Run the example on your laptop", "Type or paste the lesson example into " + esc(tool.at(0)) + " and check you get the same result as the app.", ex]);
    }
    steps.push(["Practice task", esc(task), ""]);
    steps.push(["Extend it", esc(tool.at(2)), ""]);
    steps.push(["Write it down", "Two lines: what you did and what you learned. Add the file to your DA-Practice folder (or GitHub).", '<textarea class="code" id="r9note" rows="3" placeholder="What I did, my result, what I learned…">' + esc(R.notes[id] || "") + "</textarea>"]);
    var h = header("Laptop: " + t.at(1), "#/r9/laptop");
    h += '<div class="card hero"><div class="muted">' + AREA[a].icon + " " + esc(AREA[a].name) + " › " + esc(gname) + '</div><h2>💻 ' + esc(tool.at(0)) + '</h2><div class="muted">' + esc(t.at(2)) + "</div></div>";
    if (lang === "sql" || lang === "excel" || lang === "python" || lang === "dax") {
      h += '<details class="card r9run"' + (R.mode === "phone" ? " open" : "") + '><summary>📱 Try it in the app first</summary>';
      if (lang === "sql") h += '<textarea id="r9sql" class="code" rows="6" spellcheck="false" autocapitalize="off">' + esc(code) + '</textarea><button type="button" class="btn small" id="r9runsql">▶ Run on the practice data</button><div id="r9out"></div>';
      else if (lang === "excel") { var fs = formulas(code); h += fs.length ? fs.map(function (f, k) { return '<div class="r9frm"><code>' + esc(f) + '</code><button type="button" class="btn small r9calc" data-k="' + k + '">=</button><span id="r9fr' + k + '"></span></div>'; }).join("") : '<a class="btn small" href="#/r4/xl">Open Formula Studio</a>'; }
      else if (lang === "python") h += '<p class="muted">Python runs inside the app on the lesson page.</p><a class="btn small" href="#/topic/' + id + '">▶ Open the lesson and press Run</a> <a class="btn small ghost" href="#/r4/nb">📓 Python Notebook</a>';
      else h += '<a class="btn small" href="#/r4/dax">⚡ DAX Measure Lab</a> <a class="btn small ghost" href="#/r4/labs">🧪 DAX labs</a>';
      h += "</details>";
    }
    h += '<div class="card"><h3>Steps on your laptop</h3>' + steps.map(function (s, k) { return '<div class="r9st' + (tk[k] ? " on" : "") + '"><label><input type="checkbox" data-k="' + k + '"' + (tk[k] ? " checked" : "") + '><b>' + (k + 1) + ". " + s.at(0) + '</b></label><div class="r9sb">' + s.at(1) + (s.at(2) ? '<div class="r9sx">' + s.at(2) + "</div>" : "") + "</div></div>"; }).join("") + "</div>";
    if (labs.length) h += '<div class="card"><h3>🧪 Full laptop labs for this topic</h3>' + labs.map(function (l) { return '<a class="r9lt" href="#/r7l/lab/' + l.id + '"><span class="r9ti">' + l.icon + "</span><span>" + esc(l.t) + (D.labDone && D.labDone(l.id) ? " ✓" : "") + "</span></a>"; }).join("") + "</div>";
    h += '<button class="btn wide ' + (R.lap[id] ? "ghost" : "ok") + '" id="r9ld">' + (R.lap[id] ? "✓ Done on laptop (tap to undo)" : "Mark laptop task done") + "</button>";
    var seq = TOPICS.map(function (x) { return x.at(0); }).sort(function (x, y) { return SEQ[x] - SEQ[y]; }), i = seq.indexOf(id);
    h += '<div class="row spread">' + (i > 0 ? '<a class="btn small ghost" href="#/r9/lt/' + seq.at(i - 1) + '">‹ Previous topic</a>' : "<span></span>") + (i < seq.length - 1 ? '<a class="btn small ghost" href="#/r9/lt/' + seq.at(i + 1) + '">Next topic ›</a>' : "") + "</div>";
    return h;
  };
  V.lt.after = function (id) {
    var t = TBY[id]; if (!t) return;
    function copy(x) { if (navigator.clipboard) navigator.clipboard.writeText(x).then(function () { toast("Copied"); }, function () { toast("Select and copy manually"); }); }
    all(".r9cp").forEach(function (b) { b.onclick = function () { var c = b.getAttribute("data-c"); copy(c === "py" ? LAP9.pySetup : c === "tsv" ? sheetTSV() : t.at(6)); }; });
    all(".r9st input").forEach(function (cb) { cb.onchange = function () { var tk = R.ticks[id] = R.ticks[id] || {}; tk[cb.getAttribute("data-k")] = cb.checked; cb.closest(".r9st").classList.toggle("on", cb.checked); save(); }; });
    var nt = $("#r9note"); if (nt) nt.addEventListener("input", function () { if (this.value.trim()) R.notes[id] = this.value; else delete R.notes[id]; save(); });
    $("#r9ld").onclick = function () { if (R.lap[id]) delete R.lap[id]; else { R.lap[id] = today(); D.confetti(); toast("Laptop task done!"); } save(); render(true); };
    var rs = $("#r9runsql"); if (rs) rs.onclick = function () { var out = $("#r9out"); out.innerHTML = '<div class="muted">Running…</div>'; D.getDB().then(function (db) { try { out.innerHTML = D.tableHTML(D.runSQL(db, $("#r9sql").value), 20); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; } }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); };
    var fs = formulas(t.at(6));
    all(".r9calc").forEach(function (b) { b.onclick = function () { var k = +b.getAttribute("data-k"), r = Engine.evalFormula(fs.at(k)); $("#r9fr" + k).textContent = r.error ? r.error : "= " + Engine.show(r.value); }; });
  };

  /* ============================================================ HOME AND LESSON PATCHES */
  function patchHome() {
    var h = location.hash || "#/home";
    if (h !== "#/home" && h !== "#/" && h !== "#") return;
    var hero = main.querySelector(".hero"); if (!hero) return;
    var p = active(); document.body.classList.toggle("r9has", !!p);
    if (!main.querySelector(".r9home")) {
      var box = document.createElement("div"); box.className = "card r9home";
      if (p) {
        var d = dayOf(p), td = p.items.filter(function (it) { return it.day === d; }), dn = td.filter(function (it) { return itemDone(it, p); }).length, nx = td.filter(function (it) { return !itemDone(it, p); }).at(0) || p.items.filter(function (it) { return !itemDone(it, p); }).at(0), pr = prog(p);
        box.innerHTML = '<div class="pline"><b>📅 ' + esc(p.name) + '</b><a href="#/r9/plans">' + R.plans.length + " plan" + (R.plans.length > 1 ? "s" : "") + ' ›</a></div><div class="muted">Day ' + d + " of " + p.days + " · today " + dn + "/" + td.length + " done · overall " + Math.round(pr.pct * 100) + "%</div>" + bar(pr.pct) + (nx ? '<a class="r9next" href="' + itemLink(nx) + '"><span class="r9ti">' + TICON[nx.t] + '</span><span><span class="muted">Next up</span><b>' + esc(nx.title) + "</b></span></a>" : "<p>🎉 Plan complete!</p>") + '<div class="row"><a class="btn small" href="#/r9/today">Today</a><a class="btn small ghost" href="#/r9/laptop">💻 Laptop learning</a><a class="btn small ghost" href="#/r9/new">＋ New plan</a></div>';
      } else box.innerHTML = '<b>📅 Plan your learning</b><div class="muted">1 day, 10 days, 1 month, 3 months - any period. The app picks the topics, laptop tasks and revision that fit, and keeps all your plans.</div><div class="row"><a class="btn small" href="#/r9/new">Create a plan</a><a class="btn small ghost" href="#/r9/laptop">💻 Laptop learning</a></div>';
      hero.parentNode.insertBefore(box, hero.nextSibling);
    }
    if (p && !hero.getAttribute("data-r9")) {
      hero.setAttribute("data-r9", "1");
      var d2 = dayOf(p), m = hero.querySelector(".herotext .muted") || hero.querySelector(".muted");
      if (m && /Day \d+ of 90/.test(m.textContent)) m.textContent = m.textContent.replace(/Day \d+ of 90/, "Day " + d2 + " of " + p.days + " · " + p.name);
      var h2 = hero.querySelector("h2"), nx2 = p.items.filter(function (it) { return it.day === d2 && !itemDone(it, p); }).at(0);
      if (h2 && nx2) h2.textContent = "Today: " + nx2.title;
      var tb = hero.querySelector('a[href^="#/day/"]'); if (tb) tb.setAttribute("href", "#/r9/today");
      var ab = hero.querySelector('a[href="#/plan"]'); if (ab) { ab.setAttribute("href", "#/r9/plans"); ab.textContent = "My plans"; }
    }
  }
  function patchTopic() {
    var h = location.hash || ""; if (h.indexOf("#/topic/") !== 0 || main.querySelector(".r9tl")) return;
    var id = h.replace("#/topic/", "").split("?").shift(); if (!TBY[id]) return;
    var bar1 = main.querySelector(".r8tb"), a = document.createElement("a");
    a.className = "btn small ghost r9tl"; a.href = "#/r9/lt/" + id; a.textContent = R.lap[id] ? "💻 Laptop ✓" : "💻 Laptop task";
    if (bar1) bar1.appendChild(a); else { var first = main.querySelector(".card"); if (first) first.parentNode.insertBefore(a, first); }
    if (R.mode === "laptop") {
      var ar = areaOf(id), tool = LAP9.tools[ar], task = (LAP9.groups[ar] || {})[groupName(id)];
      var c = document.createElement("a"); c.className = "card r9lcard"; c.href = "#/r9/lt/" + id;
      c.innerHTML = '<b>💻 Laptop mode · ' + esc(tool ? tool.at(0) : "") + "</b><div class=\"muted\">" + esc(task || "") + '</div><span class="btn small">Open laptop task ›</span>';
      var tools = main.querySelector(".r8tools"); (tools || a).parentNode.insertBefore(c, (tools || a).nextSibling);
    }
  }

  /* ============================================================ ROUTER + NAV + STYLES */
  function current() { var hh = location.hash || ""; if (hh !== "#/r9" && hh.indexOf("#/r9/") !== 0) return null; var p = hh.split("?").shift().replace(/^#\/r9\/?/, "").split("/"); return { name: p.shift() || (active() ? "today" : "plans"), a: p.shift(), b: p.shift() }; }
  function render(keep) {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.plans, y = window.scrollY;
    var html = v.call(null, c.a, c.b); if (!html) return;
    main.innerHTML = html; if (v.after) v.after.call(null, c.a, c.b);
    main.classList.remove("r8in"); void main.offsetWidth; main.classList.add("r8in");
    all("nav a").forEach(function (x) { x.classList.toggle("on", (x.getAttribute("href") || "").indexOf("#/r9/" + c.name) === 0); });
    window.scrollTo(0, keep ? y : 0);
  }
  window.DAT9.render = render;
  window.addEventListener("hashchange", function () { render(); });
  new MutationObserver(function () { if (!current()) { patchHome(); patchTopic(); } }).observe(main, { childList: true });
  var nav = document.querySelector("nav"), srch = nav && nav.querySelector(".r8navs");
  if (nav) [["📅", "My plan", "#/r9/today"], ["💻", "Laptop learning", "#/r9/laptop"]].forEach(function (x) { var l = document.createElement("a"); l.className = "r8nav"; l.href = x.at(2); l.innerHTML = "<span>" + x.at(0) + "</span>" + x.at(1); if (srch) nav.insertBefore(l, srch); else nav.appendChild(l); });
  var css = document.createElement("style");
  css.textContent = [
    "body.r9has .r7home{display:none}",
    ".r9chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.r9chip{border:1.5px solid var(--line);background:var(--card);color:var(--text);border-radius:999px;padding:7px 12px;font:inherit;font-size:.85rem;cursor:pointer;transition:all .15s}.r9chip.on{background:var(--brand);border-color:var(--brand);color:#fff}",
    ".r9num{margin-left:6px;padding:7px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--text);width:120px}.r9lab{display:block;padding:6px 0}",
    ".r9stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.r9stats div{background:var(--code);border-radius:10px;padding:8px;text-align:center}.r9stats b{display:block;font-size:1.3rem;color:var(--brand)}.r9stats span{font-size:.75rem;color:var(--muted)}",
    ".r9plan.on{border-color:var(--brand);box-shadow:0 0 0 2px color-mix(in srgb,var(--brand) 30%,transparent)}.r9badge{background:var(--brand);color:#fff;border-radius:999px;padding:1px 9px;font-size:.75rem;font-weight:700}",
    ".r9it{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}.r9it a{display:flex;gap:10px;align-items:center;flex:1;min-width:0;color:var(--text)}.r9it a>span:last-child{display:flex;flex-direction:column}.r9it.done b{text-decoration:line-through;opacity:.6}",
    ".r9ck{flex:0 0 28px;height:28px;border-radius:8px;border:2px solid var(--line);background:transparent;color:#fff;font-weight:800;cursor:pointer}.r9it.done .r9ck{background:var(--good);border-color:var(--good)}.r9ti{font-size:1.2rem;flex:0 0 auto}",
    ".r9mode{display:flex;gap:8px;align-items:center;margin:8px 0}",
    ".r9days{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}.r9day{min-width:34px;text-align:center;padding:6px 0;border-radius:8px;border:1px solid var(--line);color:var(--text);font-size:.8rem}.r9day.done{background:var(--good);color:#fff;border-color:var(--good)}.r9day.now{border:2px solid var(--brand2)}.r9day.sel{background:var(--brand);color:#fff}.r9day.empty{opacity:.45}",
    ".r9gh{font-weight:700;font-size:.85rem;color:var(--muted);margin:10px 0 2px}.r9lt{display:flex;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line);color:var(--text)}.r9lt.done span:last-child{opacity:.65}",
    ".r9st{padding:10px 0;border-bottom:1px solid var(--line)}.r9st label{display:flex;gap:10px;align-items:center;cursor:pointer}.r9st input{width:22px;height:22px;accent-color:var(--brand)}.r9sb{margin:4px 0 0 32px}.r9sx{margin-top:6px}.r9st.on .r9sb{opacity:.6}",
    ".r9code{max-height:300px;overflow:auto}.r9frm{display:flex;gap:8px;align-items:center;padding:6px 0;flex-wrap:wrap}.r9frm code{flex:1}",
    ".r9home{border-left:4px solid var(--brand2)}.r9next{display:flex;gap:10px;align-items:center;margin:8px 0;padding:10px;border-radius:12px;background:var(--code);color:var(--text)}.r9next>span:last-child{display:flex;flex-direction:column}",
    ".r9lcard{border-left:4px solid #2563EB}.r9lcard .btn{margin-top:6px}"
  ].join("\n");
  document.head.appendChild(css);
  if (current()) render(); else { patchHome(); patchTopic(); }
})();
