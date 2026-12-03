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
  function hl(code, lang) {
    lang = langOf(lang); code = String(code || "");
    var re = /('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|--[^\n]*|#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_][A-Za-z0-9_.]*)/g, out = "", last = 0, m;
    while ((m = re.exec(code))) {
      var t = m.shift(), start = re.lastIndex - t.length, c = "";
      if (t.charAt(0) === "#" && lang !== "python") { out += esc(code.slice(last, start + 1)); last = start + 1; re.lastIndex = start + 1; continue; }
      out += esc(code.slice(last, start)); last = re.lastIndex;
      if (t.charAt(0) === "'" || t.charAt(0) === '"') c = "hs";
      else if ((t.indexOf("--") === 0 && lang === "sql") || (t.charAt(0) === "#" && lang === "python")) c = "hc";
      else if (/^\d/.test(t)) c = "hn";
      else if (lang === "python" ? KWSET.python[t] : KWSET[lang][t.toUpperCase()]) c = "hk";
      else if (code.charAt(last) === "(") c = "hf";
      out += c ? '<span class="' + c + '">' + esc(t) + "</span>" : esc(t);
    }
    return out + esc(code.slice(last));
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
  var S = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; 
