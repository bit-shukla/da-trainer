/* round9b.js - Data Analyst Trainer, Round 9 part 2: timed mock interview with a score report,
   weekly progress report, listen to lessons (text to speech), plain-English explanations for SQL
   and Python errors. Load AFTER round9a.js. */
(function () {
  "use strict";
  var main = document.getElementById("main");
  if (!main || !window.DAT9 || !window.DAT8 || !window.DAT7) return;
  var D = window.DAT7, E = window.DAT8, N = window.DAT9, V = N.V, R = N.R, esc = D.esc, header = D.header, bar = D.bar, toast = D.toast;
  var TBY = E.TBY, AREA = E.AREA, ORDER = E.ORDER, areaOf = E.areaOf;
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function dstr(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a.at(i); a.splice(i, 1, a.at(j)); a.splice(j, 1, t); } return a; }
  var T100 = typeof TOP100 !== "undefined" ? TOP100 : [], QZ = typeof QUIZ !== "undefined" ? QUIZ : [], SX = typeof SQL_EX !== "undefined" ? SQL_EX : [];

  /* ============================================================ MOCK INTERVIEW */
  var STAR = ["Tell me about a time you found an error in data that others had missed.", "Describe a time you had to explain a complex analysis to a non-technical stakeholder.", "Tell me about a time you automated a manual process.", "Describe a disagreement with a stakeholder about numbers and how you resolved it.", "Tell me about a time you had to deliver under a tight deadline.", "Describe a project you are proud of and its business impact."];
  var STARCK = ["I described the situation and context", "I said what MY task was", "I explained the actions I took (tools, steps)", "I gave a result with a number", "I said what I learned or would do differently"];
  var SIZES = { 15: { sql: 1, mcq: 4, card: 2, star: 0 }, 30: { sql: 3, mcq: 6, card: 3, star: 1 }, 45: { sql: 4, mcq: 9, card: 4, star: 2 } };
  var MK = null, timer = null;
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function buildMock(len, focus) {
    var s = SIZES[len], qs = [], nsql = focus === "sql" ? s.sql * 2 : focus === "bi" ? Math.max(1, s.sql - 1) : s.sql;
    var biA = ["pbi", "viz", "tab"];
    shuffle(SX).slice(0, nsql).forEach(function (r) { qs.push({ t: "sql", area: "sql", q: r.at(2), sol: r.at(3), ord: !!r.at(4), topic: r.at(1), mins: 4 }); });
    var mq = QZ.filter(function (q) { return focus === "bi" ? biA.indexOf(q.at(0)) >= 0 : focus === "sql" ? q.at(0) === "sql" || Math.random() < 0.4 : true; });
    shuffle(mq).slice(0, s.mcq).forEach(function (q) { qs.push({ t: "mcq", area: q.at(0), q: q.at(1), opts: q.at(2), ans: q.at(3), why: q.at(4) || "" }); });
    var cq = T100.filter(function (c) { return focus === "bi" ? biA.indexOf(c.at(0)) >= 0 : focus === "sql" ? c.at(0) === "sql" : true; });
    shuffle(cq).slice(0, s.card).forEach(function (c) { qs.push({ t: "card", area: c.at(0), q: c.at(3), a: c.at(4), title: c.at(1), lesson: c.at(5) }); });
    shuffle(STAR).slice(0, s.star).forEach(function (q) { qs.push({ t: "star", area: "car", q: q }); });
    var order = { mcq: 0, sql: 1, card: 2, star: 3 };
    qs.sort(function (a, b) { return order[a.t] - order[b.t]; });
    return { len: len, focus: focus, qs: qs, i: 0, left: len * 60, score: [], started: Date.now(), done: false };
  }
  function fmt(s) { s = Math.max(0, s); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  V.mock = function (a) {
    if (a === "history") return mockHistory();
    if (!MK) {
      var h = header("Mock interview", "#/home");
      h += '<div class="card hero"><h2>🎤 Timed mock interview</h2><p>A realistic mix: concept questions, live SQL checked on the data, interview cards you answer out loud, and behavioural (STAR) questions. You get a score report by area at the end.</p></div>';
      h += '<div class="card"><h3>Length</h3><div class="r9chips">' + [15, 30, 45].map(function (m) { return '<button type="button" class="r9chip' + (m === 30 ? " on" : "") + '" data-len="' + m + '">' + m + " min</button>"; }).join("") + '</div><h3>Focus</h3><div class="r9chips"><button type="button" class="r9chip on" data-f="mixed">Mixed (data analyst)</button><button type="button" class="r9chip" data-f="sql">SQL-heavy</button><button type="button" class="r9chip" data-f="bi">BI-heavy (Power BI, viz)</button></div></div>';
      h += '<button class="btn wide ok" id="r9mstart">Start interview</button><a class="btn wide ghost" href="#/r9/mock/history">📈 Past results (' + R.mocks.length + ")</a>";
      return h;
    }
    if (MK.done) return mockResult();
    var q = MK.qs.at(MK.i), h2 = header("Mock interview", "#/r9/mock");
    h2 += '<div class="r9mbar"><span>Question ' + (MK.i + 1) + " of " + MK.qs.length + '</span><span class="r9tm" id="r9tm">' + fmt(MK.left) + "</span></div>" + bar(MK.i / MK.qs.length);
    h2 += '<div class="card"><span class="r9tag">' + ({ mcq: "Concept", sql: "Live SQL", card: "Explain out loud", star: "Behavioural (STAR)" })[q.t] + " · " + esc(AREA[q.area] ? AREA[q.area].name : q.area) + '</span><h2 class="q">' + esc(q.q) + "</h2>";
    if (q.t === "mcq") h2 += q.opts.map(function (o, k) { return '<button class="opt" data-k="' + k + '">' + esc(o) + "</button>"; }).join("");
    if (q.t === "sql") h2 += '<details><summary class="muted">Tables</summary><pre class="pre">customers, products, orders, order_items, sales (view), ab_test, recon_policy, recon_gl, claims, employees</pre></details><textarea id="r9msql" class="code" rows="6" spellcheck="false" autocapitalize="off">SELECT </textarea><div class="row"><button class="btn" id="r9mrun">▶ Run</button><button class="btn ok" id="r9msub">Submit answer</button><button class="btn ghost" id="r9mskip">Skip</button></div><div id="r9mout"></div>';
    if (q.t === "card") h2 += '<p class="muted">Answer out loud (aim for 60 seconds), then reveal the model answer and score yourself honestly.</p><button class="btn" id="r9mrev">Reveal model answer</button><div id="r9mans" class="hide"><div class="r8mini tip">' + esc(q.a) + '</div><div class="r9chips"><button type="button" class="r9chip" data-sc="0">Missed it</button><button type="button" class="r9chip" data-sc="0.5">Partly</button><button type="button" class="r9chip" data-sc="1">Nailed it</button></div></div>';
    if (q.t === "star") h2 += '<p class="muted">Answer out loud in about 2 minutes, then tick what your answer covered.</p>' + STARCK.map(function (c, k) { return '<label class="r9lab"><input type="checkbox" class="r9stk" data-k="' + k + '"> ' + esc(c) + "</label>"; }).join("") + '<button class="btn ok" id="r9mstar">Done</button>';
    return h2 + '<div id="r9mfb"></div></div>';
  };
  function nextQ(score) {
    var q = MK.qs.at(MK.i); MK.score.push({ t: q.t, area: q.area, s: score, q: q.q, extra: q.t === "mcq" ? q.opts.at(q.ans) : q.t === "sql" ? q.sol : q.t === "card" ? q.a : "" });
    MK.i++; if (MK.i >= MK.qs.length) finish(); else N.render();
  }
  function finish() {
    stopTimer(); MK.done = true;
    var tot = MK.score.reduce(function (s, x) { return s + x.s; }, 0), by = {};
    MK.score.forEach(function (x) { var b = by[x.area] = by[x.area] || { s: 0, n: 0 }; b.s += x.s; b.n++; });
    MK.result = { date: today(), len: MK.len, focus: MK.focus, pct: Math.round(100 * tot / Math.max(1, MK.qs.length)), by: by, mins: Math.round((Date.now() - MK.started) / 60000) };
    R.mocks.push(MK.result); N.save(); if (MK.result.pct >= 75) D.confetti(); N.render();
  }
  function mockResult() {
    var r = MK.result, h = header("Mock interview result", "#/r9/mock");
    h += '<div class="card hero center"><h2>' + r.pct + '%</h2><p>' + (r.pct >= 80 ? "Interview-ready on this mix 🎉" : r.pct >= 60 ? "Good - fix the gaps below" : "Keep practising the weak areas below") + '</p><div class="muted">' + MK.score.length + " questions answered · " + r.mins + " min used</div></div>";
    h += '<div class="card"><h3>By area</h3>' + Object.keys(r.by).map(function (a) { var b = r.by[a], p = b.s / b.n; return '<div class="pline"><span>' + (AREA[a] ? AREA[a].icon + " " + esc(AREA[a].name) : a) + '</span><span class="muted">' + Math.round(p * 100) + "%</span></div>" + bar(p); }).join("") + "</div>";
    h += '<div class="card"><h3>Review</h3>' + MK.score.map(function (x) { return '<details class="r9rv"><summary>' + (x.s >= 1 ? "✅" : x.s > 0 ? "🟡" : "❌") + " " + esc(x.q) + "</summary>" + (x.extra ? '<pre class="pre">' + esc(x.extra) + "</pre>" : "") + "</details>"; }).join("") + "</div>";
    return h + '<div class="row"><button class="btn" id="r9magain">New mock interview</button><a class="btn ghost" href="#/r9/mock/history">📈 History</a></div>';
  }
  function mockHistory() {
    var h = header("Mock interview history", "#/r9/mock");
    if (!R.mocks.length) return h + '<div class="card muted">No mock interviews yet.</div>';
    var w = 340, hh = 120, pts = R.mocks.slice(-20), step = pts.length > 1 ? (w - 40) / (pts.length - 1) : 0;
    var line = pts.map(function (m, i) { return (20 + i * step).toFixed(1) + "," + (hh - 10 - m.pct / 100 * (hh - 20)).toFixed(1); }).join(" ");
    h += '<div class="card"><svg viewBox="0 0 ' + w + " " + hh + '" class="r9spark"><line x1="20" x2="' + (w - 20) + '" y1="' + (hh - 10 - 0.8 * (hh - 20)) + '" y2="' + (hh - 10 - 0.8 * (hh - 20)) + '" class="r9tgt"/><polyline points="' + line + '" class="r9ln"/>' + pts.map(function (m, i) { return '<circle cx="' + (20 + i * step).toFixed(1) + '" cy="' + (hh - 10 - m.pct / 100 * (hh - 20)).toFixed(1) + '" r="3.5" class="r9pt"/>'; }).join("") + '</svg><div class="muted">Dashed line = 80% target</div></div>';
    R.mocks.slice().reverse().forEach(function (m) { h += '<div class="card pline"><span>' + esc(m.date) + " · " + m.len + " min · " + esc(m.focus) + "</span><b>" + m.pct + "%</b></div>"; });
    return h;
  }
  V.mock.after = function (a) {
    if (a === "history") return;
    if (!MK) {
      var len = 30, focus = "mixed";
      all("[data-len]").forEach(function (b) { b.onclick = function () { len = +b.getAttribute("data-len"); all("[data-len]").forEach(function (x) { x.classList.toggle("on", x === b); }); }; });
      all("[data-f]").forEach(function (b) { b.onclick = function () { focus = b.getAttribute("data-f"); all("[data-f]").forEach(function (x) { x.classList.toggle("on", x === b); }); }; });
      $("#r9mstart").onclick = function () { MK = buildMock(len, focus); stopTimer(); timer = setInterval(function () { if (!MK || MK.done) return stopTimer(); MK.left--; var t = $("#r9tm"); if (t) { t.textContent = fmt(MK.left); t.classList.toggle("low", MK.left < 120); } if (MK.left <= 0) { toast("Time is up"); finish(); } }, 1000); N.render(); };
      return;
    }
    var ag = $("#r9magain"); if (ag) { ag.onclick = function () { MK = null; N.render(); }; return; }
    if (MK.done) return;
    var q = MK.qs.at(MK.i);
    all(".opt").forEach(function (b) { b.onclick = function () { if (b.disabled) return; all(".opt").forEach(function (x) { x.disabled = true; }); var k = +b.getAttribute("data-k"); all(".opt").at(q.ans).classList.add("right"); if (k !== q.ans) b.classList.add("wrong"); setTimeout(function () { nextQ(k === q.ans ? 1 : 0); }, 700); }; });
    var run = $("#r9mrun");
    if (run) {
      run.onclick = function () { D.getDB().then(function (db) { try { $("#r9mout").innerHTML = D.tableHTML(D.runSQL(db, $("#r9msql").value), 10); } catch (e) { $("#r9mout").innerHTML = '<div class="err">' + esc(e.message) + "</div>"; } }); };
      $("#r9msub").onclick = function () { D.getDB().then(function (db) { var ok = false; try { var m = D.runSQL(db, $("#r9msql").value), x = D.runSQL(db, q.sol); ok = D.normRows(m, q.ord) === D.normRows(x, q.ord); } catch (e) { ok = false; } $("#r9mfb").innerHTML = '<div class="' + (ok ? "good" : "err") + '">' + (ok ? "Correct" : "Not matching the expected result") + "</div>"; setTimeout(function () { nextQ(ok ? 1 : 0); }, 700); }); };
      $("#r9mskip").onclick = function () { nextQ(0); };
    }
    var rv = $("#r9mrev"); if (rv) rv.onclick = function () { $("#r9mans").classList.remove("hide"); rv.remove(); };
    all("[data-sc]").forEach(function (b) { b.onclick = function () { nextQ(+b.getAttribute("data-sc")); }; });
    var st = $("#r9mstar"); if (st) st.onclick = function () { nextQ(all(".r9stk").filter(function (c) { return c.checked; }).length / STARCK.length); };
  };
  window.addEventListener("hashchange", function () { if ((location.hash || "").indexOf("#/r9/mock") !== 0) stopTimer(); });

  /* ============================================================ WEEKLY REPORT */
  function snapshot() {
    var L = E.learned(), S = load("dat-progress-v1"), by = {};
    TOPICS.forEach(function (t) { if (L[t.at(0)]) { var a = areaOf(t.at(0)); by[a] = (by[a] || 0) + 1; } });
    return { date: today(), learned: Object.keys(L).filter(function (k) { return TBY[k]; }).length, by: by, ex: Object.keys(S.ex || {}).length, labs: (D.labs || []).filter(function (l) { return D.labDone && D.labDone(l.id); }).length, lap: Object.keys(R.lap).length, cards: Object.keys((E.R && E.R.srs) || {}).length, mocks: R.mocks.length };
  }
  function takeSnap() { var last = R.snaps.at(-1); if (!last || (new Date(today()) - new Date(last.date)) / 864e5 >= 7) { R.snaps.push(snapshot()); R.snaps = R.snaps.slice(-26); N.save(); } }
  V.report = function () {
    takeSnap();
    var now = snapshot(), base = R.snaps.filter(function (s) { return (new Date(today()) - new Date(s.date)) / 864e5 >= 6; }).at(-1) || R.snaps.at(0) || now;
    var S = load("dat-progress-v1"), log = S.log || {}, act = 0, cnt = 0, days = [];
    for (var i = 6; i >= 0; i--) { var d = new Date(Date.now() - i * 864e5), k = dstr(d), v = log[k] || 0; if (v) act++; cnt += v; days.push([k.slice(5), v]); }
    var p = N.active(), h = header("Weekly report", "#/home");
    h += '<div class="card hero"><div class="muted">' + esc(base.date) + " → " + esc(now.date) + '</div><h2>Active on ' + act + ' of the last 7 days</h2><div class="r9week">' + days.map(function (x) { return '<div><span class="r9bar" style="height:' + Math.min(60, 6 + x.at(1) * 4) + 'px"></span><small>' + x.at(0) + "</small></div>"; }).join("") + "</div></div>";
    var rows = [["📘 Lessons learned", now.learned, base.learned], ["✏️ Exercises solved", now.ex, base.ex], ["🧪 Laptop labs done", now.labs, base.labs], ["💻 Laptop topic tasks", now.lap, base.lap], ["⭐ Revision cards studied", now.cards, base.cards], ["🎤 Mock interviews", now.mocks, base.mocks]];
    h += '<div class="card"><h3>Progress since ' + esc(base.date) + "</h3>" + rows.map(function (r) { var dlt = r.at(1) - r.at(2); return '<div class="pline r9rr"><span>' + r.at(0) + "</span><span><b>" + r.at(1) + '</b> <span class="' + (dlt > 0 ? "r9up" : "muted") + '">' + (dlt > 0 ? "+" + dlt : "±0") + "</span></span></div>"; }).join("") + "</div>";
    if (p) {
      var pd = N.dayOf(p), pr = N.prog(p), behind = p.items.filter(function (it) { return it.day < pd && !N.itemDone(it, p); }).length;
      var nextW = p.items.filter(function (it) { return it.day >= pd && it.day < pd + 7 && !N.itemDone(it, p); });
      h += '<div class="card"><h3>📅 ' + esc(p.name) + "</h3>" + bar(pr.pct) + '<p class="muted">Day ' + pd + " of " + p.days + " · " + pr.done + "/" + pr.total + " items · " + (behind ? "<b>" + behind + " items behind</b> - catch up on the Today screen or create a new plan with more days" : "on track 👍") + "</p><b>Next 7 days (" + nextW.length + " items)</b>" + nextW.slice(0, 10).map(function (it) { return '<a class="r9lt" href="' + N.itemLink(it) + '"><span class="r9ti">' + N.TICON[it.t] + "</span><span>Day " + it.day + ": " + esc(it.title) + "</span></a>"; }).join("") + "</div>";
    }
    var areas = (p ? p.areas : ORDER).map(function (a) { var tot = TOPICS.filter(function (t) { return areaOf(t.at(0)) === a; }).length; return [a, tot ? (now.by[a] || 0) / tot : 0, (now.by[a] || 0) - (base.by[a] || 0)]; });
    var weak = areas.slice().sort(function (x, y) { return x.at(1) - y.at(1); }).slice(0, 3), grew = areas.filter(function (x) { return x.at(2) > 0; }).sort(function (x, y) { return y.at(2) - x.at(2); });
    h += '<div class="card"><h3>Areas</h3>' + areas.map(function (x) { return '<div class="pline"><span>' + AREA[x.at(0)].icon + " " + esc(AREA[x.at(0)].name) + '</span><span class="muted">' + Math.round(x.at(1) * 100) + "%" + (x.at(2) > 0 ? ' <span class="r9up">+' + x.at(2) + "</span>" : "") + "</span></div>" + bar(x.at(1)); }).join("") + "</div>";
    var lastMock = R.mocks.at(-1);
    var tips = [];
    if (act < 4) tips.push("Aim for at least 4 active days - short daily sessions beat one long one.");
    weak.forEach(function (x) { tips.push("Strengthen " + AREA[x.at(0)].name + " (" + Math.round(x.at(1) * 100) + "%): open it in the Course map and do the next 3 topics."); });
    if (!lastMock || (new Date(today()) - new Date(lastMock.date)) / 864e5 > 10) tips.push("Take a 30-minute mock interview this week.");
    else if (lastMock.pct < 80) tips.push("Last mock score " + lastMock.pct + "% - review the missed questions and retake it.");
    h += '<div class="card tip"><h3>Focus for next week</h3>' + tips.map(function (t) { return "<p>• " + esc(t) + "</p>"; }).join("") + "</div>";
    h += '<button class="btn wide ghost" id="r9copy">📋 Copy report as text</button>';
    V.report.text = "Weekly report " + now.date + "\nActive days: " + act + "/7\n" + rows.map(function (r) { return r.at(0).replace(/^\S+\s/, "") + ": " + r.at(1) + " (+" + Math.max(0, r.at(1) - r.at(2)) + ")"; }).join("\n") + (grew.length ? "\nGrew in: " + grew.map(function (x) { return AREA[x.at(0)].name; }).join(", ") : "") + "\nFocus: " + tips.join(" ");
    return h;
  };
  V.report.after = function () { $("#r9copy").onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(V.report.text).then(function () { toast("Report copied"); }); }; };

  /* ============================================================ LISTEN TO LESSON */
  var speaking = false;
  function stopSpeak() { if (window.speechSynthesis) speechSynthesis.cancel(); speaking = false; var b = $("#r9say"); if (b) b.textContent = "🔊 Listen"; }
  function speak(text) {
    if (!window.speechSynthesis) { toast("Text to speech is not supported here"); return; }
    stopSpeak();
    var parts = text.match(/[^.!?]+[.!?]*/g) || [text], voices = speechSynthesis.getVoices(), v = voices.filter(function (x) { return /en-IN/i.test(x.lang); }).at(0) || voices.filter(function (x) { return /en-GB|en-US/i.test(x.lang); }).at(0);
    speaking = true;
    parts.forEach(function (p, i) { var u = new SpeechSynthesisUtterance(p.trim()); if (v) u.voice = v; u.rate = 1; if (i === parts.length - 1) u.onend = function () { stopSpeak(); }; speechSynthesis.speak(u); });
  }
  function lessonText(id) {
    var t = TBY[id], out = [t.at(1) + ".", "What it is. " + t.at(2), "Why we use it. " + t.at(3)];
    if (t.at(4)) out.push("When to use it. " + t.at(4)); if (t.at(7)) out.push("Common mistake. " + t.at(7)); if (t.at(8)) out.push("Tip. " + t.at(8));
    var di = E.DEEP[id]; if (di !== undefined && typeof DEEP8 !== "undefined") { var d = DEEP8.at(di); out.push("Deep dive. " + d.at(2).split("|").join(". ")); out.push("Key takeaways. " + d.at(7).split("|").join(". ")); }
    return out.join(" ");
  }
  function patchListen() {
    var h = location.hash || ""; if (h.indexOf("#/topic/") !== 0 || main.querySelector("#r9say")) return;
    var id = h.replace("#/topic/", "").split("?").shift(); if (!TBY[id]) return;
    var host = main.querySelector(".r8tb"); if (!host) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "btn small ghost"; b.id = "r9say"; b.textContent = "🔊 Listen";
    b.onclick = function () { if (speaking) stopSpeak(); else { speak(lessonText(id)); b.textContent = "⏹ Stop"; } };
    host.insertBefore(b, host.firstChild);
  }
  window.addEventListener("hashchange", stopSpeak);

  /* ============================================================ PLAIN-ENGLISH ERRORS */
  var TABLES = "customers, products, orders, order_items, sales, ab_test, recon_policy, recon_gl, claims, employees";
  var RULES = [
    [/no such column: ([\w.]+)/i, function (m) { return "The column \u201c" + m.at(1) + "\u201d is not in the table(s) you are querying. Check the spelling, the table alias (for example o.status) and that you joined the table that has this column."; }],
    [/no such table: ([\w.]+)/i, function (m) { return "There is no table called \u201c" + m.at(1) + "\u201d. Available tables: " + TABLES + "."; }],
    [/ambiguous column name: ([\w.]+)/i, function (m) { return "\u201c" + m.at(1) + "\u201d exists in more than one joined table. Prefix it with the table alias, e.g. c." + m.at(1) + "."; }],
    [/misuse of aggregate/i, function () { return "An aggregate like SUM() or COUNT() is used where it is not allowed - usually in WHERE. Filter groups with HAVING instead, or compute the aggregate in a CTE first."; }],
    [/misuse of window function/i, function () { return "Window functions cannot be used in WHERE or GROUP BY. Calculate them in a CTE or subquery, then filter in the outer query."; }],
    [/near "(.*?)": syntax error/i, function (m) { return "SQL could not understand the query near \u201c" + m.at(1) + "\u201d. Check: commas between columns (and no comma before FROM), quotes around text ('North'), closed brackets, and clause order SELECT > FROM > WHERE > GROUP BY > HAVING > ORDER BY > LIMIT."; }],
    [/incomplete input/i, function () { return "The query ends too early - a bracket, quote or CASE ... END is not closed."; }],
    [/no such function: (\w+)/i, function (m) { return "This database (SQLite) has no " + m.at(1) + "(). Common swaps: YEAR(d) → strftime('%Y', d); DATEDIFF → julianday(b) - julianday(a); CONCAT → a || b; ISNULL → COALESCE; TOP n → LIMIT n."; }],
    [/UNIQUE constraint failed/i, function () { return "You tried to insert a duplicate key. Use INSERT ... ON CONFLICT DO UPDATE (upsert) or remove the duplicate first."; }],
    [/datatype mismatch/i, function () { return "A value has the wrong type for this column - check numbers vs text and CAST if needed."; }],
    [/KeyError: '?([^'\n]+)'?/, function (m) { return "pandas cannot find the column or key \u201c" + m.at(1) + "\u201d. Check spelling and case with df.columns."; }],
    [/NameError: name '(\w+)' is not defined/, function (m) { return "Python does not know \u201c" + m.at(1) + "\u201d. Define it first (or check the spelling); in notebooks, run the earlier cell that creates it."; }],
    [/truth value of a Series is ambiguous/i, function () { return "Use & (and) and | (or) with brackets around each condition in pandas, e.g. df[(df['a'] > 1) & (df['b'] == 'X')]. Python's and/or do not work on columns."; }],
    [/unsupported operand type/i, function () { return "You are combining incompatible types (e.g. text + number). Convert with pd.to_numeric or astype first."; }],
    [/IndentationError|SyntaxError/i, function () { return "Python could not read the code: check indentation (4 spaces), closing brackets and quotes, and colons after if/for/def."; }],
    [/AttributeError: '(\w+)' object has no attribute '(\w+)'/, function (m) { return "A " + m.at(1) + " has no ." + m.at(2) + ". Check the spelling, or whether you have a DataFrame vs a Series (df['col'] returns a Series)."; }]
  ];
  function explainErrors(root) {
    (root.querySelectorAll ? root.querySelectorAll(".err:not([data-r9])") : []).forEach(function (el) {
      el.setAttribute("data-r9", "1");
      var txt = el.textContent || "";
      for (var i = 0; i < RULES.length; i++) { var m = txt.match(RULES.at(i).at(0)); if (m) { var d = document.createElement("div"); d.className = "r9why"; d.textContent = "💡 In plain English: " + RULES.at(i).at(1)(m); el.parentNode.insertBefore(d, el.nextSibling); break; } }
    });
  }
  new MutationObserver(function () { explainErrors(main); patchListen(); }).observe(main, { childList: true, subtree: true });

  /* ============================================================ NAV + HOME + STYLES */
  var nav = document.querySelector("nav"), srch = nav && nav.querySelector(".r8navs");
  if (nav) [["🎤", "Mock interview", "#/r9/mock"], ["📈", "Weekly report", "#/r9/report"]].forEach(function (x) { var l = document.createElement("a"); l.className = "r8nav"; l.href = x.at(2); l.innerHTML = "<span>" + x.at(0) + "</span>" + x.at(1); if (srch) nav.insertBefore(l, srch); else nav.appendChild(l); });
  function homeLinks() {
    var h = location.hash || "#/home"; if (h !== "#/home" && h !== "#/" && h !== "#") return;
    var box = main.querySelector(".r9home"); if (!box || box.querySelector(".r9hl")) return;
    var row = document.createElement("div"); row.className = "row r9hl"; row.innerHTML = '<a class="btn small ghost" href="#/r9/mock">🎤 Mock interview</a><a class="btn small ghost" href="#/r9/report">📈 Weekly report</a>'; box.appendChild(row);
  }
  new MutationObserver(homeLinks).observe(main, { childList: true });
  takeSnap();
  var css = document.createElement("style");
  css.textContent = [
    ".r9mbar{display:flex;justify-content:space-between;align-items:center;margin:8px 0}.r9tm{font:700 1.2rem ui-monospace,monospace;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:4px 10px}.r9tm.low{background:var(--bad);color:#fff}",
    ".r9tag{display:inline-block;font-size:.75rem;font-weight:700;border-radius:8px;padding:2px 8px;background:color-mix(in srgb,var(--brand) 25%,transparent);color:var(--brand)}",
    ".r9rv summary{cursor:pointer;padding:6px 0}.r9spark{width:100%}.r9ln{fill:none;stroke:var(--brand);stroke-width:2.5}.r9pt{fill:var(--brand2)}.r9tgt{stroke:var(--good);stroke-dasharray:4 4}",
    ".r9week{display:flex;gap:8px;align-items:flex-end;height:80px;margin-top:8px}.r9week div{display:flex;flex-direction:column;align-items:center;gap:3px;flex:1}.r9bar{width:100%;max-width:28px;background:rgba(255,255,255,.75);border-radius:5px 5px 0 0}.r9week small{font-size:.65rem;opacity:.85}",
    ".r9rr{padding:7px 0;border-bottom:1px solid var(--line)}.r9up{color:var(--good);font-weight:700}",
    ".r9why{background:color-mix(in srgb,var(--brand2) 16%,var(--card));border-left:3px solid var(--brand2);border-radius:8px;padding:8px 10px;margin:6px 0;font-size:.9rem}"
  ].join("\n");
  document.head.appendChild(css);
  N.render();
})();
