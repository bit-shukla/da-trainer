/* round7c.js - Data Analyst Trainer add-on: personal roadmap set-up, 10-skill tracker with target
   levels, per-lesson "Check your understanding" quiz (fixes unrelated quiz questions), new skills for
   the coverage audit, hub and home card. Load LAST (after round7b.js). Progress: "dat-r7c-v1". */
(function () {
  "use strict";
  var KEY = "dat-r7c-v1", APPKEY = "dat-progress-v1", main = document.getElementById("main");
  if (!main || !window.DAT7 || typeof TOPICS === "undefined") return;
  var D = window.DAT7, esc = D.esc, header = D.header, bar = D.bar, toast = D.toast;
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var R = load(KEY); R.checks = R.checks || {};
  function save() { localStorage.setItem(KEY, JSON.stringify(R)); }
  function app() { var s = load(APPKEY); s.learned = s.learned || {}; s.ex = s.ex || {}; return s; }
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function areaOf(id) { var a = String(id).split(".").shift(); return a === "pd" ? "py" : a; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a.at(i); a.splice(i, 1, a.at(j)); a.splice(j, 1, t); } return a; }
  var TBY = {}; TOPICS.forEach(function (t) { TBY[t.at(0)] = t; });
  var labs = function () { return D.labs || []; };
  var labDone = function (id) { return D.labDone ? D.labDone(id) : false; };
  function daxDone() { var r = load("dat-r4-v1"); return Object.keys(r.labs || {}).length; }
  function projDone(id) { var r = load("dat-r7a-v1"); return !!(r.proj && r.proj[id] && r.proj[id].done); }

  /* ---------- new skills for the coverage audit and skill audit ---------- */
  if (window.DAT_SKILLS && !window.DAT_SKILLS.r7) {
    ["fin|Finance and insurance analytics basics|fin.overview fin.insurance fin.pnl",
     "fin|Insurance KPIs: loss ratio, frequency, severity, retention|fin.lossratio fin.retention",
     "fin|Reconciliation and financial controls|fin.recon fin.reconsql fin.controls",
     "fin|Variance and management reporting|fin.variance",
     "fin|IFRS 17 and reserving concepts|fin.ifrs17 fin.reserving",
     "story|HR analytics|story.hr", "story|Churn analysis and prediction|story.churnmodel",
     "sql|RIGHT/FULL joins, MERGE, QUALIFY and incremental loads|sql.rightfull sql.merge sql.qualify sql.incremental",
     "sql|Query optimisation in practice|sql.optimise",
     "py|DuckDB and Polars|py.duckdb py.polars", "py|Testing, Excel output and scheduling|py.testing py.excelio py.schedule",
     "st|Bootstrapping, survival curves and outlier methods|st.bootstrap st.survival st.outliers",
     "xl|Pivot Charts, slicers and timelines|xl.pivotchart", "pbi|Power BI Desktop, KPI reporting and semantic models|pbi.desktop pbi.kpi pbi.semantic",
     "viz|Dashboard critique|viz.critique", "de|Cloud: Azure and AWS for analysts|de.azure de.aws",
     "de|Privacy law, masking and access control|de.privacy de.masking", "car|Career ladder, portfolio walkthrough and mock interviews|car.ladder car.portfoliowalk car.mockint"
    ].forEach(function (s) { var p = s.split("|"); window.DAT_SKILLS.push({ area: p.at(0), skill: p.at(1), ids: p.at(2).split(" ") }); });
    window.DAT_SKILLS.r7 = true;
  }

  /* ---------- exercise lists per topic ---------- */
  var EXALL = [];
  [["sql", typeof SQL_EX !== "undefined" ? SQL_EX : []], ["py", typeof PY_EX !== "undefined" ? PY_EX : []], ["xl", typeof XL_EX !== "undefined" ? XL_EX : []]].forEach(function (k) {
    k.at(1).forEach(function (r) { EXALL.push({ key: k.at(0) + ":" + r.at(0), topic: r.at(1) }); });
  });

  /* ============================================================ 10-SKILL TRACKER */
  var SK10 = [
    ["Advanced Excel", "Advanced", function (t) { return areaOf(t) === "xl"; }, "Excel", 0],
    ["SQL", "Advanced", function (t) { return areaOf(t) === "sql"; }, "SQL", 0],
    ["Power BI", "Advanced", function (t) { return areaOf(t) === "pbi"; }, "Power BI", 14],
    ["Python", "Intermediate", function (t) { return t.indexOf("py.") === 0; }, "Python", 0],
    ["Pandas and NumPy", "Intermediate", function (t) { return t.indexOf("pd.") === 0 || t === "py.numpy"; }, "", 0],
    ["Statistics", "Intermediate", function (t) { return areaOf(t) === "st"; }, "", 0],
    ["Data Modelling", "Intermediate", function (t) { return ["de.star", "pbi.model", "pbi.date", "sql.keys", "sql.normal", "de.scd", "xl.powerpivot", "pbi.semantic"].indexOf(t) >= 0; }, "", 0],
    ["Business Analysis", "Intermediate", function (t) { var a = areaOf(t); return a === "story" || a === "fin"; }, "", 0],
    ["Git and GitHub", "Basic", function (t) { return ["car.github", "de.git", "car.readme", "car.portfolio"].indexOf(t) >= 0; }, "Git & portfolio", 0],
    ["ETL and Data Warehousing", "Basic", function (t) { return areaOf(t) === "de" || t === "xl.pq" || t === "pbi.pq"; }, "", 0]
  ];
  var LABMAP = { "Data Modelling": ["pbi-model", "xl-powerpivot"], "Pandas and NumPy": ["py-eda", "py-automate"], "Statistics": [], "Business Analysis": ["pbi-recon", "pbi-hr", "career-mock"], "ETL and Data Warehousing": ["xl-pq", "py-automate", "cloud-azure", "cloud-aws"] };
  var NEED = { Basic: 0.4, Intermediate: 0.7, Advanced: 0.9 };
  function level(s) { return s >= 0.9 ? "Advanced" : s >= 0.7 ? "Intermediate" : s >= 0.4 ? "Basic" : s > 0 ? "Beginner" : "Not started"; }
  function skillScore(sk) {
    var S = app(), tops = TOPICS.map(function (t) { return t.at(0); }).filter(sk.at(2));
    var L = tops.length ? tops.filter(function (t) { return S.learned[t]; }).length / tops.length : null;
    var exs = EXALL.filter(function (e) { return tops.indexOf(e.topic) >= 0; }), X = exs.length ? exs.filter(function (e) { return S.ex[e.key]; }).length / exs.length : null;
    var ls = labs().filter(function (l) { return (sk.at(3) && l.track === sk.at(3)) || (LABMAP[sk.at(0)] || []).indexOf(l.id) >= 0; });
    var Lb = ls.length ? ls.filter(function (l) { return labDone(l.id); }).length / ls.length : null;
    var parts = [[L, 0.4], [X, 0.3], [Lb, 0.3]];
    if (sk.at(4)) parts.push([Math.min(1, daxDone() / sk.at(4)), 0.2]);
    parts = parts.filter(function (p) { return p.at(0) !== null; });
    var w = parts.reduce(function (s, p) { return s + p.at(1); }, 0), score = w ? parts.reduce(function (s, p) { return s + p.at(0) * p.at(1); }, 0) / w : 0;
    return { name: sk.at(0), target: sk.at(1), score: score, lv: level(score), met: score >= NEED[sk.at(1)], lessons: tops.length, ex: exs.length, labs: ls.length, area: tops.length ? areaOf(tops.at(0)) : "" };
  }
  function tracker() { return SK10.map(skillScore); }

  /* ============================================================ ROADMAP */
  var PHASES = [
    { n: "Excel advanced", w: 2, areas: ["found", "xl"], labs: ["setup-files", "setup-tools", "xl-pq", "xl-pivot", "xl-powerpivot", "xl-dash", "xl-vba"] },
    { n: "SQL", w: 4, areas: ["sql"], labs: ["sql-local", "sql-optimise"] },
    { n: "Power BI", w: 3.5, areas: ["viz", "pbi"], labs: ["pbi-load", "pbi-model", "pbi-dax", "pbi-time", "pbi-sales", "pbi-perf", "pbi-service"], extra: [["DAX labs (14, in the app)", "#/r4/labs"]] },
    { n: "Python for data analysis", w: 4.5, areas: ["py"], labs: ["py-setup", "py-eda", "py-automate"] },
    { n: "Statistics", w: 2.5, areas: ["st"], labs: [] },
    { n: "Real-world projects and job prep", w: 3.5, areas: ["fin", "story", "de", "tab", "ai", "car"], labs: ["xl-recon", "py-recon", "pbi-recon", "pbi-hr", "py-churn", "tab-dash", "git-portfolio", "career-linkedin", "career-mock"],
      projects: [["recon", "Financial data reconciliation"], ["hr", "HR analytics"], ["churn", "Customer churn"], ["salesdash", "Sales dashboard"]] }
  ];
  var GOALS = [["switch", "Switch to a Data Analyst role"], ["internal", "Move internally into an analytics role"], ["advanced", "Become an advanced Data Analyst"], ["intl", "Prepare for international opportunities"]];
  var DUR = [[8, "2 months"], [16, "3-4 months"], [26, "6 months"], [52, "1 year"]];
  var PYL = [["beginner", "Beginner", 1.3], ["basic", "Basic knowledge", 1.1], ["intermediate", "Intermediate", 0.8], ["advanced", "Advanced", 0.5]];
  function optLabs(goal) { return goal === "intl" ? ["cloud-azure", "cloud-aws", "pbi-cert", "sql-postgres"] : goal === "advanced" ? ["cloud-azure", "pbi-cert", "sql-postgres"] : goal === "internal" ? ["pbi-cert"] : []; }
  function buildPlan(cfg) {
    var pyf = (PYL.filter(function (p) { return p.at(0) === cfg.py; }).at(0) || PYL.at(1)).at(2);
    var ws = PHASES.map(function (p, i) { return i === 3 ? p.w * pyf : p.w; }), tot = ws.reduce(function (a, b) { return a + b; }, 0);
    var weeks = [], wk = 0, opt = optLabs(cfg.goal), lists = [];
    PHASES.forEach(function (p, i) {
      var items = [];
      TOPICS.forEach(function (t) { if (p.areas.indexOf(areaOf(t.at(0))) >= 0) items.push({ k: "lesson", id: t.at(0), t: t.at(1), h: "#/topic/" + t.at(0) }); });
      var ls = p.labs.slice(); if (i === PHASES.length - 1) ls = ls.concat(opt);
      ls.forEach(function (id) { var l = labs().filter(function (x) { return x.id === id; }).at(0); if (l) items.push({ k: "lab", id: id, t: l.t, h: "#/r7l/lab/" + id }); });
      (p.projects || []).forEach(function (pr) { items.push({ k: "project", id: pr.at(0), t: pr.at(1), h: "#/r7p/project/" + pr.at(0) }); });
      (p.extra || []).forEach(function (x) { items.push({ k: "extra", id: x.at(1), t: x.at(0), h: x.at(1) }); });
      lists.push(items);
    });
    /* weeks per phase: half from the recommended durations, half from the amount of content (largest remainder) */
    var totItems = lists.reduce(function (a, l) { return a + l.length; }, 0) || 1;
    var share = PHASES.map(function (p, i) { return 0.5 * ws.at(i) / tot + 0.5 * lists.at(i).length / totItems; });
    var raw = share.map(function (x) { return x * cfg.weeks; }), n = raw.map(function (x) { return Math.max(1, Math.floor(x)); });
    var left = cfg.weeks - n.reduce(function (a, b) { return a + b; }, 0);
    var order = raw.map(function (x, i) { return [x - Math.floor(x), i]; }).sort(function (a, b) { return b.at(0) - a.at(0); });
    for (var q = 0; left > 0; q++) { n.splice(order.at(q % order.length).at(1), 1, n.at(order.at(q % order.length).at(1)) + 1); left--; }
    while (left < 0) { var mx = n.indexOf(Math.max.apply(null, n)); n.splice(mx, 1, n.at(mx) - 1); left++; }
    PHASES.forEach(function (p, i) {
      var items = lists.at(i), cnt = n.at(i), per = Math.ceil(items.length / cnt);
      for (var k = 0; k < cnt; k++) weeks.push({ phase: p.n, n: ++wk, items: items.slice(k * per, (k + 1) * per) });
    });
    return weeks;
  }
  function itemDone(it) { if (it.k === "lesson") return !!app().learned[it.id]; if (it.k === "lab") return labDone(it.id); if (it.k === "project") return projDone(it.id); return false; }
  function weekNow() { if (!R.cfg) return 0; var d = Math.floor((Date.now() - new Date(R.cfg.start + "T00:00:00").getTime()) / (7 * 864e5)); return Math.max(1, Math.min(R.cfg.weeks, d + 1)); }

  /* ============================================================ LESSON CHECK (quiz fix) */
  function shortTxt(s) { s = String(s || ""); return s.length > 150 ? s.slice(0, 147) + "…" : s; }
  function keywords(title) { return String(title).split(/[^A-Za-z0-9_.]+/).filter(function (w) { return w.length >= 3 && w === w.toUpperCase() && /[A-Z]/.test(w); }); }
  function makeCheck(id) {
    var t = TBY[id]; if (!t) return [];
    var area = areaOf(id), peers = TOPICS.filter(function (x) { return areaOf(x.at(0)) === area && x.at(0) !== id; }), qs = [];
    function mc(q, right, field) {
      var others = shuffle(peers.map(function (x) { return shortTxt(x.at(field)); }).filter(function (v) { return v && v !== shortTxt(right); })).slice(0, 3);
      if (others.length < 2) return;
      var opts = shuffle([shortTxt(right)].concat(others));
      qs.push({ q: q, opts: opts, ans: opts.indexOf(shortTxt(right)), why: "" });
    }
    mc("Which description matches \u201c" + t.at(1) + "\u201d?", t.at(2), 2);
    mc("Why do analysts use \u201c" + t.at(1) + "\u201d?", t.at(3), 3);
    if (t.at(7)) mc("Which is a common mistake with \u201c" + t.at(1) + "\u201d?", t.at(7), 7);
    var kw = keywords(t.at(1));
    (typeof QUIZ !== "undefined" ? QUIZ : []).forEach(function (q) {
      var tagged = q.at(5) === id, hit = !tagged && q.at(5) === undefined && q.at(0) === area && kw.some(function (w) { return q.at(1).toUpperCase().indexOf(w) >= 0 || q.at(2).join(" ").toUpperCase().indexOf(w) >= 0; });
      if (tagged || hit) qs.push({ q: q.at(1), opts: q.at(2), ans: q.at(3), why: q.at(4) || "" });
    });
    return qs.slice(0, 6);
  }
  var CK = null;

  /* ============================================================ VIEWS */
  var V = {};
  V.hub = function () {
    var tr = tracker(), met = tr.filter(function (s) { return s.met; }).length, wn = weekNow();
    var h = header("My learning plan", "#/home");
    h += '<div class="card hero">' + (R.cfg ? "<div class=\"muted\">Week " + wn + " of " + R.cfg.weeks + "</div><h2>" + esc(buildPlan(R.cfg).at(wn - 1).phase) + "</h2>" : "<h2>Set up your personal roadmap</h2><div class=\"muted\">Choose your goal, time and Python level.</div>") + '<a class="btn" href="#/r7/' + (R.cfg ? "roadmap" : "setup") + '">' + (R.cfg ? "Open this week" : "Set up now") + "</a></div>";
    h += '<div class="grid2">';
    [["#/r7/tracker", "🎯", "Skill tracker", met + " / 10 skills at target"], ["#/r7l", "💻", "Laptop labs", labs().filter(function (l) { return labDone(l.id); }).length + " / " + labs().length + " done"],
     ["#/r7p/projects", "🏗️", "Portfolio projects", "Reconciliation, HR, churn, sales"], ["#/r7p/data", "📁", "Datasets", "10 CSV files for the laptop"],
     ["#/r7/roadmap", "🗺️", "My roadmap", R.cfg ? R.cfg.weeks + "-week plan" : "Not set up"], ["#/r7/setup", "⚙️", "Change plan", "Goal, time, Python level"]]
      .forEach(function (x) { h += '<a class="card r7tile" href="' + x.at(0) + '"><span class="big">' + x.at(1) + "</span><b>" + esc(x.at(2)) + '</b><span class="muted">' + esc(x.at(3)) + "</span></a>"; });
    return h + "</div>";
  };
  function radios(name, list, val) { return list.map(function (o) { return '<label class="r7opt"><input type="radio" name="' + name + '" value="' + o.at(0) + '"' + (String(o.at(0)) === String(val) ? " checked" : "") + "> " + esc(o.at(1)) + "</label>"; }).join(""); }
  V.setup = function () {
    var c = R.cfg || { goal: "switch", weeks: 16, py: "basic", start: new Date().toISOString().slice(0, 10) };
    var h = header("Set up your roadmap", "#/r7");
    h += '<div class="card"><h3>1. What is your goal?</h3>' + radios("goal", GOALS, c.goal) + "</div>";
    h += '<div class="card"><h3>2. How much time can you dedicate?</h3>' + radios("weeks", DUR, c.weeks) + "</div>";
    h += '<div class="card"><h3>3. Your current Python level?</h3>' + radios("py", PYL, c.py) + "</div>";
    h += '<div class="card"><h3>4. Start date</h3><input type="date" id="st" class="search" value="' + esc(c.start) + '"></div>';
    h += '<div class="card muted">Order: Excel advanced → SQL → Power BI → Python → Statistics → Real-world projects. Each week mixes lessons (phone) and laptop labs. Your Python level changes the length of the Python phase; your goal adds optional labs (cloud, PL-300, PostgreSQL).</div>';
    return h + '<button class="btn wide ok" id="mk">Create my learning roadmap</button>';
  };
  V.setup.after = function () {
    $("#mk").onclick = function () {
      function val(n) { var x = document.querySelector('input[name="' + n + '"]:checked'); return x ? x.value : ""; }
      R.cfg = { goal: val("goal"), weeks: +val("weeks"), py: val("py"), start: $("#st").value || new Date().toISOString().slice(0, 10) }; save();
      D.confetti(); toast("Roadmap created"); location.hash = "#/r7/roadmap";
    };
  };
  var KICON = { lesson: "📘", lab: "💻", project: "🏗️", extra: "🧪" };
  V.roadmap = function (w) {
    if (!R.cfg) return V.setup();
    var plan = buildPlan(R.cfg), now = weekNow(), sel = +w || now, wk = plan.at(sel - 1) || plan.at(0);
    var doneAll = plan.reduce(function (s, x) { return s + x.items.filter(itemDone).length; }, 0), totAll = plan.reduce(function (s, x) { return s + x.items.length; }, 0);
    var h = header("My roadmap", "#/r7");
    h += '<div class="card hero"><div class="muted">' + esc((GOALS.filter(function (g) { return g.at(0) === R.cfg.goal; }).at(0) || ["", ""]).at(1)) + " · " + R.cfg.weeks + " weeks · started " + esc(R.cfg.start) + '</div><h2>Week ' + sel + ": " + esc(wk.phase) + "</h2>" + bar(totAll ? doneAll / totAll : 0) + '<div class="muted">' + doneAll + " of " + totAll + " items done overall" + (sel === now ? " · this is your current week" : "") + "</div></div>";
    h += '<div class="r7weeks">' + plan.map(function (x) { var d = x.items.length && x.items.every(itemDone); return '<a class="r7wk' + (x.n === sel ? " sel" : "") + (x.n === now ? " now" : "") + (d ? " done" : "") + '" href="#/r7/roadmap/' + x.n + '">' + x.n + "</a>"; }).join("") + "</div>";
    h += '<div class="card"><h3>This week</h3>';
    wk.items.forEach(function (it) { var d = itemDone(it); h += '<a class="r7lab" href="' + it.h + '"><span class="num' + (d ? " done" : "") + '">' + (d ? "✓" : KICON[it.k]) + "</span><span>" + esc(it.t) + ' <span class="muted">· ' + (it.k === "lab" ? "laptop" : it.k === "lesson" ? "phone" : it.k) + "</span></span></a>"; });
    h += '</div><div class="card muted">Lessons count as done when marked learned (or when you solve one of their exercises). Each lesson has a "Check your understanding" quiz at the bottom.</div>';
    return h + '<a class="btn wide ghost" href="#/r7/setup">⚙️ Change goal, time or Python level</a>';
  };
  V.tracker = function () {
    var tr = tracker(), met = tr.filter(function (s) { return s.met; }).length, avg = tr.reduce(function (s, x) { return s + Math.min(1, x.score / NEED[x.target]); }, 0) / tr.length;
    var h = header("Skill tracker", "#/r7") + '<div class="card hero center"><h2>' + Math.round(avg * 100) + '%</h2><div class="muted">' + met + " of 10 skills completed (reached target level)</div>" + bar(avg) + "</div>";
    tr.forEach(function (s) {
      h += '<div class="card"><div class="pline"><b>' + esc(s.name) + '</b><span class="r7lv' + (s.met ? " ok" : "") + '">' + (s.met ? "✓ " : "") + esc(s.lv) + " → " + esc(s.target) + "</span></div>" + bar(Math.min(1, s.score / NEED[s.target])) +
        '<div class="muted">' + s.lessons + " lessons · " + s.ex + " exercises · " + s.labs + " laptop labs" + (s.name === "Power BI" ? " · 14 DAX labs" : "") + " · score " + Math.round(s.score * 100) + "%</div></div>";
    });
    return h + '<div class="card muted">Score = lessons learned 40% + exercises solved 30% + laptop labs done 30% (Power BI also counts DAX labs). Levels: Basic 40%, Intermediate 70%, Advanced 90%.</div>';
  };
  V.check = function (id) {
    var t = TBY[id]; if (!t) return header("Not found", "#/learn");
    if (!CK || CK.id !== id || CK.fresh) CK = { id: id, qs: makeCheck(id), i: 0, ok: 0, ans: false };
    var h = header("Check: " + t.at(1), "#/topic/" + id);
    if (!CK.qs.length) return h + '<div class="card muted">No questions for this lesson yet.</div>';
    if (CK.i >= CK.qs.length) {
      var pct = Math.round(100 * CK.ok / CK.qs.length); R.checks[id] = Math.max(R.checks[id] || 0, pct); save(); if (pct >= 80) D.confetti();
      return h + '<div class="card hero center"><h2>' + CK.ok + " / " + CK.qs.length + "</h2><p>" + (pct >= 80 ? "Great - you understand this lesson. Mark it as learned." : "Re-read the lesson, then try again.") + '</p><a class="btn" href="#/topic/' + id + '">Back to the lesson</a> <button class="btn ghost" id="again">Try again</button></div>';
    }
    var q = CK.qs.at(CK.i);
    h += '<div class="muted">Question ' + (CK.i + 1) + " of " + CK.qs.length + " · only about this lesson</div>" + bar(CK.i / CK.qs.length);
    return h + '<div class="card"><h2 class="q">' + esc(q.q) + "</h2>" + q.opts.map(function (o, k) { return '<button class="opt" data-k="' + k + '">' + esc(o) + "</button>"; }).join("") + '<div id="expl"></div></div>';
  };
  V.check.after = function (id) {
    var ag = $("#again"); if (ag) { ag.onclick = function () { CK.fresh = true; render(); CK.fresh = false; }; return; }
    if (!CK || !CK.qs.length || CK.i >= CK.qs.length) return;
    var q = CK.qs.at(CK.i);
    all(".opt").forEach(function (b) { b.onclick = function () {
      if (CK.ans) return; CK.ans = true; var k = +b.getAttribute("data-k"), ok = k === q.ans; if (ok) CK.ok++;
      all(".opt").at(q.ans).classList.add("right"); if (!ok) b.classList.add("wrong");
      $("#expl").innerHTML = '<div class="' + (ok ? "good" : "err") + '">' + (ok ? "Correct! " : "Answer: " + esc(q.opts.at(q.ans)) + " ") + esc(q.why) + '</div><button class="btn wide" id="nx">Next</button>';
      $("#nx").onclick = function () { CK.i++; CK.ans = false; render(); };
    }; });
  };

  /* ---------- patch lesson pages: per-lesson check instead of a random area quiz ---------- */
  function patchTopic() {
    var h = location.hash || ""; if (h.indexOf("#/topic/") !== 0) return;
    var id = h.replace("#/topic/", "").split("?").shift(), a = main.querySelector('a[href^="#/quiz/"]');
    if (!a || a.getAttribute("data-r7")) return;
    var area = a.getAttribute("href");
    a.setAttribute("data-r7", "1"); a.setAttribute("href", "#/r7/check/" + id); a.className = "btn small"; a.textContent = "✅ Check your understanding (this lesson)" + (R.checks[id] != null ? " · best " + R.checks[id] + "%" : "");
    var mixed = document.createElement("a"); mixed.className = "btn small ghost"; mixed.setAttribute("href", area); mixed.setAttribute("data-r7", "1"); mixed.textContent = "Mixed area quiz";
    a.parentNode.appendChild(mixed);
    var labsFor = labs().filter(function (l) { return (l.lessons || []).indexOf(id) >= 0; });
    if (labsFor.length && !main.querySelector(".r7lablink")) {
      var box = document.createElement("div"); box.className = "card r7lablink";
      box.innerHTML = "<b>💻 Hands-on on your laptop</b>" + labsFor.map(function (l) { return '<a class="r7lab" href="#/r7l/lab/' + l.id + '"><span class="num' + (labDone(l.id) ? " done" : "") + '">' + (labDone(l.id) ? "✓" : l.icon) + "</span><span>" + esc(l.t) + "</span></a>"; }).join("");
      a.closest(".card").parentNode.insertBefore(box, a.closest(".card").nextSibling);
    }
  }
  function homeCard() {
    var h = location.hash || "#/home";
    if (h !== "#/home" && h !== "#/" && h !== "#") return;
    if (main.querySelector(".r7home") || !main.querySelector(".hero")) return;
    var tr = tracker(), met = tr.filter(function (s) { return s.met; }).length, wn = weekNow();
    var box = document.createElement("div"); box.className = "card r7home";
    box.innerHTML = '<div class="row spread nomar"><b>🗺️ My learning plan</b><a href="#/r7">Open ›</a></div>' +
      (R.cfg ? '<a class="r7lab" href="#/r7/roadmap"><span class="num">' + wn + "</span><span><b>Week " + wn + ": " + esc(buildPlan(R.cfg).at(wn - 1).phase) + '</b><span class="muted"> · tap for this week\'s tasks</span></span></a>' : '<a class="btn small" href="#/r7/setup">Set up my roadmap</a>') +
      '<div class="grid3"><a class="tile" href="#/r7/tracker">🎯<span>' + met + '/10 skills</span></a><a class="tile" href="#/r7l">💻<span>Laptop labs</span></a><a class="tile" href="#/r7p/projects">🏗️<span>Projects</span></a></div>';
    var hero = main.querySelector(".hero"); hero.parentNode.insertBefore(box, hero.nextSibling);
  }

  /* ---------- router ---------- */
  function current() { var h = location.hash || ""; if (h !== "#/r7" && h.indexOf("#/r7/") !== 0) return null; var p = h.split("?").shift().replace(/^#\/r7\/?/, "").split("/"); return { name: p.shift() || "hub", a: p.shift() }; }
  function render(keep) {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.hub, y = window.scrollY;
    main.innerHTML = v.call(null, c.a); if (v.after) v.after.call(null, c.a);
    all("nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === "home"); });
    window.scrollTo(0, keep ? y : 0);
  }
  var css = document.createElement("style");
  css.textContent = ".r7tile{display:flex;flex-direction:column;gap:2px;margin:0}.r7tile .big{font-size:1.6rem}.r7opt{display:block;padding:9px 0;border-bottom:1px solid var(--line)}.r7opt input{margin-right:8px;accent-color:var(--brand)}" +
    ".r7weeks{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}.r7wk{min-width:34px;text-align:center;padding:6px 0;border-radius:8px;border:1px solid var(--line);color:var(--text);font-size:.8rem}.r7wk.done{background:var(--good);color:#fff;border-color:var(--good)}.r7wk.now{border-color:var(--brand2);border-width:2px}.r7wk.sel{background:var(--brand);color:#fff}" +
    ".r7lv{font-size:.78rem;font-weight:700;padding:2px 8px;border-radius:9px;background:var(--line)}.r7lv.ok{background:var(--good);color:#fff}";
  document.head.appendChild(css);
  window.addEventListener("hashchange", function () { render(); });
  new MutationObserver(function () { if (!current()) { homeCard(); patchTopic(); } }).observe(main, { childList: true });
  if (current()) render(); else { homeCard(); patchTopic(); }
})();
