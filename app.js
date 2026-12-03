/* app.js - Data Analyst Trainer (phone web app) */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var main = $("#main");
  var SQLJS = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";
  var PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.2/full/";

  /* ---------------- helpers ---------------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(s) { return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>"); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function parseQ(h) { var q = {}, i = h.indexOf("?"); if (i < 0) return q; h.slice(i + 1).split("&").forEach(function (p) { var kv = p.split("="); q[kv[0]] = decodeURIComponent(kv[1] || ""); }); return q; }
  function toast(msg) { var t = $("#toast"); t.textContent = msg; t.className = "show"; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ""; }, 2200); }

  /* ---------------- data model ---------------- */
  var AREA = {}; AREAS.forEach(function (a) { AREA[a[0]] = { id: a[0], name: a[1], icon: a[2] }; });
  var T = TOPICS.map(function (r) { return { id: r[0], area: r[0].split(".")[0], title: r[1], what: r[2], why: r[3], when: r[4], lang: r[5], code: r[6], mist: r[7], tip: r[8] }; });
  T.forEach(function (t) { if (!AREA[t.area]) t.area = { xl: "xl", pd: "py", py: "py" }[t.area] || t.area; });
  T.forEach(function (t) { if (t.id.indexOf("pd.") === 0) t.area = "py"; });
  var TBY = {}; T.forEach(function (t) { TBY[t.id] = t; });
  var EX = { sql: SQL_EX.map(function (r) { return { kind: "sql", id: r[0], topic: r[1], q: r[2], sol: r[3], ordered: !!r[4] }; }),
    py: PY_EX.map(function (r) { return { kind: "py", id: r[0], topic: r[1], q: r[2], sol: r[3] }; }),
    xl: XL_EX.map(function (r) { return { kind: "xl", id: r[0], topic: r[1], q: r[2], sol: r[3] }; }) };
  var EXBY = {}; ["sql", "py", "xl"].forEach(function (k) { EX[k].forEach(function (e) { EXBY[k + ":" + e.id] = e; }); });
  function areaOf(topicId) { return TBY[topicId] ? TBY[topicId].area : topicId.split(".")[0]; }

  /* 90-day plan built from the lesson list */
  var PLAN = (function () {
    var learn = T.slice(), days = [], k = 0;
    var learningDays = []; for (var d = 1; d <= 77; d++) if (d % 7) learningDays.push(d);
    var per = learn.length / learningDays.length;
    for (d = 1; d <= 90; d++) {
      if (d % 7 === 0) { days.push({ n: d, kind: "review", title: "Review week " + d / 7, topics: [] }); continue; }
      if (d >= 78 && d <= 84) { days.push({ n: d, kind: "project", title: "Capstone project (day " + (d - 77) + " of 6)", topics: [] }); continue; }
      if (d >= 85) { days.push({ n: d, kind: "job", title: ["CV and LinkedIn", "STAR stories", "SQL interview drills", "Mock interview", "Apply to 5 roles", "Final review"][d - 85], topics: [] }); continue; }
      var idx = learningDays.indexOf(d), end = Math.round((idx + 1) * per), list = learn.slice(k, end); k = end;
      days.push({ n: d, kind: "learn", title: list.length ? AREA[list[0].area].name + ": " + list.map(function (t) { return t.title; }).join(", ") : "Practice day", topics: list.map(function (t) { return t.id; }) });
    }
    days.forEach(function (dd) {
      if (dd.kind === "review") { var prev = days.slice(Math.max(0, dd.n - 7), dd.n - 1); dd.topics = [].concat.apply([], prev.map(function (p) { return p.topics; })); }
    });
    return days;
  })();

  /* ---------------- progress (saved on this phone) ---------------- */
  var KEY = "dat-progress-v1";
  var S = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  ["learned", "ex", "days", "cards", "quiz"].forEach(function (k) { S[k] = S[k] || {}; });
  S.start = S.start || today(); S.streak = S.streak || { last: "", n: 0 };
  function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
  function activity() {
    var t = today(); if (S.streak.last === t) return;
    var y = new Date(); y.setDate(y.getDate() - 1);
    var ys = y.getFullYear() + "-" + ("0" + (y.getMonth() + 1)).slice(-2) + "-" + ("0" + y.getDate()).slice(-2);
    S.streak.n = S.streak.last === ys ? S.streak.n + 1 : 1; S.streak.last = t; save();
  }
  function dayNumber() { var a = new Date(S.start + "T00:00:00"), b = new Date(today() + "T00:00:00"); return Math.min(90, Math.max(1, Math.floor((b - a) / 864e5) + 1)); }
  function areaProgress(a) { var ts = T.filter(function (t) { return t.area === a; }); var done = ts.filter(function (t) { return S.learned[t.id]; }).length; return ts.length ? done / ts.length : 0; }

  /* ---------------- engines (loaded on first use) ---------------- */
  var dbPromise = null, pyPromise = null, DATA = null;
  function loadScript(src) { return new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { bad(new Error("Could not download " + src + " - check your internet connection.")); }; document.head.appendChild(s); }); }
  function getData() { if (!DATA) DATA = Engine.makeData(); return DATA; }
  function getDB() {
    if (!dbPromise) dbPromise = loadScript(SQLJS + "sql-wasm.js").then(function () {
      return initSqlJs({ locateFile: function (f) { return SQLJS + f; } });
    }).then(function (SQL) { var db = new SQL.Database(); Engine.fillDB(db, getData()); return db; });
    dbPromise.catch(function () { dbPromise = null; });
    return dbPromise;
  }
  function runSQL(db, q) { var res = db.exec(q); return res.length ? res[res.length - 1] : { columns: [], values: [] }; }
  var PY_SETUP = [
    "import io, contextlib, json, traceback, sqlite3",
    "import numpy as np, pandas as pd",
    "pd.set_option('display.width', 60); pd.set_option('display.max_columns', 8); pd.set_option('display.max_rows', 30)",
    "_con = sqlite3.connect('/home/pyodide/brightmart.db')",
    "_BASE = {'sales': pd.read_sql('select * from sales', _con, parse_dates=['order_date']),",
    "         'orders': pd.read_sql('select * from orders', _con, parse_dates=['order_date']),",
    "         'customers': pd.read_sql('select * from customers', _con),",
    "         'products': pd.read_sql('select * from products', _con),",
    "         'ab_test': pd.read_sql('select * from ab_test', _con)}",
    "_BASE['done'] = _BASE['sales'][_BASE['sales']['status'] == 'Completed']",
    "def _run(code):",
    "    ns = {'pd': pd, 'np': np, 'con': _con}",
    "    for k, v in _BASE.items(): ns[k] = v.copy()",
    "    buf = io.StringIO(); err = None",
    "    try:",
    "        with contextlib.redirect_stdout(buf):",
    "            exec(code, ns)",
    "    except Exception as e:",
    "        err = type(e).__name__ + ': ' + str(e)",
    "    return buf.getvalue(), err, ns",
    "def _norm(x):",
    "    if isinstance(x, (pd.DataFrame, pd.Series)):",
    "        try: y = x.round(2)",
    "        except Exception: y = x",
    "        return y.to_string()",
    "    if isinstance(x, float): return repr(round(x, 2))",
    "    if isinstance(x, (np.integer, np.floating)): return repr(round(float(x), 2)) if isinstance(x, np.floating) else repr(int(x))",
    "    return repr(x)",
    "def _exec(code):",
    "    out, err, ns = _run(code)",
    "    if err is None and 'result' in ns: out += ('\\n' if out else '') + 'result =\\n' + str(ns['result'])",
    "    return json.dumps({'out': out[-6000:], 'err': err})",
    "def _check(code, sol):",
    "    out, err, ns = _run(code)",
    "    if err: return json.dumps({'ok': False, 'msg': err, 'out': out})",
    "    if 'result' not in ns: return json.dumps({'ok': False, 'msg': 'Store your answer in a variable called result.', 'out': out})",
    "    _o, _e, sn = _run(sol)",
    "    ok = _norm(ns['result']) == _norm(sn['result'])",
    "    return json.dumps({'ok': ok, 'msg': 'Correct!' if ok else 'Not the same as the expected answer yet.', 'out': 'result =\\n' + str(ns['result'])})"
  ].join("\n");
  function getPy(status) {
    if (!pyPromise) pyPromise = Promise.all([getDB(), loadScript(PYODIDE + "pyodide.js")]).then(function (r) {
      status && status("Starting Python (first time downloads ~25 MB)…");
      return loadPyodide({ indexURL: PYODIDE }).then(function (py) {
        status && status("Loading pandas…");
        return py.loadPackage(["pandas", "sqlite3"]).then(function () {
          py.FS.writeFile("/home/pyodide/brightmart.db", r[0].export());
          py.runPython(PY_SETUP); return py;
        });
      });
    });
    pyPromise.catch(function () { pyPromise = null; });
    return pyPromise;
  }

  /* ---------------- rendering helpers ---------------- */
  function tableHTML(cols, rows, max) {
    max = max || 50;
    if (!cols.length) return '<div class="muted">Statement ran. No rows returned.</div>';
    var h = '<div class="tblwrap"><table><tr>' + cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
    rows.slice(0, max).forEach(function (r) { h += "<tr>" + r.map(function (v) { return "<td>" + (v === null ? '<span class="muted">NULL</span>' : esc(typeof v === "number" ? Math.round(v * 100) / 100 : v)) + "</td>"; }).join("") + "</tr>"; });
    h += "</table></div>";
    if (rows.length > max) h += '<div class="muted">… ' + (rows.length - max) + " more rows</div>";
    return h + '<div class="muted">' + rows.length + " row(s)</div>";
  }
  function sheetHTML() {
    var h = '<div class="tblwrap"><table class="sheet"><tr><th></th>' + "ABCDEF".split("").map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr>";
    h += "<tr><th>1</th>" + Engine.SHEET_HEAD.map(function (c) { return "<td><b>" + c + "</b></td>"; }).join("") + "</tr>";
    Engine.SHEET.forEach(function (r, i) { h += "<tr><th>" + (i + 2) + "</th>" + r.map(function (v) { return "<td>" + esc(v) + "</td>"; }).join("") + "</tr>"; });
    return h + "</table></div><div class=\"muted\">Column F = D × E (Units × Price)</div>";
  }
  function editor(id, value, rows) { return '<textarea id="' + id + '" class="code" rows="' + (rows || 6) + '" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(value || "") + "</textarea>"; }
  function bar(p) { return '<div class="bar"><span style="width:' + Math.round(p * 100) + '%"></span></div>'; }
  function header(title, back) { return '<div class="top">' + (back ? '<a class="back" href="' + back + '">‹</a>' : "") + "<h1>" + esc(title) + "</h1></div>"; }
  function filterSelect(kind, q) {
    var areas = {}; EX[kind].forEach(function (e) { areas[areaOf(e.topic)] = 1; });
    var h = '<select id="flt"><option value="all">All topics</option>';
    Object.keys(areas).forEach(function (a) {
      h += '<optgroup label="' + esc(AREA[a].name) + '"><option value="area:' + a + '"' + (q.area === a && !q.topic ? " selected" : "") + ">All " + esc(AREA[a].name) + "</option>";
      var tops = {}; EX[kind].forEach(function (e) { if (areaOf(e.topic) === a) tops[e.topic] = 1; });
      Object.keys(tops).forEach(function (t) { h += '<option value="topic:' + t + '"' + (q.topic === t ? " selected" : "") + ">" + esc(TBY[t] ? TBY[t].title : t) + "</option>"; });
      h += "</optgroup>";
    });
    return h + "</select>";
  }

  /* ---------------- screens ---------------- */
  var views = {};

  views.home = function () {
    var dn = dayNumber(), day = PLAN[dn - 1];
    var learned = Object.keys(S.learned).length, exDone = Object.keys(S.ex).length, exTotal = EX.sql.length + EX.py.length + EX.xl.length;
    var h = header("Data Analyst Trainer");
    h += '<div class="card hero"><div class="muted">Day ' + dn + " of 90 · 🔥 " + (S.streak.n || 0) + "-day streak</div><h2>" + esc(day.title) + "</h2>";
    h += '<div class="row"><a class="btn" href="#/day/' + dn + '">Open today\'s plan</a><a class="btn ghost" href="#/plan">All 90 days</a></div></div>';
    h += '<div class="grid2"><div class="card stat"><b>' + learned + "/" + T.length + '</b><span>lessons learned</span></div><div class="card stat"><b>' + exDone + "/" + exTotal + "</b><span>exercises solved</span></div></div>";
    h += '<div class="grid3"><a class="tile" href="#/practice/sql">🗄️<span>SQL</span></a><a class="tile" href="#/practice/py">🐍<span>Python</span></a><a class="tile" href="#/practice/xl">📊<span>Excel</span></a>';
    h += '<a class="tile" href="#/quizpick">❓<span>Quiz</span></a><a class="tile" href="#/cardpick">🃏<span>Flashcards</span></a><a class="tile" href="#/interview">🎤<span>Interview</span></a></div>';
    h += '<div class="card"><h3>Progress by area</h3>';
    AREAS.forEach(function (a) { h += '<a class="prow" href="#/area/' + a[0] + '"><span>' + a[2] + " " + esc(a[1]) + "</span>" + bar(areaProgress(a[0])) + "</a>"; });
    return h + "</div>";
  };

  views.learn = function () {
    var h = header("Learn") + '<input id="search" class="search" placeholder="Search all lessons…" />';
    h += '<div id="results"></div><div id="arealist">';
    AREAS.forEach(function (a) {
      var n = T.filter(function (t) { return t.area === a[0]; }).length;
      h += '<a class="card arow" href="#/area/' + a[0] + '"><span class="big">' + a[2] + "</span><div><b>" + esc(a[1]) + '</b><div class="muted">' + n + " lessons</div>" + bar(areaProgress(a[0])) + "</div></a>";
    });
    return h + "</div>";
  };
  views.learn.after = function () {
    $("#search").addEventListener("input", function (e) {
      var q = e.target.value.trim().toLowerCase();
      $("#arealist").style.display = q ? "none" : "";
      $("#results").innerHTML = q ? T.filter(function (t) { return (t.title + " " + t.what + " " + t.code).toLowerCase().indexOf(q) >= 0; }).slice(0, 40).map(function (t) {
        return '<a class="card trow" href="#/topic/' + t.id + '"><b>' + esc(t.title) + '</b><div class="muted">' + esc(AREA[t.area].name) + "</div></a>";
      }).join("") || '<div class="muted">No lessons found.</div>' : "";
    });
  };

  views.area = function (a) {
    var h = header(AREA[a].icon + " " + AREA[a].name, "#/learn");
    h += '<div class="row"><a class="btn small" href="#/quiz/' + a + '">Quiz this area</a><a class="btn small ghost" href="#/cards/' + a + '">Flashcards</a></div>';
    T.filter(function (t) { return t.area === a; }).forEach(function (t, i) {
      h += '<a class="card trow" href="#/topic/' + t.id + '"><span class="num' + (S.learned[t.id] ? " done" : "") + '">' + (S.learned[t.id] ? "✓" : i + 1) + "</span><div><b>" + esc(t.title) + '</b><div class="muted">' + esc(t.what.slice(0, 80)) + "…</div></div></a>";
    });
    return h;
  };

  views.topic = function (id) {
    var t = TBY[id]; if (!t) return header("Not found", "#/learn");
    var h = header(t.title, "#/area/" + t.area);
    h += '<div class="card"><h3>What it is</h3><p>' + fmt(t.what) + "</p><h3>Why we use it</h3><p>" + fmt(t.why) + "</p>";
    if (t.when) h += "<h3>When to use it</h3><p>" + fmt(t.when) + "</p>";
    h += "</div>";
    if (t.code) {
      var runnable = t.lang === "sql" || t.lang === "python";
      h += '<div class="card"><h3>Example <span class="tag">' + esc(t.lang || "text") + "</span></h3>";
      h += runnable ? editor("code", t.code, Math.min(12, t.code.split("\n").length + 1)) + '<div class="row"><button class="btn" id="run">▶ Run on BrightMart data</button></div><div id="out"></div>' : '<pre class="pre">' + esc(t.code) + "</pre>";
      if (t.lang === "excel") h += '<div class="muted">Practice table:</div>' + sheetHTML();
      h += "</div>";
    }
    if (t.mist) h += '<div class="card warn"><b>Common mistake:</b> ' + fmt(t.mist) + "</div>";
    if (t.tip) h += '<div class="card tip"><b>Tip:</b> ' + fmt(t.tip) + "</div>";
    var exs = [].concat(EX.sql, EX.py, EX.xl).filter(function (e) { return e.topic === id; });
    h += '<div class="card"><h3>Practise this topic</h3>';
    if (exs.length) exs.forEach(function (e) { h += '<a class="exrow" href="#/ex/' + e.kind + "/" + e.id + '">' + (S.ex[e.kind + ":" + e.id] ? "✅ " : "▫️ ") + esc(e.q) + "</a>"; });
    else h += '<div class="muted">No coding exercise for this lesson - try the quiz.</div>';
    h += '<div class="row"><a class="btn small ghost" href="#/quiz/' + t.area + '">Quiz: ' + esc(AREA[t.area].name) + "</a></div></div>";
    h += '<button class="btn wide ' + (S.learned[id] ? "ghost" : "") + '" id="learned">' + (S.learned[id] ? "✓ Learned (tap to undo)" : "Mark as learned") + "</button>";
    var all = T.filter(function (x) { return x.area === t.area; }), i = all.indexOf(t);
    h += '<div class="row spread">' + (i > 0 ? '<a class="btn small ghost" href="#/topic/' + all[i - 1].id + '">‹ Previous</a>' : "<span></span>") + (i < all.length - 1 ? '<a class="btn small ghost" href="#/topic/' + all[i + 1].id + '">Next ›</a>' : "") + "</div>";
    return h;
  };
  views.topic.after = function (id) {
    var t = TBY[id];
    $("#learned").onclick = function () { if (S.learned[id]) delete S.learned[id]; else { S.learned[id] = 1; activity(); toast("Lesson marked as learned"); } save(); route(); };
    var run = $("#run"); if (!run) return;
    run.onclick = function () {
      var code = $("#code").value, out = $("#out");
      if (t.lang === "sql") { out.innerHTML = '<div class="muted">Loading SQL engine…</div>'; getDB().then(function (db) { try { var r = runSQL(db, code); out.innerHTML = tableHTML(r.columns, r.values); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; } }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); }
      else { out.innerHTML = '<div class="muted">Loading Python…</div>'; getPy(function (m) { out.innerHTML = '<div class="muted">' + esc(m) + "</div>"; }).then(function (py) { var r = JSON.parse(py.globals.get("_exec")(code)); out.innerHTML = '<pre class="pre out">' + esc(r.out || "") + "</pre>" + (r.err ? '<div class="err">' + esc(r.err) + "</div>" : ""); }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); }
    };
  };

  views.practice = function (kind, q) {
    kind = kind || "sql";
    var name = { sql: "SQL", py: "Python", xl: "Excel" }[kind];
    var h = header("Practice") + '<div class="tabs">' + ["sql", "py", "xl"].map(function (k) { return '<a class="' + (k === kind ? "on" : "") + '" href="#/practice/' + k + '">' + { sql: "SQL", py: "Python", xl: "Excel" }[k] + "</a>"; }).join("") + "</div>";
    h += '<a class="card play" href="#/play/' + kind + '">🧪 Open the free ' + name + " playground</a>";
    h += filterSelect(kind, q);
    var list = EX[kind].filter(function (e) { return q.topic ? e.topic === q.topic : q.area ? areaOf(e.topic) === q.area : true; });
    var done = list.filter(function (e) { return S.ex[kind + ":" + e.id]; }).length;
    h += '<div class="muted">' + done + " of " + list.length + " solved</div>" + bar(list.length ? done / list.length : 0);
    list.forEach(function (e, i) { h += '<a class="card trow" href="#/ex/' + kind + "/" + e.id + '"><span class="num' + (S.ex[kind + ":" + e.id] ? " done" : "") + '">' + (S.ex[kind + ":" + e.id] ? "✓" : i + 1) + "</span><div>" + esc(e.q) + '<div class="muted">' + esc(TBY[e.topic] ? TBY[e.topic].title : "") + "</div></div></a>"; });
    return h;
  };
  views.practice.after = function (kind) {
    $("#flt").onchange = function (e) { var v = e.target.value; location.hash = "#/practice/" + (kind || "sql") + (v === "all" ? "" : "?" + v.replace(":", "=")); };
  };

  views.ex = function (kind, id) {
    var e = EXBY[kind + ":" + id]; if (!e) return header("Not found", "#/practice");
    var list = EX[kind], i = list.indexOf(e);
    var h = header({ sql: "SQL", py: "Python", xl: "Excel" }[kind] + " exercise " + (i + 1), "#/practice/" + kind);
    h += '<div class="card"><p><b>' + esc(e.q) + '</b></p><div class="muted">Lesson: <a href="#/topic/' + e.topic + '">' + esc(TBY[e.topic] ? TBY[e.topic].title : e.topic) + "</a></div></div>";
    if (kind === "sql") h += '<details class="card"><summary>Tables</summary><pre class="pre">customers(customer_id, customer_name, segment, region, city, signup_date)\nproducts(product_id, product_name, category, unit_price, unit_cost)\norders(order_id, customer_id, order_date, channel, status)\norder_items(order_id, product_id, quantity, discount)\nab_test(user_id, grp, converted)\nsales  (view: one row per order line with revenue, cost, profit, region, category…)</pre></details>' + editor("code", "SELECT ", 7);
    if (kind === "py") h += '<div class="card muted">Ready to use: pd, np, sales, orders, customers, products, done (completed sales), ab_test. Put your answer in <code>result</code>.</div>' + editor("code", "result = ", 7);
    if (kind === "xl") h += sheetHTML() + '<input id="code" class="code formula" value="=" autocapitalize="off" autocomplete="off" spellcheck="false" />';
    h += '<div class="row"><button class="btn" id="run">▶ Run</button><button class="btn ok" id="check">✓ Check</button><button class="btn ghost" id="sol">Show solution</button></div><div id="out"></div><div id="solbox"></div>';
    h += '<div class="row spread">' + (i > 0 ? '<a class="btn small ghost" href="#/ex/' + kind + "/" + list[i - 1].id + '">‹ Previous</a>' : "<span></span>") + (i < list.length - 1 ? '<a class="btn small ghost" href="#/ex/' + kind + "/" + list[i + 1].id + '">Next ›</a>' : "") + "</div>";
    return h;
  };
  function normRows(r, ordered) {
    var rows = r.values.map(function (row) { return JSON.stringify(row.map(function (v) { return typeof v === "number" ? Math.round(v * 100) / 100 : v; })); });
    return (ordered ? rows : rows.sort()).join("\n") + "|" + r.columns.length;
  }
  function solved(e) { S.ex[e.kind + ":" + e.id] = 1; activity(); save(); }
  views.ex.after = function (kind, id) {
    var e = EXBY[kind + ":" + id], out = $("#out");
    function fail(m) { out.innerHTML = '<div class="err">' + esc(m) + "</div>"; }
    $("#sol").onclick = function () { $("#solbox").innerHTML = '<div class="card"><h3>Solution</h3><pre class="pre">' + esc(e.sol) + "</pre></div>"; };
    if (kind === "xl") {
      var calc = function () { var r = Engine.evalFormula($("#code").value); return r; };
      $("#run").onclick = function () { var r = calc(); out.innerHTML = r.error ? '<div class="err">' + esc(r.error) + "</div>" : '<div class="result">= ' + esc(Engine.show(r.value)) + "</div>"; };
      $("#check").onclick = function () {
        var r = calc(), s = Engine.evalFormula(e.sol);
        if (r.error) return fail(r.error);
        var ok = Engine.show(r.value) === Engine.show(s.value);
        out.innerHTML = '<div class="' + (ok ? "good" : "err") + '">' + (ok ? "Correct! " : "Not yet. ") + "Your result: " + esc(Engine.show(r.value)) + "</div>";
        if (ok) solved(e);
      };
      return;
    }
    if (kind === "sql") {
      var go = function (check) {
        out.innerHTML = '<div class="muted">Loading SQL engine…</div>';
        getDB().then(function (db) {
          var mine; try { mine = runSQL(db, $("#code").value); } catch (x) { return fail(x.message); }
          var h = tableHTML(mine.columns, mine.values);
          if (check) {
            var exp = runSQL(db, e.sol), ok = normRows(mine, e.ordered) === normRows(exp, e.ordered);
            h = '<div class="' + (ok ? "good" : "err") + '">' + (ok ? "Correct! Same result as the model answer." : "Not yet - your result differs from the expected one (" + exp.values.length + " row(s), " + exp.columns.length + " column(s)" + (e.ordered ? ", order matters" : "") + ").") + "</div>" + h;
            if (ok) solved(e);
          }
          out.innerHTML = h;
        }).catch(function (x) { fail(x.message); });
      };
      $("#run").onclick = function () { go(false); }; $("#check").onclick = function () { go(true); };
      return;
    }
    var goPy = function (check) {
      out.innerHTML = '<div class="muted">Loading Python…</div>';
      getPy(function (m) { out.innerHTML = '<div class="muted">' + esc(m) + "</div>"; }).then(function (py) {
        var code = $("#code").value;
        if (!check) { var r = JSON.parse(py.globals.get("_exec")(code)); out.innerHTML = '<pre class="pre out">' + esc(r.out || "(no output - use print() or set result)") + "</pre>" + (r.err ? '<div class="err">' + esc(r.err) + "</div>" : ""); return; }
        var c = JSON.parse(py.globals.get("_check")(code, e.sol));
        out.innerHTML = '<div class="' + (c.ok ? "good" : "err") + '">' + esc(c.msg) + '</div><pre class="pre out">' + esc(c.out || "") + "</pre>";
        if (c.ok) solved(e);
      }).catch(function (x) { fail(x.message); });
    };
    $("#run").onclick = function () { goPy(false); }; $("#check").onclick = function () { goPy(true); };
  };

  views.play = function (kind) {
    var h = header({ sql: "SQL", py: "Python", xl: "Excel" }[kind] + " playground", "#/practice/" + kind);
    if (kind === "sql") h += '<div class="card muted">Tables: customers, products, orders, order_items, ab_test and the view sales.</div>' + editor("code", localStorage.getItem("play-sql") || "SELECT region, ROUND(SUM(revenue)) AS revenue\nFROM sales\nWHERE status = 'Completed'\nGROUP BY region\nORDER BY revenue DESC;", 9);
    if (kind === "py") h += '<div class="card muted">Ready: pd, np, sales, orders, customers, products, done, ab_test. Use print().</div>' + editor("code", localStorage.getItem("play-py") || "print(done.groupby('category')['revenue'].sum().round(0))", 9);
    if (kind === "xl") h += sheetHTML() + '<input id="code" class="code formula" value="' + esc(localStorage.getItem("play-xl") || "=SUMIFS(F2:F6,B2:B6,\"North\")") + '" autocapitalize="off" spellcheck="false" />';
    return h + '<div class="row"><button class="btn" id="run">▶ Run</button></div><div id="out"></div>';
  };
  views.play.after = function (kind) {
    var out = $("#out");
    $("#run").onclick = function () {
      var code = $("#code").value; localStorage.setItem("play-" + kind, code);
      if (kind === "xl") { var r = Engine.evalFormula(code); out.innerHTML = r.error ? '<div class="err">' + esc(r.error) + "</div>" : '<div class="result">= ' + esc(Engine.show(r.value)) + "</div>"; return; }
      if (kind === "sql") { out.innerHTML = '<div class="muted">Loading SQL engine…</div>'; getDB().then(function (db) { try { var r = runSQL(db, code); out.innerHTML = tableHTML(r.columns, r.values, 200); } catch (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; } }).catch(function (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; }); return; }
      out.innerHTML = '<div class="muted">Loading Python…</div>';
      getPy(function (m) { out.innerHTML = '<div class="muted">' + esc(m) + "</div>"; }).then(function (py) { var r = JSON.parse(py.globals.get("_exec")(code)); out.innerHTML = '<pre class="pre out">' + esc(r.out || "(no output)") + "</pre>" + (r.err ? '<div class="err">' + esc(r.err) + "</div>" : ""); }).catch(function (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; });
    };
  };

  function pickScreen(title, base) {
    var h = header(title) + '<a class="card arow" href="#/' + base + '/all"><span class="big">🌐</span><div><b>All topics (mixed)</b></div></a>';
    AREAS.forEach(function (a) { h += '<a class="card arow" href="#/' + base + "/" + a[0] + '"><span class="big">' + a[2] + "</span><div><b>" + esc(a[1]) + "</b>" + (base === "quiz" && S.quiz[a[0]] != null ? '<div class="muted">Best: ' + S.quiz[a[0]] + "%</div>" : "") + "</div></a>"; });
    return h;
  }
  views.quizpick = function () { return pickScreen("Quiz", "quiz"); };
  views.cardpick = function () { return pickScreen("Flashcards", "cards"); };

  var QS = null;
  views.quiz = function (a) {
    if (!QS || QS.area !== a || QS.fresh) {
      var pool = QUIZ.filter(function (q) { return a === "all" || q[0] === a; });
      QS = { area: a, qs: shuffle(pool).slice(0, 10), i: 0, score: 0, answered: false };
    }
    var back = a === "all" ? "#/quizpick" : "#/area/" + a;
    if (!QS.qs.length) return header("Quiz", back) + '<div class="card muted">No questions yet for this area.</div>';
    if (QS.i >= QS.qs.length) {
      var pct = Math.round(100 * QS.score / QS.qs.length);
      if (S.quiz[a] == null || pct > S.quiz[a]) S.quiz[a] = pct; activity(); save();
      return header("Quiz result", back) + '<div class="card hero"><h2>' + QS.score + " / " + QS.qs.length + " (" + pct + '%)</h2><button class="btn" id="again">Try another set</button></div>';
    }
    var q = QS.qs[QS.i];
    var h = header("Quiz · " + (a === "all" ? "All topics" : AREA[a].name), back) + '<div class="muted">Question ' + (QS.i + 1) + " of " + QS.qs.length + " · Score " + QS.score + "</div>" + bar(QS.i / QS.qs.length);
    h += '<div class="card"><h2 class="q">' + esc(q[1]) + "</h2>" + q[2].map(function (o, k) { return '<button class="opt" data-k="' + k + '">' + esc(o) + "</button>"; }).join("") + '<div id="expl"></div></div>';
    return h;
  };
  views.quiz.after = function (a) {
    var again = $("#again"); if (again) { again.onclick = function () { QS.fresh = true; route(); QS.fresh = false; }; return; }
    var q = QS.qs[QS.i];
    Array.prototype.forEach.call(document.querySelectorAll(".opt"), function (b) {
      b.onclick = function () {
        if (QS.answered) return; QS.answered = true;
        var k = +b.dataset.k, ok = k === q[3]; if (ok) QS.score++;
        document.querySelectorAll(".opt")[q[3]].classList.add("right"); if (!ok) b.classList.add("wrong");
        $("#expl").innerHTML = '<div class="' + (ok ? "good" : "err") + '">' + (ok ? "Correct!" : "Correct answer: " + esc(q[2][q[3]])) + (q[4] ? " " + esc(q[4]) : "") + '</div><button class="btn wide" id="next">Next</button>';
        $("#next").onclick = function () { QS.i++; QS.answered = false; route(); };
      };
    });
  };

  var CS = null;
  views.cards = function (a) {
    if (!CS || CS.area !== a) {
      var pool = T.filter(function (t) { return a === "all" || t.area === a; });
      pool.sort(function (x, y) { return (S.cards[x.id] || 0) - (S.cards[y.id] || 0) || Math.random() - 0.5; });
      CS = { area: a, list: pool.slice(0, 20), i: 0, flip: false };
    }
    var back = a === "all" ? "#/cardpick" : "#/area/" + a;
    if (CS.i >= CS.list.length) { CS = null; return header("Flashcards", back) + '<div class="card hero"><h2>Deck done! 🎉</h2><a class="btn" href="#/cards/' + a + '">New deck</a></div>'; }
    var t = CS.list[CS.i];
    var h = header("Flashcards", back) + '<div class="muted">Card ' + (CS.i + 1) + " of " + CS.list.length + " · box " + (S.cards[t.id] || 0) + "/5</div>";
    h += '<div class="card flash" id="flash">' + (CS.flip ? "<b>" + esc(t.title) + "</b><p>" + fmt(t.what) + '</p><p class="muted">' + fmt(t.why) + "</p>" : "<h2>" + esc(t.title) + '</h2><div class="muted">Tap to reveal</div>') + "</div>";
    if (CS.flip) h += '<div class="row"><button class="btn bad" id="again2">Again</button><button class="btn ok" id="know">I knew it</button></div>';
    return h;
  };
  views.cards.after = function () {
    if (!CS) return;
    var t = CS.list[CS.i]; $("#flash").onclick = function () { CS.flip = !CS.flip; route(); };
    if ($("#know")) {
      $("#know").onclick = function () { S.cards[t.id] = Math.min(5, (S.cards[t.id] || 0) + 1); save(); activity(); CS.i++; CS.flip = false; route(); };
      $("#again2").onclick = function () { S.cards[t.id] = 0; save(); CS.list.push(t); CS.i++; CS.flip = false; route(); };
    }
  };

  views.interview = function () {
    var h = header("Interview practice") + '<div class="card muted">Say your answer out loud first, then tap to compare.</div>';
    shuffle(INTERVIEW).forEach(function (q) { h += '<details class="card"><summary><span class="tag">' + esc(AREA[q[0]].name) + "</span> " + esc(q[1]) + '</summary><p class="good">' + esc(q[2]) + "</p></details>"; });
    return h;
  };

  views.plan = function () {
    var dn = dayNumber(), h = header("90-Day Plan");
    h += '<div class="card"><label class="muted">Start date</label><input type="date" id="start" value="' + S.start + '" /><div class="muted">' + Object.keys(S.days).length + " of 90 days completed</div>" + bar(Object.keys(S.days).length / 90) + "</div>";
    PLAN.forEach(function (d) {
      if (d.n % 7 === 1) h += "<h3>Week " + Math.ceil(d.n / 7) + "</h3>";
      h += '<a class="card trow' + (d.n === dn ? " today" : "") + '" href="#/day/' + d.n + '"><span class="num' + (S.days[d.n] ? " done" : "") + '">' + (S.days[d.n] ? "✓" : d.n) + "</span><div>" + esc(d.title) + '<div class="muted">' + { learn: "Learn + practise", review: "Review", project: "Project", job: "Job ready" }[d.kind] + "</div></div></a>";
    });
    return h;
  };
  views.plan.after = function () { $("#start").onchange = function (e) { S.start = e.target.value || today(); save(); toast("Start date saved"); route(); }; };

  views.day = function (n) {
    n = +n; var d = PLAN[n - 1]; if (!d) return header("Not found", "#/plan");
    var h = header("Day " + n, "#/plan") + '<div class="card hero"><h2>' + esc(d.title) + "</h2></div>";
    if (d.topics.length) {
      h += '<div class="card"><h3>' + (d.kind === "review" ? "Review these lessons" : "Learn today") + "</h3>";
      d.topics.forEach(function (id) { var t = TBY[id]; h += '<a class="exrow" href="#/topic/' + id + '">' + (S.learned[id] ? "✅ " : "📘 ") + esc(t.title) + "</a>"; });
      var exs = [].concat(EX.sql, EX.py, EX.xl).filter(function (e) { return d.topics.indexOf(e.topic) >= 0; });
      if (exs.length) { h += "<h3>Practise</h3>"; exs.forEach(function (e) { h += '<a class="exrow" href="#/ex/' + e.kind + "/" + e.id + '">' + (S.ex[e.kind + ":" + e.id] ? "✅ " : "✏️ ") + esc(e.q) + "</a>"; }); }
      if (d.kind === "review") h += '<div class="row"><a class="btn small" href="#/quiz/all">Mixed quiz</a><a class="btn small ghost" href="#/cards/all">Flashcards</a></div>';
      h += "</div>";
    } else {
      var tasks = d.kind === "project" ? ["Pick a question for BrightMart (e.g. which category and region to invest in).", "Answer it with SQL in the playground.", "Analyse further in the Python playground.", "Sketch a dashboard: KPIs, trend, breakdowns.", "Write Finding - So what - Now what.", "Present it to a friend in 5 minutes."]
        : ["Update your CV with 3 project bullets (action + what + tool + result).", "Write 6 STAR stories from study, work or projects.", "Solve all SQL exercises again without hints.", "Do the Interview screen out loud, timed.", "Shortlist 20 roles; apply to 5 tailored ones.", "Retake every quiz; aim for 80%+ in all areas."];
      h += '<div class="card"><h3>Tasks</h3>' + tasks.map(function (x) { return "<p>▫️ " + esc(x) + "</p>"; }).join("") + "</div>";
    }
    h += '<button class="btn wide ' + (S.days[n] ? "ghost" : "ok") + '" id="dayDone">' + (S.days[n] ? "✓ Day complete (tap to undo)" : "Mark day complete") + "</button>";
    return h;
  };
  views.day.after = function (n) { $("#dayDone").onclick = function () { if (S.days[n]) delete S.days[n]; else { S.days[n] = 1; activity(); toast("Great work!"); } save(); route(); }; };

  views.me = function () {
    var h = header("Progress");
    var ex = { sql: 0, py: 0, xl: 0 }; Object.keys(S.ex).forEach(function (k) { ex[k.split(":")[0]]++; });
    h += '<div class="grid2"><div class="card stat"><b>🔥 ' + (S.streak.n || 0) + '</b><span>day streak</span></div><div class="card stat"><b>' + Object.keys(S.days).length + '/90</b><span>plan days</span></div></div>';
    h += '<div class="card"><h3>Exercises</h3><div class="prow"><span>SQL ' + ex.sql + "/" + EX.sql.length + "</span>" + bar(ex.sql / EX.sql.length) + '</div><div class="prow"><span>Python ' + ex.py + "/" + EX.py.length + "</span>" + bar(ex.py / EX.py.length) + '</div><div class="prow"><span>Excel ' + ex.xl + "/" + EX.xl.length + "</span>" + bar(ex.xl / EX.xl.length) + "</div></div>";
    h += '<div class="card"><h3>Quiz best scores</h3>' + AREAS.map(function (a) { var v = S.quiz[a[0]]; return '<div class="prow"><span>' + a[2] + " " + esc(a[1]) + " " + (v == null ? "–" : v + "%") + "</span>" + bar((v || 0) / 100) + "</div>"; }).join("") + "</div>";
    h += '<div class="card"><h3>Backup</h3><div class="muted">Your progress is saved on this phone only. Back it up before clearing browser data.</div><div class="row"><button class="btn small" id="exp">Copy backup code</button><button class="btn small ghost" id="imp">Restore</button></div><textarea id="bk" class="code" rows="3" placeholder="Paste a backup code here, then tap Restore"></textarea></div>';
    h += '<div class="card"><h3>Theme</h3><div class="row"><button class="btn small ghost" id="theme">Switch dark / light</button></div></div>';
    h += '<div class="card"><h3>Offline use</h3><div class="muted">Open each playground once while online - after that SQL, Python and Excel practice work offline.</div></div>';
    return h + '<button class="btn wide bad" id="reset">Reset all progress</button>';
  };
  views.me.after = function () {
    $("#exp").onclick = function () { var code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); $("#bk").value = code; if (navigator.clipboard) navigator.clipboard.writeText(code).then(function () { toast("Backup code copied"); }); };
    $("#imp").onclick = function () { try { S = JSON.parse(decodeURIComponent(escape(atob($("#bk").value.trim())))); save(); toast("Progress restored"); route(); } catch (e) { toast("That backup code is not valid"); } };
    $("#theme").onclick = function () { S.theme = S.theme === "light" ? "dark" : "light"; save(); applyTheme(); };
    $("#reset").onclick = function () { if (confirm("Delete all progress on this phone?")) { localStorage.removeItem(KEY); location.reload(); } };
  };

  /* ---------------- router ---------------- */
  function applyTheme() { document.documentElement.dataset.theme = S.theme || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); }
  function route() {
    var h = location.hash || "#/home", path = h.split("?")[0].replace(/^#\//, "").split("/"), q = parseQ(h);
    var name = path[0] || "home", arg = path[1], arg2 = path[2];
    if (name === "practice" && !arg) arg = "sql";
    var v = views[name] || views.home;
    main.innerHTML = name === "practice" ? v(arg, q) : v(arg, arg2);
    if (v.after) v.after(arg, arg2);
    var tab = { home: "home", plan: "home", day: "home", learn: "learn", area: "learn", topic: "learn", practice: "practice", ex: "practice", play: "practice", quizpick: "quiz", quiz: "quiz", cardpick: "quiz", cards: "quiz", interview: "quiz", me: "me" }[name];
    Array.prototype.forEach.call(document.querySelectorAll("nav a"), function (a) { a.classList.toggle("on", a.dataset.tab === tab); });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  applyTheme(); route();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function () {});
})();
