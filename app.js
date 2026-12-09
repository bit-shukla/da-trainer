/* app.js - Data Analyst Trainer (phone web app) - v3: charts, highlighting, keyboard bar, new home, celebrations */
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
  function dstr(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function today() { return dstr(new Date()); }
  function parseQ(h) { var q = {}, i = h.indexOf("?"); if (i < 0) return q; h.slice(i + 1).split("&").forEach(function (p) { var kv = p.split("="); q[kv[0]] = decodeURIComponent(kv[1] || ""); }); return q; }
  function toast(msg) { var t = $("#toast"); t.textContent = msg; t.className = "show"; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ""; }, 2200); }

  /* ---------------- code highlighting ---------------- */
  var KW = {
    sql: "SELECT FROM WHERE AND OR NOT IN IS NULL AS ON JOIN LEFT RIGHT INNER OUTER FULL CROSS GROUP BY ORDER HAVING LIMIT OFFSET DISTINCT CASE WHEN THEN ELSE END WITH UNION ALL EXISTS BETWEEN LIKE DESC ASC OVER PARTITION ROWS PRECEDING CURRENT ROW CREATE TABLE INSERT INTO VALUES UPDATE SET DELETE VIEW INDEX CAST INTEGER REAL TEXT",
    python: "def return if elif else for while in not and or import from as try except pass True False None lambda with",
    excel: "TRUE FALSE"
  };
  var KWSET = {};
  Object.keys(KW).forEach(function (k) { KWSET[k] = {}; KW[k].split(" ").forEach(function (w) { KWSET[k][w] = 1; }); });
  function langOf(l) { return l === "sqlx" || l === "sql" ? "sql" : l === "python" || l === "py" ? "python" : "excel"; }
  function isWordStart(ch) { return (ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z") || ch === "_"; }
  function isWordChar(ch) { return isWordStart(ch) || (ch >= "0" && ch <= "9") || ch === "."; }
  function isDigit(ch) { return ch >= "0" && ch <= "9"; }
  function hl(code, lang) {
    lang = langOf(lang); code = String(code || "");
    var kw = KWSET.excel; if (lang === "sql") kw = KWSET.sql; if (lang === "python") kw = KWSET.python;
    var out = "", i = 0, n = code.length;
    function span(c, t) { out += '<span class="' + c + '">' + esc(t) + "</span>"; }
    while (i < n) {
      var ch = code.charAt(i), j = i + 1;
      if (ch === "'" || ch === '"') {
        while (j < n && code.charAt(j) !== ch) { if (code.charAt(j) === "\\") j++; j++; }
        j = Math.min(n, j + 1); span("hs", code.slice(i, j)); i = j; continue;
      }
      if ((lang === "sql" && ch === "-" && code.charAt(i + 1) === "-") || (lang === "python" && ch === "#")) {
        while (j < n && code.charAt(j) !== "\n") j++;
        span("hc", code.slice(i, j)); i = j; continue;
      }
      if (isDigit(ch)) {
        while (j < n && (isDigit(code.charAt(j)) || code.charAt(j) === ".")) j++;
        span("hn", code.slice(i, j)); i = j; continue;
      }
      if (isWordStart(ch)) {
        while (j < n && isWordChar(code.charAt(j))) j++;
        var w = code.slice(i, j), key = lang === "python" ? w : w.toUpperCase();
        if (kw.hasOwnProperty(key)) span("hk", w);
        else if (code.charAt(j) === "(") span("hf", w);
        else out += esc(w);
        i = j; continue;
      }
      out += esc(ch); i++;
    }
    return out;
  }

  /* ---------------- number formatting, confetti, charts ---------------- */
  function nfmt(v) {
    if (typeof v !== "number") return v;
    var r = Math.round(v * 100) / 100;
    return Math.abs(r) >= 10000 ? r.toLocaleString("en-US", { maximumFractionDigits: 2 }) : String(r);
  }
  function compact(v) { var a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(2) + "M" : a >= 1e4 ? (v / 1e3).toFixed(1) + "K" : String(Math.round(v * 100) / 100); }
  function confetti() {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var box = document.createElement("div"), cols = ["#0E9F8E", "#F28C28", "#3B82F6", "#E11D48", "#FACC15", "#A855F7"];
    box.className = "confetti";
    for (var i = 0; i < 46; i++) {
      var p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%"; p.style.background = cols.at(i % cols.length);
      p.style.animationDelay = Math.random() * 0.4 + "s"; p.style.setProperty("--r", Math.round(Math.random() * 720) + "deg");
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2400);
  }
  var CHARTS = {}, chartN = 0;
  function chartSVG(cols, rows) {
    var numIdx = -1, labIdx = -1;
    cols.forEach(function (c, i) {
      var allNum = rows.every(function (r) { return typeof r.at(i) === "number" || r.at(i) === null; });
      if (allNum && numIdx < 0 && i > 0) numIdx = i;
      if (!allNum && labIdx < 0) labIdx = i;
    });
    if (labIdx < 0) labIdx = 0;
    if (numIdx < 0 || numIdx === labIdx) return '<div class="muted">Nothing to chart - a chart needs a label column and a number column.</div>';
    var data = rows.slice(0, 40).map(function (r) { return { l: String(r.at(labIdx)), v: +r.at(numIdx) || 0 }; });
    var isTime = data.length > 2 && data.every(function (d) { return /^\d{4}(-\d{2})?(-\d{2})?$/.test(d.l); });
    var vals = data.map(function (d) { return d.v; });
    var max = Math.max.apply(null, vals), min = Math.min(0, Math.min.apply(null, vals));
    var title = cols.at(numIdx) + " by " + cols.at(labIdx), W = 340, svg = "";
    if (isTime) {
      var H = 190, L = 46, B = 28, pw = W - L - 12, ph = H - B - 14;
      var xs = data.map(function (d, i) { return L + i * pw / (data.length - 1); });
      var ys = data.map(function (d) { return 14 + ph - (d.v - min) / ((max - min) || 1) * ph; });
      svg = '<svg viewBox="0 0 ' + W + " " + H + '" class="chart">';
      [0, 0.5, 1].forEach(function (f) { var y = 14 + ph - f * ph; svg += '<line x1="' + L + '" x2="' + (W - 10) + '" y1="' + y + '" y2="' + y + '" class="grid"/><text x="' + (L - 4) + '" y="' + (y + 3) + '" class="ax" text-anchor="end">' + esc(compact(min + f * (max - min))) + "</text>"; });
      svg += '<polygon points="' + L + "," + (14 + ph) + " " + xs.map(function (x, i) { return x.toFixed(1) + "," + ys.at(i).toFixed(1); }).join(" ") + " " + xs.at(-1).toFixed(1) + "," + (14 + ph) + '" class="area"/>';
      svg += '<polyline points="' + xs.map(function (x, i) { return x.toFixed(1) + "," + ys.at(i).toFixed(1); }).join(" ") + '" class="ln"/>';
      xs.forEach(function (x, i) { svg += '<circle cx="' + x.toFixed(1) + '" cy="' + ys.at(i).toFixed(1) + '" r="2.6" class="dot"><title>' + esc(data.at(i).l + ": " + nfmt(data.at(i).v)) + "</title></circle>"; });
      var step = Math.ceil(data.length / 6);
      data.forEach(function (d, i) { if (i % step === 0 || i === data.length - 1) svg += '<text x="' + xs.at(i).toFixed(1) + '" y="' + (H - 9) + '" class="ax" text-anchor="middle">' + esc(d.l.length > 7 ? d.l.slice(2) : d.l) + "</text>"; });
      svg += "</svg>";
    } else {
      var bh = 22, top = 4, H2 = top + data.length * bh + 4, LW = 112, bw = W - LW - 52;
      var mx = Math.max.apply(null, vals.map(Math.abs)) || 1;
      svg = '<svg viewBox="0 0 ' + W + " " + H2 + '" class="chart">';
      data.forEach(function (d, i) {
        var y = top + i * bh, w = Math.max(1, Math.abs(d.v) / mx * bw);
        svg += '<text x="' + (LW - 6) + '" y="' + (y + 15) + '" class="lb" text-anchor="end">' + esc(d.l.length > 16 ? d.l.slice(0, 15) + "…" : d.l) + "</text>";
        svg += '<rect x="' + LW + '" y="' + (y + 4) + '" width="' + w.toFixed(1) + '" height="' + (bh - 8) + '" rx="3" class="' + (d.v === max ? "bar1" : "bar2") + '"><title>' + esc(d.l + ": " + nfmt(d.v)) + "</title></rect>";
        svg += '<text x="' + (LW + w + 4).toFixed(1) + '" y="' + (y + 15) + '" class="lb">' + esc(compact(d.v)) + "</text>";
      });
      svg += "</svg>";
    }
    return '<div class="chartbox"><div class="ctitle">' + esc(title) + (rows.length > 40 ? " (first 40 rows)" : "") + "</div>" + svg + "</div>";
  }

  /* ---------------- keyboard helper bar ---------------- */
  var KBD = {
    sql: ["SELECT ", "FROM ", "WHERE ", "GROUP BY ", "ORDER BY ", "JOIN ", " ON ", " AS ", "COUNT(*)", "SUM(§)", "AVG(§)", "ROUND(§, 2)", " DESC", "LIMIT ", "*", "'§'", "(§)", ",", ";", " = ", " <> ", "%", "_"],
    py: ["result = ", "print(§)", "sales", "orders", "done", "products", "customers", "['§']", "(§)", ".groupby('§')", ".sum()", ".mean()", ".round(2)", ".sort_values(§)", " == ", " & ", "'§'", ":", ",", "len(§)", "\n"],
    xl: ["=", "SUM(§)", "SUMIFS(§)", "COUNTIF(§)", "AVERAGE(§)", "IF(§)", "XLOOKUP(§)", "F2:F6", "B2:B6", "C2:C6", "A2:A6", "D2:D6", "\"§\"", ",", "(§)", "$", "&", ">"]
  };
  function kbd(kind) {
    return '<div class="kbd">' + (KBD[kind] || []).map(function (t) {
      var label = t === "\n" ? "↵" : t.replace("§", "").trim() || t.replace("§", "");
      return '<button type="button" data-ins="' + esc(t) + '">' + esc(label) + "</button>";
    }).join("") + "</div>";
  }
  document.addEventListener("mousedown", function (ev) { if (ev.target.closest && ev.target.closest(".kbd button")) ev.preventDefault(); });
  document.addEventListener("click", function (ev) {
    if (!ev.target.closest) return;
    var b = ev.target.closest(".kbd button");
    if (b) {
      var ta = document.getElementById("code"); if (!ta) return;
      var t = b.getAttribute("data-ins"), cur = t.indexOf("§"); t = t.replace("§", "");
      var v = ta.value, focused = document.activeElement === ta, s0 = focused ? ta.selectionStart : v.length, s1 = focused ? ta.selectionEnd : v.length;
      ta.value = v.slice(0, s0) + t + v.slice(s1);
      var pos = s0 + (cur >= 0 ? cur : t.length); ta.focus(); ta.setSelectionRange(pos, pos);
      ta.dispatchEvent(new Event("input"));
      return;
    }
    var c = ev.target.closest(".chartbtn");
    if (c) {
      var box = c.parentNode.parentNode.querySelector(".chartarea"), d = CHARTS[c.getAttribute("data-c")];
      if (!box || !d) return;
      if (box.innerHTML) { box.innerHTML = ""; c.textContent = "📈 Chart"; } else { box.innerHTML = chartSVG(d.cols, d.rows); c.textContent = "Hide chart"; }
    }
  });

  /* ---------------- data model ---------------- */
  var HINTSMAP = typeof HINTS !== "undefined" ? HINTS : {};
  var AREA = {}, AORDER = {};
  AREAS.forEach(function (a, i) { AREA[a[0]] = { id: a[0], name: a[1], icon: a[2] }; AORDER[a[0]] = i; });
  var T = TOPICS.map(function (r, i) {
    var area = r[0].split(".")[0]; if (area === "pd") area = "py";
    return { id: r[0], area: area, title: r[1], what: r[2], why: r[3], when: r[4], lang: r[5], code: r[6], mist: r[7], tip: r[8], i: i };
  }).filter(function (t) { return AREA[t.area]; });
  T.sort(function (a, b) { return (AORDER[a.area] - AORDER[b.area]) || (a.i - b.i); });
  var TBY = {}; T.forEach(function (t) { TBY[t.id] = t; });
  var EX = {
    sql: SQL_EX.map(function (r) { return { kind: "sql", id: r[0], topic: r[1], q: r[2], sol: r[3], ordered: !!r[4], hint: r[5] || HINTSMAP["sql:" + r[0]] }; }),
    py: PY_EX.map(function (r) { return { kind: "py", id: r[0], topic: r[1], q: r[2], sol: r[3], hint: r[4] || HINTSMAP["py:" + r[0]] }; }),
    xl: XL_EX.map(function (r) { return { kind: "xl", id: r[0], topic: r[1], q: r[2], sol: r[3], hint: r[4] || HINTSMAP["xl:" + r[0]] }; })
  };
  ["sql", "py", "xl"].forEach(function (k) { EX[k].sort(function (a, b) { var ta = TBY[a.topic], tb = TBY[b.topic]; return (ta && tb ? (AORDER[ta.area] - AORDER[tb.area]) : 0) || 0; }); });
  var EXBY = {}; ["sql", "py", "xl"].forEach(function (k) { EX[k].forEach(function (e) { EXBY[k + ":" + e.id] = e; }); });
  function areaOf(topicId) { return TBY[topicId] ? TBY[topicId].area : topicId.split(".")[0]; }
  var KINDNAME = { sql: "SQL", py: "Python", xl: "Excel" };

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
      var areaName = list.length ? AREA[list[0].area].name : "";
      days.push({ n: d, kind: "learn", title: list.length ? areaName + ": " + list.slice(0, 3).map(function (t) { return t.title; }).join(", ") + (list.length > 3 ? " +" + (list.length - 3) + " more" : "") : "Practice day", topics: list.map(function (t) { return t.id; }) });
    }
    days.forEach(function (dd) {
      if (dd.kind === "review") { var prev = days.slice(Math.max(0, dd.n - 7), dd.n - 1); dd.topics = [].concat.apply([], prev.map(function (p) { return p.topics; })); }
    });
    return days;
  })();

  /* ---------------- progress (saved on this phone) ---------------- */
  var KEY = "dat-progress-v1", KEYS = ["learned", "ex", "days", "cards", "quiz", "tries", "log"];
  var S = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  KEYS.forEach(function (k) { S[k] = S[k] || {}; });
  S.start = S.start || today(); S.streak = S.streak || { last: "", n: 0 };
  function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
  function activity() {
    var t = today(); S.log[t] = (S.log[t] || 0) + 1; save();
    if (S.streak.last === t) return;
    var y = new Date(); y.setDate(y.getDate() - 1);
    S.streak.n = S.streak.last === dstr(y) ? S.streak.n + 1 : 1; S.streak.last = t; save();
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
    "import io, contextlib, json, sqlite3",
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
    "    if isinstance(x, (float, np.floating)): return repr(round(float(x), 2))",
    "    if isinstance(x, np.integer): return repr(int(x))",
    "    return repr(x)",
    "def _kind(x):",
    "    if isinstance(x, pd.DataFrame): return 'a table (DataFrame) with %d rows x %d columns' % x.shape",
    "    if isinstance(x, pd.Series): return 'a Series with %d values' % len(x)",
    "    if isinstance(x, (list, tuple)): return 'a %s with %d items' % (type(x).__name__, len(x))",
    "    if isinstance(x, (bool, np.bool_)): return 'True/False'",
    "    if isinstance(x, (int, float, np.integer, np.floating)): return 'a single number'",
    "    if isinstance(x, str): return 'text'",
    "    return type(x).__name__",
    "def _nums(x):",
    "    try:",
    "        if isinstance(x, pd.DataFrame): return float(x.select_dtypes('number').to_numpy().sum())",
    "        if isinstance(x, pd.Series): return float(pd.to_numeric(x, errors='coerce').sum())",
    "        if isinstance(x, (list, tuple)): return float(sum(v for v in x if isinstance(v, (int, float))))",
    "        if isinstance(x, (int, float, np.integer, np.floating)) and not isinstance(x, bool): return float(x)",
    "    except Exception: pass",
    "    return None",
    "def _why(mine, exp):",
    "    km, ke = _kind(mine), _kind(exp)",
    "    if km != ke: return 'Your result is ' + km + '; expected ' + ke + '.'",
    "    a, b = _nums(mine), _nums(exp)",
    "    if a is not None and b is not None and b != 0 and abs(a - b) > 1e-9:",
    "        if abs(a - b) / abs(b) < 0.01: return 'Very close - check rounding or which rows you included.'",
    "        if a > b: return 'Your numbers are higher than expected - check filters (e.g. status Completed) or double counting.'",
    "        return 'Your numbers are lower than expected - check filters, grouping or missing rows.'",
    "    if isinstance(mine, (pd.Series, pd.DataFrame)) and list(mine.index) != list(exp.index): return 'Same shape, but the labels or order differ - check grouping and sorting.'",
    "    return 'Same type and size, but the values differ.'",
    "def _exec(code):",
    "    out, err, ns = _run(code)",
    "    if err is None and 'result' in ns: out += ('\\n' if out else '') + 'result =\\n' + str(ns['result'])",
    "    return json.dumps({'out': out[-6000:], 'err': err})",
    "def _shape(sol):",
    "    _o, _e, sn = _run(sol)",
    "    return 'Expected result: ' + _kind(sn.get('result'))",
    "def _check(code, sol):",
    "    out, err, ns = _run(code)",
    "    if err: return json.dumps({'ok': False, 'msg': err, 'out': out})",
    "    if 'result' not in ns: return json.dumps({'ok': False, 'msg': 'Store your answer in a variable called result.', 'out': out})",
    "    _o, _e, sn = _run(sol)",
    "    ok = _norm(ns['result']) == _norm(sn['result'])",
    "    msg = 'Correct!' if ok else 'Not yet. ' + _why(ns['result'], sn['result'])",
    "    return json.dumps({'ok': ok, 'msg': msg, 'out': 'result =\\n' + str(ns['result'])})"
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
  function pyCall(py, name, a, b) { var f = py.globals.get(name); return b === undefined ? f(a) : f(a, b); }

  /* ---------------- smart feedback ---------------- */
  function numSum(r) { var s = 0, n = 0; r.values.forEach(function (row) { row.forEach(function (v) { if (typeof v === "number") { s += v; n++; } }); }); return n ? s : null; }
  function normRows(r, ordered) {
    var rows = r.values.map(function (row) { return JSON.stringify(row.map(function (v) { return typeof v === "number" ? Math.round(v * 100) / 100 : v; })); });
    return (ordered ? rows : rows.slice().sort()).join("\n") + "|" + r.columns.length;
  }
  function sqlWhy(mine, exp, ordered) {
    if (mine.columns.length !== exp.columns.length) return "You returned " + mine.columns.length + " column(s); expected " + exp.columns.length + ". Check your SELECT list.";
    if (mine.values.length !== exp.values.length) {
      return "You returned " + mine.values.length + " row(s); expected " + exp.values.length + ". " + (mine.values.length > exp.values.length
        ? "Too many rows - check WHERE/HAVING filters, the GROUP BY level, LIMIT, or a join duplicating rows."
        : "Too few rows - a filter may be too strict, a LIMIT too small, or an INNER JOIN dropping rows.");
    }
    if (ordered && normRows(mine, false) === normRows(exp, false)) return "Right rows, wrong order - check ORDER BY.";
    var a = numSum(mine), b = numSum(exp);
    if (a !== null && b !== null && b !== 0 && Math.abs(a - b) > 1e-6) {
      if (Math.abs(a - b) / Math.abs(b) < 0.01) return "Very close - check rounding (ROUND(x, n)) or integer division (use 100.0).";
      if (a > b) return "Your numbers are higher than expected - check for double counting after a join, a missing status filter, or SUM vs COUNT.";
      return "Your numbers are lower than expected - check filters, date ranges, or integer division (7/2 = 3; use 100.0).";
    }
    return "Same shape, but text values differ - check spelling, case and which column you grouped by.";
  }
  function xlWhy(mine, exp) {
    if (typeof mine !== typeof exp) return "Your result is " + (typeof mine === "number" ? "a number" : typeof mine === "boolean" ? "TRUE/FALSE" : "text") + "; expected " + (typeof exp === "number" ? "a number" : typeof exp === "boolean" ? "TRUE/FALSE" : "text") + ".";
    if (typeof mine === "number") {
      if (Math.abs(mine - exp) / Math.max(1, Math.abs(exp)) < 0.01) return "Very close - check rounding.";
      return mine > exp ? "Your result is higher than expected - check the criteria and ranges." : "Your result is lower than expected - check the criteria, ranges and $ references.";
    }
    return "The value differs - check the cell references and criteria text.";
  }
  function sqlKeywords(sol) {
    var k = [], u = sol.toUpperCase();
    [["JOIN", "JOIN"], ["LEFT JOIN", "LEFT JOIN"], ["GROUP BY", "GROUP BY"], ["HAVING", "HAVING"], ["ORDER BY", "ORDER BY"], ["LIMIT", "LIMIT"], ["DISTINCT", "DISTINCT"], ["CASE", "CASE WHEN"], ["WITH ", "a CTE (WITH)"], ["OVER", "a window function (OVER)"], ["EXISTS", "EXISTS"], ["UNION", "UNION"], ["LIKE", "LIKE"], ["BETWEEN", "BETWEEN"], ["STRFTIME", "strftime()"], ["ROUND(", "ROUND()"], ["COUNT(DISTINCT", "COUNT(DISTINCT ...)"], ["LAG(", "LAG()"]].forEach(function (p) { if (u.indexOf(p[0]) >= 0 && k.indexOf(p[1]) < 0) k.push(p[1]); });
    var tables = ["sales", "customers", "products", "orders", "order_items", "ab_test"].filter(function (t) { return new RegExp("\\b(FROM|JOIN)\\s+" + t + "\\b", "i").test(sol); });
    return (tables.length ? "Tables: " + tables.join(", ") + ". " : "") + (k.length ? "Uses: " + k.join(", ") + "." : "");
  }
  function xlFunctions(sol) { var m = sol.toUpperCase().match(/[A-Z.]+(?=\()/g) || []; return m.filter(function (f, i) { return m.indexOf(f) === i; }); }

  /* ---------------- rendering helpers ---------------- */
  function tableHTML(cols, rows, max) {
    max = max || 50;
    if (!cols.length) return '<div class="muted">Statement ran. No rows returned.</div>';
    var h = '<div class="tblwrap"><table><tr>' + cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
    rows.slice(0, max).forEach(function (r) { h += "<tr>" + r.map(function (v) { return v === null ? '<td><span class="muted">NULL</span></td>' : typeof v === "number" ? '<td class="nc">' + esc(nfmt(v)) + "</td>" : "<td>" + esc(v) + "</td>"; }).join("") + "</tr>"; });
    h += "</table></div>";
    if (rows.length > max) h += '<div class="muted">… ' + (rows.length - max) + " more rows</div>";
    var foot = '<div class="muted">' + rows.length + " row(s)</div>";
    var canChart = cols.length >= 2 && rows.length >= 2 && rows.some(function (r) { return r.some(function (v) { return typeof v === "number"; }); });
    if (!canChart) return h + foot;
    chartN++; CHARTS[chartN] = { cols: cols, rows: rows };
    return '<div class="resblock">' + h + '<div class="row spread">' + foot + '<button type="button" class="btn small ghost chartbtn" data-c="' + chartN + '">📈 Chart</button></div><div class="chartarea"></div></div>';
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
    Object.keys(areas).sort(function (a, b) { return AORDER[a] - AORDER[b]; }).forEach(function (a) {
      h += '<optgroup label="' + esc(AREA[a].name) + '"><option value="area:' + a + '"' + (q.area === a && !q.topic ? " selected" : "") + ">All " + esc(AREA[a].name) + "</option>";
      var tops = {}; EX[kind].forEach(function (e) { if (areaOf(e.topic) === a) tops[e.topic] = 1; });
      Object.keys(tops).forEach(function (t) { h += '<option value="topic:' + t + '"' + (q.topic === t ? " selected" : "") + ">" + esc(TBY[t] ? TBY[t].title : t) + "</option>"; });
      h += "</optgroup>";
    });
    return h + "</select>";
  }
  function exStatus(key) { return S.ex[key] ? "✓" : (S.tries[key] ? "✗" : ""); }
  function ring(p, label) {
    var r = 46, c = 2 * Math.PI * r, d = Math.max(0, Math.min(1, p)) * c;
    return '<svg viewBox="0 0 120 120" class="ring"><circle cx="60" cy="60" r="' + r + '" class="rbg"/><circle cx="60" cy="60" r="' + r + '" class="rfg" stroke-dasharray="' + d.toFixed(1) + " " + c.toFixed(1) + '" transform="rotate(-90 60 60)"/><text x="60" y="60" text-anchor="middle" class="rpct">' + Math.round(p * 100) + '%</text><text x="60" y="78" text-anchor="middle" class="rlab">' + esc(label) + "</text></svg>";
  }
  function heatmap() {
    var h = '<div class="heat">', d = new Date(); d.setDate(d.getDate() - 34);
    for (var i = 0; i < 35; i++) {
      var k = dstr(d), n = S.log[k] || 0;
      h += '<span class="h' + (n === 0 ? 0 : n < 3 ? 1 : n < 8 ? 2 : 3) + (k === today() ? " now" : "") + '" title="' + k + ": " + n + ' activities"></span>';
      d.setDate(d.getDate() + 1);
    }
    return h + "</div>";
  }

  /* ---------------- screens ---------------- */
  var views = {};

  views.home = function () {
    var dn = dayNumber(), day = PLAN[dn - 1];
    var learned = Object.keys(S.learned).filter(function (k) { return TBY[k]; }).length, exDone = Object.keys(S.ex).filter(function (k) { return EXBY[k]; }).length, exTotal = EX.sql.length + EX.py.length + EX.xl.length;
    var overall = (learned + exDone) / (T.length + exTotal), week = 0, d = new Date();
    for (var i = 0; i < 7; i++) { if (S.log[dstr(d)]) week++; d.setDate(d.getDate() - 1); }
    var h = header("Data Analyst Trainer");
    h += '<div class="card hero"><div class="herorow">' + ring(overall, "overall") + '<div class="herotext"><div class="muted">Day ' + dn + " of 90 · 🔥 " + (S.streak.n || 0) + "-day streak · " + week + '/7 days this week</div><h2>' + esc(day.title) + "</h2></div></div>";
    h += '<div class="row"><a class="btn" href="#/day/' + dn + '">Today\'s plan</a><a class="btn ghost" href="#/plan">All 90 days</a></div></div>';
    if (S.last && S.last.h) h += '<a class="card arow cont" href="' + esc(S.last.h) + '"><span class="big">▶️</span><div><div class="muted">Continue where you left off</div><b>' + esc(S.last.t) + "</b></div></a>";
    h += '<div class="grid3 stats3"><div class="card stat"><b>' + learned + "</b><span>of " + T.length + ' lessons</span></div><div class="card stat"><b>' + exDone + "</b><span>of " + exTotal + ' exercises</span></div><div class="card stat"><b>' + Object.keys(S.days).length + "</b><span>of 90 days</span></div></div>";
    h += '<div class="card"><div class="row spread nomar"><b>Last 5 weeks</b><span class="muted legend">less <i class="lg h0"></i><i class="lg h1"></i><i class="lg h2"></i><i class="lg h3"></i> more</span></div>' + heatmap() + "</div>";
    h += '<div class="grid3"><a class="tile" href="#/practice/sql">🗄️<span>SQL</span></a><a class="tile" href="#/practice/py">🐍<span>Python</span></a><a class="tile" href="#/practice/xl">📊<span>Excel</span></a>';
    h += '<a class="tile" href="#/quizpick">❓<span>Quiz</span></a><a class="tile" href="#/cardpick">🃏<span>Flashcards</span></a><a class="tile" href="#/interview">🎤<span>Interview</span></a></div>';
    var mist = mistakes();
    if (mist.length) h += '<a class="card arow" href="#/mistakes"><span class="big">🔁</span><div><b>Review my mistakes</b><div class="muted">' + mist.length + " exercise(s) not solved yet</div></div></a>";
    h += '<div class="card"><h3>Progress by area</h3>';
    AREAS.forEach(function (a) { var p = areaProgress(a[0]); h += '<a class="prow" href="#/area/' + a[0] + '"><span class="pline"><span>' + a[2] + " " + esc(a[1]) + '</span><span class="muted">' + Math.round(p * 100) + "%</span></span>" + bar(p) + "</a>"; });
    return h + "</div>";
  };

  views.learn = function () {
    var h = header("Learn") + '<input id="search" class="search" placeholder="Search ' + T.length + ' lessons…" />';
    h += '<div id="results"></div><div id="arealist">';
    AREAS.forEach(function (a) {
      var n = T.filter(function (t) { return t.area === a[0]; }).length, p = areaProgress(a[0]);
      h += '<a class="card arow" href="#/area/' + a[0] + '"><span class="big">' + a[2] + "</span><div><span class=\"pline\"><b>" + esc(a[1]) + '</b><span class="muted">' + Math.round(p * 100) + '%</span></span><div class="muted">' + n + " lessons</div>" + bar(p) + "</div></a>";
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
    if (!AREA[a]) return header("Not found", "#/learn");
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
      if (runnable) {
        h += '<pre class="pre hlc" id="codeview">' + hl(t.code, t.lang) + '</pre><div id="editwrap" class="hide">' + kbd(t.lang === "sql" ? "sql" : "py") + editor("code", t.code, Math.min(12, t.code.split("\n").length + 1)) + "</div>";
        h += '<div class="row"><button class="btn" id="run">▶ Run on BrightMart data</button><button class="btn ghost" id="edit">✏️ Edit</button></div><div id="out"></div>';
      } else {
        h += '<pre class="pre hlc">' + (t.lang === "text" || t.lang === "bash" || !t.lang ? esc(t.code) : hl(t.code, t.lang)) + "</pre>";
      }
      if (t.lang === "excel") h += '<div class="muted">Practice table:</div>' + sheetHTML();
      h += "</div>";
    }
    if (t.mist) h += '<div class="card warn"><b>Common mistake:</b> ' + fmt(t.mist) + "</div>";
    if (t.tip) h += '<div class="card tip"><b>Tip:</b> ' + fmt(t.tip) + "</div>";
    var exs = [].concat(EX.sql, EX.py, EX.xl).filter(function (e) { return e.topic === id; });
    h += '<div class="card"><h3>Practise this topic</h3>';
    if (exs.length) exs.forEach(function (e) { var k = e.kind + ":" + e.id; h += '<a class="exrow" href="#/ex/' + e.kind + "/" + e.id + '">' + (S.ex[k] ? "✅ " : S.tries[k] ? "🔁 " : "▫️ ") + '<span class="tag">' + KINDNAME[e.kind] + "</span> " + esc(e.q) + "</a>"; });
    else h += '<div class="muted">No coding exercise for this lesson - try the quiz.</div>';
    h += '<div class="row"><a class="btn small ghost" href="#/quiz/' + t.area + '">Quiz: ' + esc(AREA[t.area].name) + "</a></div></div>";
    h += '<button class="btn wide ' + (S.learned[id] ? "ghost" : "") + '" id="learned">' + (S.learned[id] ? "✓ Learned (tap to undo)" : "Mark as learned") + "</button>";
    var all = T.filter(function (x) { return x.area === t.area; }), i = all.indexOf(t);
    h += '<div class="row spread">' + (i > 0 ? '<a class="btn small ghost" href="#/topic/' + all[i - 1].id + '">‹ Previous</a>' : "<span></span>") + (i < all.length - 1 ? '<a class="btn small ghost" href="#/topic/' + all[i + 1].id + '">Next ›</a>' : "") + "</div>";
    return h;
  };
  views.topic.after = function (id) {
    var t = TBY[id]; if (!t) return;
    $("#learned").onclick = function () { if (S.learned[id]) delete S.learned[id]; else { S.learned[id] = 1; activity(); toast("Lesson marked as learned"); } save(); route(); };
    var run = $("#run"); if (!run) return;
    $("#edit").onclick = function () {
      var w = $("#editwrap"), v = $("#codeview");
      if (w.classList.contains("hide")) { w.classList.remove("hide"); v.classList.add("hide"); this.textContent = "👁 View"; $("#code").focus(); }
      else { v.innerHTML = hl($("#code").value, t.lang); w.classList.add("hide"); v.classList.remove("hide"); this.textContent = "✏️ Edit"; }
    };
    run.onclick = function () {
      var code = $("#code").value, out = $("#out");
      if (t.lang === "sql") { out.innerHTML = '<div class="muted">Loading SQL engine…</div>'; getDB().then(function (db) { try { var r = runSQL(db, code); out.innerHTML = tableHTML(r.columns, r.values); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; } }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); }
      else { out.innerHTML = '<div class="muted">Loading Python…</div>'; getPy(function (m) { out.innerHTML = '<div class="muted">' + esc(m) + "</div>"; }).then(function (py) { var r = JSON.parse(pyCall(py, "_exec", code)); out.innerHTML = '<pre class="pre out">' + esc(r.out || "") + "</pre>" + (r.err ? '<div class="err">' + esc(r.err) + "</div>" : ""); }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); }
    };
  };

  views.practice = function (kind, q) {
    kind = EX[kind] ? kind : "sql";
    var h = header("Practice") + '<div class="tabs">' + ["sql", "py", "xl"].map(function (k) { return '<a class="' + (k === kind ? "on" : "") + '" href="#/practice/' + k + '">' + KINDNAME[k] + " (" + EX[k].length + ")</a>"; }).join("") + "</div>";
    h += '<a class="card play" href="#/play/' + kind + '">🧪 Open the free ' + KINDNAME[kind] + " playground</a>";
    h += filterSelect(kind, q);
    var list = EX[kind].filter(function (e) { return q.topic ? e.topic === q.topic : q.area ? areaOf(e.topic) === q.area : true; });
    var done = list.filter(function (e) { return S.ex[kind + ":" + e.id]; }).length;
    h += '<div class="muted">' + done + " of " + list.length + " solved</div>" + bar(list.length ? done / list.length : 0);
    list.forEach(function (e, i) { var k = kind + ":" + e.id, st = exStatus(k); h += '<a class="card trow" href="#/ex/' + kind + "/" + e.id + '"><span class="num' + (st === "✓" ? " done" : st === "✗" ? " tried" : "") + '">' + (st || i + 1) + "</span><div>" + esc(e.q) + '<div class="muted">' + esc(TBY[e.topic] ? TBY[e.topic].title : "") + "</div></div></a>"; });
    return h;
  };
  views.practice.after = function (kind) {
    kind = EX[kind] ? kind : "sql";
    $("#flt").onchange = function (e) { var v = e.target.value; location.hash = "#/practice/" + kind + (v === "all" ? "" : "?" + v.replace(":", "=")); };
  };

  views.ex = function (kind, id) {
    var e = EXBY[kind + ":" + id]; if (!e) return header("Not found", "#/practice");
    var list = EX[kind], i = list.indexOf(e), draft = localStorage.getItem("draft-" + kind + "-" + id);
    var h = header(KINDNAME[kind] + " exercise " + (i + 1) + " of " + list.length, "#/practice/" + kind);
    h += '<div class="card"><p><b>' + esc(e.q) + '</b></p><div class="muted">Lesson: <a href="#/topic/' + e.topic + '">' + esc(TBY[e.topic] ? TBY[e.topic].title : e.topic) + "</a>" + (S.ex[kind + ":" + id] ? " · ✅ solved" : S.tries[kind + ":" + id] ? " · " + S.tries[kind + ":" + id] + " attempt(s)" : "") + "</div></div>";
    if (kind === "sql") h += '<details class="card"><summary>Tables</summary><pre class="pre">customers(customer_id, customer_name, segment, region, city, signup_date)\nproducts(product_id, product_name, category, unit_price, unit_cost)\norders(order_id, customer_id, order_date, channel, status)\norder_items(order_id, product_id, quantity, discount)\nab_test(user_id, grp, converted)\nsales  (view: one row per order line with revenue, cost, profit, region, category…)</pre></details>' + kbd("sql") + editor("code", draft || "SELECT ", 7);
    if (kind === "py") h += '<div class="card muted">Ready to use: pd, np, sales, orders, customers, products, done (completed sales), ab_test. Put your answer in <code>result</code>.</div>' + kbd("py") + editor("code", draft || "result = ", 7);
    if (kind === "xl") h += sheetHTML() + kbd("xl") + '<input id="code" class="code formula" value="' + esc(draft || "=") + '" autocapitalize="off" autocomplete="off" spellcheck="false" />';
    h += '<div class="row"><button class="btn" id="run">▶ Run</button><button class="btn ok" id="check">✓ Check</button><button class="btn ghost" id="hint">💡 Hint</button></div><div id="out"></div><div id="hintbox"></div>';
    h += '<div class="row spread">' + (i > 0 ? '<a class="btn small ghost" href="#/ex/' + kind + "/" + list[i - 1].id + '">‹ Previous</a>' : "<span></span>") + (i < list.length - 1 ? '<a class="btn small ghost" href="#/ex/' + kind + "/" + list[i + 1].id + '">Next ›</a>' : "") + "</div>";
    return h;
  };
  function solved(e) {
    var k = e.kind + ":" + e.id, first = !S.ex[k];
    S.ex[k] = 1; delete S.tries[k];
    if (TBY[e.topic]) S.learned[e.topic] = 1;
    activity(); save(); toast("Solved! 🎉"); if (first) confetti();
  }
  function missed(e) { var k = e.kind + ":" + e.id; if (!S.ex[k]) { S.tries[k] = (S.tries[k] || 0) + 1; save(); } }
  views.ex.after = function (kind, id) {
    var e = EXBY[kind + ":" + id], out = $("#out"), level = 0;
    if (!e) return;
    $("#code").addEventListener("input", function () { localStorage.setItem("draft-" + kind + "-" + id, this.value); });
    function fail(m) { out.innerHTML = '<div class="err">' + esc(m) + "</div>"; }
    function showHints(extra) {
      var box = $("#hintbox"), h = '<div class="card tip">';
      if (level >= 1) h += "<p><b>Hint 1:</b> " + esc(e.hint || (kind === "sql" ? sqlKeywords(e.sol) : kind === "xl" ? "Functions: " + xlFunctions(e.sol).join(", ") : "Think about which DataFrame and method you need.")) + "</p>";
      if (level >= 2) h += "<p><b>Hint 2:</b> " + esc(extra || "") + "</p>";
      if (level >= 3) h += '<p><b>Solution:</b></p><pre class="pre hlc">' + hl(e.sol, kind === "py" ? "python" : kind === "xl" ? "excel" : "sql") + "</pre>";
      h += "</div>";
      box.innerHTML = h;
      $("#hint").textContent = level === 0 ? "💡 Hint" : level === 1 ? "💡 Another hint" : level === 2 ? "Show solution" : "Hide hints";
    }
    $("#hint").onclick = function () {
      if (level >= 3) { level = 0; $("#hintbox").innerHTML = ""; $("#hint").textContent = "💡 Hint"; return; }
      level++;
      if (level !== 2) return showHints();
      if (kind === "sql") { getDB().then(function (db) { var r = runSQL(db, e.sol); showHints("Expected result: " + r.values.length + " row(s) × " + r.columns.length + " column(s)" + (e.ordered ? ", in a specific order. " : ". ") + (e.hint ? sqlKeywords(e.sol) : "")); }).catch(function () { showHints(sqlKeywords(e.sol)); }); return; }
      if (kind === "xl") { var s = Engine.evalFormula(e.sol).value; showHints("Functions: " + xlFunctions(e.sol).join(", ") + ". The answer is " + (typeof s === "number" ? "a number" : typeof s === "boolean" ? "TRUE or FALSE" : "text") + "."); return; }
      showHints("Loading…");
      getPy().then(function (py) { showHints(pyCall(py, "_shape", e.sol)); }).catch(function () { showHints("Store the answer in result."); });
    };
    if (kind === "xl") {
      $("#run").onclick = function () { var r = Engine.evalFormula($("#code").value); out.innerHTML = r.error ? '<div class="err">' + esc(r.error) + "</div>" : '<div class="result">= ' + esc(Engine.show(r.value)) + "</div>"; };
      $("#check").onclick = function () {
        var r = Engine.evalFormula($("#code").value), s = Engine.evalFormula(e.sol);
        if (r.error) { missed(e); return fail(r.error); }
        var ok = Engine.show(r.value) === Engine.show(s.value);
        out.innerHTML = '<div class="' + (ok ? "good" : "err") + '">' + (ok ? "Correct! " : "Not yet. " + esc(xlWhy(r.value, s.value)) + " ") + "Your result: " + esc(Engine.show(r.value)) + "</div>";
        if (ok) solved(e); else missed(e);
      };
      return;
    }
    if (kind === "sql") {
      var go = function (check) {
        out.innerHTML = '<div class="muted">Loading SQL engine…</div>';
        getDB().then(function (db) {
          var mine; try { mine = runSQL(db, $("#code").value); } catch (x) { if (check) missed(e); return fail(x.message); }
          var h = tableHTML(mine.columns, mine.values);
          if (check) {
            var exp = runSQL(db, e.sol), ok = normRows(mine, e.ordered) === normRows(exp, e.ordered);
            h = '<div class="' + (ok ? "good" : "err") + '">' + (ok ? "Correct! Same result as the model answer." : "Not yet. " + esc(sqlWhy(mine, exp, e.ordered))) + "</div>" + h;
            if (ok) solved(e); else missed(e);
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
        if (!check) { var r = JSON.parse(pyCall(py, "_exec", code)); out.innerHTML = '<pre class="pre out">' + esc(r.out || "(no output - use print() or set result)") + "</pre>" + (r.err ? '<div class="err">' + esc(r.err) + "</div>" : ""); return; }
        var c = JSON.parse(pyCall(py, "_check", code, e.sol));
        out.innerHTML = '<div class="' + (c.ok ? "good" : "err") + '">' + esc(c.msg) + '</div><pre class="pre out">' + esc(c.out || "") + "</pre>";
        if (c.ok) solved(e); else missed(e);
      }).catch(function (x) { fail(x.message); });
    };
    $("#run").onclick = function () { goPy(false); }; $("#check").onclick = function () { goPy(true); };
  };

  function mistakes() {
    return Object.keys(S.tries).filter(function (k) { return !S.ex[k] && EXBY[k]; }).map(function (k) { return EXBY[k]; });
  }
  views.mistakes = function () {
    var list = mistakes(), h = header("Review my mistakes", "#/home");
    if (!list.length) return h + '<div class="card muted">Nothing to review - every exercise you tried is solved. 🎉</div>';
    h += '<div class="card muted">Exercises you checked but have not solved yet. Try again with the hints.</div>';
    list.forEach(function (e) { var k = e.kind + ":" + e.id; h += '<a class="card trow" href="#/ex/' + e.kind + "/" + e.id + '"><span class="num tried">' + S.tries[k] + '</span><div><span class="tag">' + KINDNAME[e.kind] + "</span> " + esc(e.q) + "</div></a>"; });
    return h;
  };

  views.play = function (kind) {
    kind = EX[kind] ? kind : "sql";
    var h = header(KINDNAME[kind] + " playground", "#/practice/" + kind);
    if (kind === "sql") h += '<div class="card muted">Tables: customers, products, orders, order_items, ab_test and the view sales. Tap 📈 Chart under a result to draw it.</div>' + kbd("sql") + editor("code", localStorage.getItem("play-sql") || "SELECT region, ROUND(SUM(revenue)) AS revenue\nFROM sales\nWHERE status = 'Completed'\nGROUP BY region\nORDER BY revenue DESC;", 9);
    if (kind === "py") h += '<div class="card muted">Ready: pd, np, sales, orders, customers, products, done, ab_test. Use print().</div>' + kbd("py") + editor("code", localStorage.getItem("play-py") || "print(done.groupby('category')['revenue'].sum().round(0))", 9);
    if (kind === "xl") h += sheetHTML() + kbd("xl") + '<input id="code" class="code formula" value="' + esc(localStorage.getItem("play-xl") || "=SUMIFS(F2:F6,B2:B6,\"North\")") + '" autocapitalize="off" spellcheck="false" />';
    return h + '<div class="row"><button class="btn" id="run">▶ Run</button></div><div id="out"></div>';
  };
  views.play.after = function (kind) {
    kind = EX[kind] ? kind : "sql";
    var out = $("#out");
    $("#run").onclick = function () {
      var code = $("#code").value; localStorage.setItem("play-" + kind, code);
      if (kind === "xl") { var r = Engine.evalFormula(code); out.innerHTML = r.error ? '<div class="err">' + esc(r.error) + "</div>" : '<div class="result">= ' + esc(Engine.show(r.value)) + "</div>"; return; }
      if (kind === "sql") { out.innerHTML = '<div class="muted">Loading SQL engine…</div>'; getDB().then(function (db) { try { var r = runSQL(db, code); out.innerHTML = tableHTML(r.columns, r.values, 200); } catch (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; } }).catch(function (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; }); return; }
      out.innerHTML = '<div class="muted">Loading Python…</div>';
      getPy(function (m) { out.innerHTML = '<div class="muted">' + esc(m) + "</div>"; }).then(function (py) { var r = JSON.parse(pyCall(py, "_exec", code)); out.innerHTML = '<pre class="pre out">' + esc(r.out || "(no output)") + "</pre>" + (r.err ? '<div class="err">' + esc(r.err) + "</div>" : ""); }).catch(function (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; });
    };
  };

  function pickScreen(title, base) {
    var h = header(title) + '<a class="card arow" href="#/' + base + '/all"><span class="big">🌐</span><div><b>All topics (mixed)</b></div></a>';
    AREAS.forEach(function (a) {
      var n = base === "quiz" ? QUIZ.filter(function (q) { return q[0] === a[0]; }).length : T.filter(function (t) { return t.area === a[0]; }).length;
      h += '<a class="card arow" href="#/' + base + "/" + a[0] + '"><span class="big">' + a[2] + "</span><div><b>" + esc(a[1]) + '</b><div class="muted">' + n + (base === "quiz" ? " questions" : " cards") + (base === "quiz" && S.quiz[a[0]] != null ? " · Best: " + S.quiz[a[0]] + "%" : "") + "</div></div></a>";
    });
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
      if (!QS.saved) { QS.saved = 1; if (S.quiz[a] == null || pct > S.quiz[a]) S.quiz[a] = pct; activity(); save(); if (pct >= 80) setTimeout(confetti, 150); }
      return header("Quiz result", back) + '<div class="card hero center">' + ring(QS.score / QS.qs.length, QS.score + " / " + QS.qs.length) + "<h2>" + (pct >= 80 ? "Excellent! 🎉" : pct >= 50 ? "Good - keep going" : "Keep practising") + '</h2><button class="btn" id="again">Try another set</button></div>';
    }
    var q = QS.qs[QS.i];
    var h = header("Quiz · " + (a === "all" ? "All topics" : AREA[a] ? AREA[a].name : a), back) + '<div class="muted">Question ' + (QS.i + 1) + " of " + QS.qs.length + " · Score " + QS.score + "</div>" + bar(QS.i / QS.qs.length);
    h += '<div class="card"><h2 class="q">' + esc(q[1]) + "</h2>" + q[2].map(function (o, k) { return '<button class="opt" data-k="' + k + '">' + esc(o) + "</button>"; }).join("") + '<div id="expl"></div></div>';
    return h;
  };
  views.quiz.after = function () {
    var again = $("#again"); if (again) { again.onclick = function () { QS.fresh = true; route(); QS.fresh = false; }; return; }
    if (!QS || !QS.qs.length) return;
    var q = QS.qs[QS.i];
    Array.prototype.forEach.call(document.querySelectorAll(".opt"), function (b) {
      b.onclick = function () {
        if (QS.answered) return; QS.answered = true;
        var k = +b.dataset.k, ok = k === q[3]; if (ok) QS.score++;
        document.querySelectorAll(".opt").item(q[3]).classList.add("right"); if (!ok) b.classList.add("wrong");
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
    if (CS.i >= CS.list.length) { CS = null; setTimeout(confetti, 150); return header("Flashcards", back) + '<div class="card hero"><h2>Deck done! 🎉</h2><a class="btn" href="#/cards/' + a + '">New deck</a></div>'; }
    var t = CS.list[CS.i];
    var h = header("Flashcards", back) + '<div class="muted">Card ' + (CS.i + 1) + " of " + CS.list.length + " · box " + (S.cards[t.id] || 0) + "/5</div>" + bar(CS.i / CS.list.length);
    h += '<div class="card flash' + (CS.flip ? " back" : "") + '" id="flash">' + (CS.flip ? "<b>" + esc(t.title) + "</b><p>" + fmt(t.what) + '</p><p class="muted">' + fmt(t.why) + "</p>" : "<h2>" + esc(t.title) + '</h2><div class="muted">Tap to reveal</div>') + "</div>";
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
    var h = header("Interview practice") + '<div class="card muted">' + INTERVIEW.length + ' questions. Say your answer out loud first, then tap to compare.</div><button class="btn wide" id="rnd">🎲 Random question</button><div id="rq"></div>';
    shuffle(INTERVIEW).forEach(function (q) { h += '<details class="card"><summary><span class="tag">' + esc(AREA[q[0]] ? AREA[q[0]].name : q[0]) + "</span> " + esc(q[1]) + '</summary><p class="good">' + esc(q[2]) + "</p></details>"; });
    return h;
  };
  views.interview.after = function () {
    $("#rnd").onclick = function () { var q = INTERVIEW[Math.floor(Math.random() * INTERVIEW.length)]; $("#rq").innerHTML = '<details class="card"><summary>' + esc(q[1]) + '</summary><p class="good">' + esc(q[2]) + '</p></details><div class="muted center">Think first, then tap the question to see the answer.</div>'; };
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
      d.topics.forEach(function (id) { var t = TBY[id]; if (t) h += '<a class="exrow" href="#/topic/' + id + '">' + (S.learned[id] ? "✅ " : "📘 ") + esc(t.title) + "</a>"; });
      var exs = [].concat(EX.sql, EX.py, EX.xl).filter(function (e) { return d.topics.indexOf(e.topic) >= 0; });
      if (exs.length) { h += "<h3>Practise</h3>"; exs.forEach(function (e) { h += '<a class="exrow" href="#/ex/' + e.kind + "/" + e.id + '">' + (S.ex[e.kind + ":" + e.id] ? "✅ " : "✏️ ") + '<span class="tag">' + KINDNAME[e.kind] + "</span> " + esc(e.q) + "</a>"; }); }
      if (d.kind === "review") h += '<div class="row"><a class="btn small" href="#/quiz/all">Mixed quiz</a><a class="btn small ghost" href="#/cards/all">Flashcards</a><a class="btn small ghost" href="#/mistakes">My mistakes</a></div>';
      h += "</div>";
    } else {
      var tasks = d.kind === "project" ? ["Pick a question for BrightMart (e.g. which category and region to invest in).", "Answer it with SQL in the playground.", "Analyse further in the Python playground.", "Sketch a dashboard: KPIs, trend, breakdowns.", "Write Finding - So what - Now what.", "Present it to a friend in 5 minutes."]
        : ["Update your CV with 3 project bullets (action + what + tool + result).", "Write 6 STAR stories from study, work or projects.", "Solve all SQL exercises again without hints.", "Do the Interview screen out loud, timed.", "Shortlist 20 roles; apply to 5 tailored ones.", "Retake every quiz; aim for 80%+ in all areas."];
      h += '<div class="card"><h3>Tasks</h3>' + tasks.map(function (x) { return "<p>▫️ " + esc(x) + "</p>"; }).join("") + "</div>";
    }
    h += '<button class="btn wide ' + (S.days[n] ? "ghost" : "ok") + '" id="dayDone">' + (S.days[n] ? "✓ Day complete (tap to undo)" : "Mark day complete") + "</button>";
    return h;
  };
  views.day.after = function (n) { if (!$("#dayDone")) return; $("#dayDone").onclick = function () { if (S.days[n]) delete S.days[n]; else { S.days[n] = 1; activity(); toast("Great work!"); confetti(); } save(); route(); }; };

  views.me = function () {
    var h = header("Progress");
    var ex = { sql: 0, py: 0, xl: 0 }; Object.keys(S.ex).forEach(function (k) { if (EXBY[k]) ex[k.split(":").shift()]++; });
    h += '<div class="grid2"><div class="card stat"><b>🔥 ' + (S.streak.n || 0) + '</b><span>day streak</span></div><div class="card stat"><b>' + Object.keys(S.days).length + '/90</b><span>plan days</span></div></div>';
    h += '<div class="card"><h3>Activity - last 5 weeks</h3>' + heatmap() + "</div>";
    h += '<div class="card"><h3>Exercises</h3>' + ["sql", "py", "xl"].map(function (k) { return '<div class="prow"><span class="pline"><span>' + KINDNAME[k] + '</span><span class="muted">' + ex[k] + "/" + EX[k].length + "</span></span>" + bar(ex[k] / EX[k].length) + "</div>"; }).join("") + '<a class="btn small ghost" href="#/mistakes">Review my mistakes (' + mistakes().length + ")</a></div>";
    h += '<div class="card"><h3>Quiz best scores</h3>' + AREAS.map(function (a) { var v = S.quiz[a[0]]; return '<div class="prow"><span class="pline"><span>' + a[2] + " " + esc(a[1]) + '</span><span class="muted">' + (v == null ? "–" : v + "%") + "</span></span>" + bar((v || 0) / 100) + "</div>"; }).join("") + "</div>";
    h += '<div class="card"><h3>Appearance</h3><div class="row"><button class="btn small ghost" id="theme">Switch dark / light</button></div><div class="muted">Text size</div><div class="row">' + [["s", "A-"], ["m", "A"], ["l", "A+"], ["xl", "A++"]].map(function (f) { return '<button class="btn small ' + ((S.font || "m") === f[0] ? "" : "ghost") + '" data-font="' + f[0] + '">' + f[1] + "</button>"; }).join("") + "</div></div>";
    h += '<div class="card"><h3>Backup</h3><div class="muted">Your progress is saved on this phone only. Back it up before clearing browser data.</div><div class="row"><button class="btn small" id="exp">Copy backup code</button><button class="btn small ghost" id="imp">Restore</button></div><textarea id="bk" class="code" rows="3" placeholder="Paste a backup code here, then tap Restore"></textarea></div>';
    h += '<div class="card"><h3>Offline use</h3><div class="muted">Open each playground once while online - after that SQL, Python and Excel practice work offline.</div></div>';
    return h + '<button class="btn wide bad" id="reset">Reset all progress</button>';
  };
  views.me.after = function () {
    $("#exp").onclick = function () { var code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); $("#bk").value = code; if (navigator.clipboard) navigator.clipboard.writeText(code).then(function () { toast("Backup code copied"); }); };
    $("#imp").onclick = function () { try { S = JSON.parse(decodeURIComponent(escape(atob($("#bk").value.trim())))); KEYS.forEach(function (k) { S[k] = S[k] || {}; }); save(); toast("Progress restored"); route(); } catch (e) { toast("That backup code is not valid"); } };
    $("#theme").onclick = function () { S.theme = S.theme === "light" ? "dark" : "light"; save(); applyTheme(); };
    Array.prototype.forEach.call(document.querySelectorAll("[data-font]"), function (b) { b.onclick = function () { S.font = b.getAttribute("data-font"); save(); applyTheme(); route(); }; });
    $("#reset").onclick = function () { if (confirm("Delete all progress on this phone?")) { localStorage.removeItem(KEY); location.reload(); } };
  };

  /* ---------------- router ---------------- */
  function applyTheme() {
    document.documentElement.dataset.theme = S.theme || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    document.documentElement.style.fontSize = { s: "14px", m: "16px", l: "18px", xl: "20px" }[S.font || "m"];
  }
  var TABS = { home: "home", plan: "home", day: "home", mistakes: "home", learn: "learn", area: "learn", topic: "learn", practice: "practice", ex: "practice", play: "practice", quizpick: "quiz", quiz: "quiz", cardpick: "quiz", cards: "quiz", interview: "quiz", me: "me" };
  function route() {
    var h = location.hash || "#/home", path = h.split("?").shift().replace(/^#\//, "").split("/"), q = parseQ(h);
    var name = path.length ? path.shift() : "home", arg = path.shift(), arg2 = path.shift();
    if (!views.hasOwnProperty(name)) { if (/^r\d/.test(name)) return; name = "home"; }
    if (name === "practice" && !arg) arg = "sql";
    var v = views[name];
    main.innerHTML = name === "practice" ? v.call(null, arg, q) : v.call(null, arg, arg2);
    main.classList.remove("fade"); void main.offsetWidth; main.classList.add("fade");
    if (v.after) v.after.call(null, arg, arg2);
    if (name === "topic" && TBY[arg]) { S.last = { h: h, t: "Lesson: " + TBY[arg].title }; save(); }
    if (name === "ex" && EXBY[arg + ":" + arg2]) { S.last = { h: h, t: KINDNAME[arg] + ": " + EXBY[arg + ":" + arg2].q }; save(); }
    Array.prototype.forEach.call(document.querySelectorAll("nav a"), function (a) { a.classList.toggle("on", a.dataset.tab === TABS[name]); });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  applyTheme(); route();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function () {});
})();
