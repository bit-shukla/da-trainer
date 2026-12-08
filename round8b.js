/* round8b.js - Data Analyst Trainer, Round 8 part 2: Interview revision (Top 100 + all mini-topics,
   spaced repetition, area cheat-sheets, saved items), Power BI hub and practice, interactive tools
   (SQL step-through, join visualiser, evaluate formula) and stakeholder scenarios.
   Load AFTER round8a.js. */
(function () {
  "use strict";
  var main = document.getElementById("main");
  if (!main || !window.DAT8 || !window.DAT7) return;
  var D = window.DAT7, E = window.DAT8, V = E.V, R = E.R, esc = D.esc, header = D.header, bar = D.bar, toast = D.toast;
  var TBY = E.TBY, AREA = E.AREA, ORDER = E.ORDER, areaOf = E.areaOf;
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function addDays(n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a.at(i); a.splice(i, 1, a.at(j)); a.splice(j, 1, t); } return a; }
  var T100 = typeof TOP100 !== "undefined" ? TOP100 : [], DP = typeof DEEP8 !== "undefined" ? DEEP8 : [];

  /* ============================================================ CARDS */
  var CARDS = [];
  T100.forEach(function (c, i) { CARDS.push({ id: "t:" + i, deck: "top", area: c.at(0), kind: "Top 100", title: c.at(1), front: c.at(3), back: c.at(4), points: c.at(2).split("|"), lesson: c.at(5), idx: i }); });
  TOPICS.forEach(function (t) {
    var id = t.at(0), a = areaOf(id);
    CARDS.push({ id: "c:" + id, deck: "mini", area: a, kind: "Concept", title: t.at(1), front: "What is \u201c" + t.at(1) + "\u201d and why do analysts use it?", back: t.at(2) + " " + t.at(3), lesson: id });
    if (t.at(7) || t.at(8)) CARDS.push({ id: "p:" + id, deck: "mini", area: a, kind: "Pitfalls and tips", title: t.at(1), front: "Common mistake and tip for \u201c" + t.at(1) + "\u201d?", back: (t.at(7) ? "⚠️ " + t.at(7) : "") + (t.at(7) && t.at(8) ? "  " : "") + (t.at(8) ? "💡 " + t.at(8) : ""), lesson: id });
  });
  DP.forEach(function (d, i) {
    var first = d.at(0).split(" ").at(0), a = areaOf(first), steps = d.at(2).split("|");
    steps.forEach(function (s, k) { CARDS.push({ id: "d:" + i + ":" + k, deck: "mini", area: a, kind: "Deep dive", title: d.at(1), front: d.at(1) + " - key point " + (k + 1) + " of " + steps.length, back: s, lesson: first }); });
    CARDS.push({ id: "q:" + i, deck: "mini", area: a, kind: "Interview", title: d.at(1), front: d.at(5), back: d.at(6), lesson: first });
  });
  var CBY = {}; CARDS.forEach(function (c) { CBY[c.id] = c; });
  var MINI = CARDS.filter(function (c) { return c.deck === "mini"; });
  function st(id) { return R.srs[id]; }
  function status(id) { var s = st(id); if (!s) return "new"; if (s.due <= today()) return "due"; return s.iv >= 7 ? "known" : "learning"; }
  function rate(id, q) {
    var s = st(id) || { iv: 0 }, iv = s.iv || 0;
    if (q === "again") iv = 0; else if (q === "hard") iv = Math.max(1, Math.round(iv * 1.2)); else if (q === "good") iv = iv ? Math.round(iv * 2.5) : 1; else iv = iv ? Math.round(iv * 3.5) : 4;
    R.srs[id] = { iv: iv, due: addDays(iv), n: (s.n || 0) + 1 }; E.save();
  }
  function deckCards(deck) {
    if (deck === "top") return CARDS.filter(function (c) { return c.deck === "top"; });
    if (deck === "mini") return MINI;
    if (deck === "all" || !deck) return CARDS;
    return CARDS.filter(function (c) { return c.area === deck; });
  }
  function dueIn(list) { return list.filter(function (c) { return status(c.id) === "due"; }); }
  var KIND_CLS = { "Top 100": "k1", Concept: "k2", "Pitfalls and tips": "k3", "Deep dive": "k4", Interview: "k5" };

  /* ============================================================ REVISION VIEWS */
  V.rev = function (a, b) {
    if (a === "top") return revTop(b);
    if (a === "card") return revCard(+b);
    if (a === "mini") return revMini(b);
    if (a === "review") return revReview(b);
    if (a === "area") return revArea(b);
    if (a === "saved") return revSaved();
    var top = deckCards("top"), dueAll = dueIn(CARDS).length, known = top.filter(function (c) { return status(c.id) === "known"; }).length;
    var h = header("Interview revision", "#/home");
    h += '<div class="card hero"><h2>' + dueAll + ' cards due today</h2><div class="muted">Spaced repetition brings back what you are about to forget. Rate each card honestly.</div><div class="row"><a class="btn" href="#/r8/rev/review/all">▶ Review due cards</a><a class="btn ghost" href="#/r8/rev/review/sprint">🔥 Interview tomorrow (25 cards)</a></div></div>';
    h += '<div class="r8two">';
    h += '<a class="card r8side r8s1" href="#/r8/rev/top"><span class="big">⭐</span><h2>Top 100 for interviews</h2><p class="muted">The topics interviewers ask most - key points, likely question and model answer for each.</p>' + bar(known / top.length) + '<span class="muted">' + known + " of 100 well known</span></a>";
    h += '<a class="card r8side r8s2" href="#/r8/rev/mini"><span class="big">📚</span><h2>' + MINI.length + ' mini-topics</h2><p class="muted">Every lesson broken into bite-size cards: concepts, pitfalls and tips, deep-dive points and interview questions - for intensive learning.</p>' + bar(MINI.filter(function (c) { return st(c.id); }).length / MINI.length) + '<span class="muted">' + MINI.filter(function (c) { return st(c.id); }).length + " studied</span></a></div>";
    h += '<div class="card"><h3>📄 One-page overviews by area</h3><div class="r8chips">' + ORDER.map(function (x) { return '<a class="r8chip" href="#/r8/rev/area/' + x + '">' + AREA[x].icon + " " + esc(AREA[x].name) + "</a>"; }).join("") + "</div></div>";
    h += '<a class="card arow" href="#/r8/rev/saved"><span class="big">⭐</span><div><b>Saved topics and my notes</b><div class="muted">' + Object.keys(R.bm).length + " saved · " + Object.keys(R.notes).length + " notes</div></div></a>";
    h += '<a class="card arow" href="#/r8/scen"><span class="big">💬</span><div><b>Stakeholder scenarios</b><div class="muted">Practise the soft-skill questions with branching conversations</div></div></a>';
    return h;
  };
  function revTop(f) {
    var list = deckCards("top"), h = header("Top 100 interview topics", "#/r8/rev");
    h += '<div class="row"><a class="btn" href="#/r8/rev/review/top">▶ Review Top 100</a></div><div class="r8chips"><a class="r8chip' + (!f ? " on" : "") + '" href="#/r8/rev/top">All</a>' + ORDER.filter(function (x) { return list.some(function (c) { return c.area === x; }); }).map(function (x) { return '<a class="r8chip' + (f === x ? " on" : "") + '" href="#/r8/rev/top/' + x + '">' + AREA[x].icon + " " + esc(AREA[x].name) + " (" + list.filter(function (c) { return c.area === x; }).length + ")</a>"; }).join("") + "</div>";
    ORDER.forEach(function (x) {
      if (f && f !== x) return;
      var cs = list.filter(function (c) { return c.area === x; }); if (!cs.length) return;
      h += "<h3>" + AREA[x].icon + " " + esc(AREA[x].name) + "</h3>";
      cs.forEach(function (c) { var s = status(c.id); h += '<a class="card r8tc" href="#/r8/rev/card/' + c.idx + '"><span class="r8dot ' + s + '"></span><div><b>' + (c.idx + 1) + ". " + esc(c.title) + '</b><div class="muted">' + esc(c.points.at(0)) + "</div></div></a>"; });
    });
    return h + '<div class="card muted">● grey new · ● orange due · ● blue learning · ● green well known</div>';
  }
  function revCard(i) {
    var c = CBY["t:" + i]; if (!c) return header("Not found", "#/r8/rev/top");
    var h = header("Top 100 · " + (i + 1), "#/r8/rev/top");
    h += '<div class="card r8card"><span class="r8k k1">' + AREA[c.area].icon + " " + esc(AREA[c.area].name) + "</span><h2>" + esc(c.title) + '</h2><ul class="r8pts">' + c.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>";
    h += '<div class="r8qbox"><b>🎤 Likely question</b><p>' + esc(c.front) + '</p><button type="button" class="btn" id="r8show">Show model answer</button><div id="r8ans" class="r8ans hide"><p>' + esc(c.back) + '</p><div class="muted">How well did you know it?</div><div class="r8rate"><button type="button" data-q="again">Again</button><button type="button" data-q="hard">Hard</button><button type="button" data-q="good">Good</button><button type="button" data-q="easy">Easy</button></div></div></div>';
    h += '<div class="row"><a class="btn small ghost" href="#/topic/' + c.lesson + '">📘 Full lesson</a><a class="btn small ghost" href="#/r7/check/' + c.lesson + '">✅ Check</a></div></div>';
    h += '<div class="row spread">' + (i > 0 ? '<a class="btn small ghost" href="#/r8/rev/card/' + (i - 1) + '">‹ Previous</a>' : "<span></span>") + (i < T100.length - 1 ? '<a class="btn small" href="#/r8/rev/card/' + (i + 1) + '">Next ›</a>' : "") + "</div>";
    return h;
  }
  function bindCard(i) {
    var s = $("#r8show"); if (!s) return;
    s.onclick = function () { $("#r8ans").classList.remove("hide"); s.remove(); };
    all(".r8rate button").forEach(function (b) { b.onclick = function () { rate("t:" + i, b.getAttribute("data-q")); toast("Saved - next review in " + R.srs["t:" + i].iv + " day(s)"); if (i < T100.length - 1) location.hash = "#/r8/rev/card/" + (i + 1); }; });
  }
  function revMini(a) {
    var h = header(a ? AREA[a].icon + " " + AREA[a].name + " mini-topics" : "All mini-topics", a ? "#/r8/rev/mini" : "#/r8/rev");
    if (!a) {
      h += '<div class="card muted">' + MINI.length + " bite-size cards from " + TOPICS.length + " lessons and " + DP.length + ' deep dives. Open an area to read them, or review them as flashcards.</div><div class="r8grid">';
      ORDER.forEach(function (x) { var cs = MINI.filter(function (c) { return c.area === x; }), n = cs.filter(function (c) { return st(c.id); }).length; h += '<a class="card r8ac" href="#/r8/rev/mini/' + x + '"><span class="big">' + AREA[x].icon + "</span><b>" + esc(AREA[x].name) + '</b><span class="muted">' + cs.length + " cards · " + n + " studied</span>" + bar(n / cs.length) + "</a>"; });
      return h + "</div>";
    }
    var cs = MINI.filter(function (c) { return c.area === a; });
    h += '<div class="row"><a class="btn" href="#/r8/rev/review/' + a + '">▶ Review as flashcards</a><input id="r8mq" class="search" placeholder="Filter ' + cs.length + ' cards…"></div>';
    var lastL = "";
    cs.forEach(function (c) {
      if (c.lesson !== lastL && c.kind !== "Deep dive" && c.kind !== "Interview") { lastL = c.lesson; }
      h += '<details class="card r8mc" data-s="' + esc((c.title + " " + c.front + " " + c.back).toLowerCase()) + '"><summary><span class="r8k ' + KIND_CLS[c.kind] + '">' + esc(c.kind) + "</span> " + esc(c.front) + '</summary><p>' + esc(c.back) + '</p><a class="muted" href="#/topic/' + c.lesson + '">Open lesson ›</a></details>';
    });
    return h;
  }
  var RS = null;
  function revReview(deck) {
    if (!RS || RS.deck !== deck || RS.fresh) {
      var pool = deck === "sprint" ? CARDS.filter(function (c) { return c.deck === "top"; }) : deckCards(deck);
      var due = shuffle(dueIn(pool)), fresh = shuffle(pool.filter(function (c) { return !st(c.id); }));
      var q = deck === "sprint" ? shuffle(pool.filter(function (c) { var s = status(c.id); return s !== "known"; })).concat(shuffle(pool)).slice(0, 25) : due.concat(fresh.slice(0, 15));
      var seen = {}; q = q.filter(function (c) { if (seen[c.id]) return false; seen[c.id] = 1; return true; });
      RS = { deck: deck, q: q.map(function (c) { return c.id; }), i: 0, done: 0, show: false };
    }
    var name = deck === "sprint" ? "Interview tomorrow" : deck === "top" ? "Top 100" : deck === "mini" ? "Mini-topics" : deck === "all" ? "All due cards" : AREA[deck] ? AREA[deck].name : deck;
    var h = header("Review · " + name, "#/r8/rev");
    if (RS.i >= RS.q.length) return h + '<div class="card hero center"><h2>' + (RS.q.length ? "Session complete 🎉" : "Nothing due right now") + "</h2><p>" + RS.done + ' cards reviewed. Come back tomorrow for the next due cards.</p><a class="btn" href="#/r8/rev">Back to revision</a></div>';
    var c = CBY[RS.q.at(RS.i)];
    h += '<div class="muted">Card ' + (RS.i + 1) + " of " + RS.q.length + "</div>" + bar(RS.i / RS.q.length);
    h += '<div class="card r8flash"><span class="r8k ' + KIND_CLS[c.kind] + '">' + esc(c.kind) + " · " + AREA[c.area].icon + " " + esc(c.title) + "</span><h2>" + esc(c.front) + "</h2>" + (c.points && RS.show ? '<ul class="r8pts">' + c.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" : "");
    h += RS.show ? '<div class="r8ans"><p>' + esc(c.back) + '</p></div><div class="r8rate"><button type="button" data-q="again">Again<small>now</small></button><button type="button" data-q="hard">Hard<small>' + Math.max(1, Math.round((st(c.id) || { iv: 0 }).iv * 1.2)) + 'd</small></button><button type="button" data-q="good">Good<small>' + ((st(c.id) || {}).iv ? Math.round(st(c.id).iv * 2.5) : 1) + 'd</small></button><button type="button" data-q="easy">Easy<small>' + ((st(c.id) || {}).iv ? Math.round(st(c.id).iv * 3.5) : 4) + "d</small></button></div>" : '<button type="button" class="btn wide" id="r8flip">Show answer</button>';
    return h + '<a class="muted" href="#/topic/' + c.lesson + '">Open the lesson ›</a></div>';
  }
  function bindReview() {
    var f = $("#r8flip"); if (f) f.onclick = function () { RS.show = true; E.render(true); };
    all(".r8flash .r8rate button").forEach(function (b) { b.onclick = function () { var id = RS.q.at(RS.i), q = b.getAttribute("data-q"); rate(id, q); if (q === "again") RS.q.push(id); RS.i++; RS.done++; RS.show = false; E.render(); }; });
  }
  function revArea(a) {
    if (!AREA[a]) return header("Not found", "#/r8/rev");
    var h = header(AREA[a].icon + " " + AREA[a].name + " - overview", "#/r8/rev");
    h += '<div class="card hero"><p>' + esc(MAP8.why[a] || "") + '</p><div class="row"><a class="btn" href="#/r8/rev/review/' + a + '">▶ Review this area</a><a class="btn ghost" href="#/r8/map/' + a + '">🗺️ Course map</a></div></div>';
    var tops = T100.map(function (c, i) { return [c, i]; }).filter(function (x) { return x.at(0).at(0) === a; });
    if (tops.length) h += '<div class="card"><h3>⭐ Must-know for interviews</h3>' + tops.map(function (x) { return '<a class="r8ov" href="#/r8/rev/card/' + x.at(1) + '"><b>' + esc(x.at(0).at(1)) + '</b><span class="muted">' + esc(x.at(0).at(2).split("|").join(" · ")) + "</span></a>"; }).join("") + "</div>";
    h += '<div class="card"><h3>🌳 What this area covers</h3>' + E.TREE[a].map(function (g) { return '<p><b>' + esc(g.name) + ":</b> " + g.ids.map(function (id) { return '<a href="#/topic/' + id + '">' + esc(TBY[id].at(1)) + "</a>"; }).join(" · ") + "</p>"; }).join("") + "</div>";
    var traps = TOPICS.filter(function (t) { return areaOf(t.at(0)) === a && t.at(7); }).slice(0, 10);
    if (traps.length) h += '<div class="card warn"><h3>⚠️ Common traps</h3>' + traps.map(function (t) { return "<p><b>" + esc(t.at(1)) + ":</b> " + esc(t.at(7)) + "</p>"; }).join("") + "</div>";
    var dd = DP.filter(function (d) { return areaOf(d.at(0).split(" ").at(0)) === a; });
    if (dd.length) h += '<div class="card"><h3>🔬 Deep dives</h3>' + dd.map(function (d) { return '<a class="r8ov" href="#/topic/' + d.at(0).split(" ").at(0) + '"><b>' + esc(d.at(1)) + '</b><span class="muted">' + esc(d.at(7).split("|").join(" · ")) + "</span></a>"; }).join("") + "</div>";
    return h;
  }
  function revSaved() {
    var h = header("Saved topics and notes", "#/r8/rev"), ids = Object.keys(R.bm).filter(function (id) { return TBY[id]; }), nids = Object.keys(R.notes).filter(function (id) { return TBY[id]; });
    h += '<div class="card"><h3>⭐ Saved topics (' + ids.length + ")</h3>" + (ids.length ? ids.map(function (id) { return '<a class="r8ov" href="#/topic/' + id + '"><b>' + esc(TBY[id].at(1)) + '</b><span class="muted">' + esc(AREA[areaOf(id)].name) + " · saved " + esc(R.bm[id]) + "</span></a>"; }).join("") : '<p class="muted">Tap ☆ Save on any lesson or in the course map.</p>') + "</div>";
    h += '<div class="card"><h3>📝 My notes (' + nids.length + ")</h3>" + (nids.length ? nids.map(function (id) { return '<a class="r8ov" href="#/topic/' + id + '"><b>' + esc(TBY[id].at(1)) + '</b><span class="muted">' + esc(R.notes[id].slice(0, 160)) + "</span></a>"; }).join("") : '<p class="muted">Write notes at the bottom of any lesson.</p>') + "</div>";
    return h;
  }
  V.rev.after = function (a, b) {
    if (a === "card") bindCard(+b);
    if (a === "review") bindReview();
    if (a === "mini" && b) { var q = $("#r8mq"); if (q) q.addEventListener("input", function () { var v = q.value.toLowerCase(); all(".r8mc").forEach(function (d) { d.style.display = !v || d.getAttribute("data-s").indexOf(v) >= 0 ? "" : "none"; }); }); }
  };

  /* ============================================================ POWER BI HUB + PRACTICE */
  function pbiDone() { try { return JSON.parse(localStorage.getItem("dat-r8-px")) || {}; } catch (e) { return {}; } }
  V.pbi = function () {
    var L = E.learned(), ids = TOPICS.filter(function (t) { return areaOf(t.at(0)) === "pbi"; }).map(function (t) { return t.at(0); });
    var labs = (D.labs || []).filter(function (l) { return l.track === "Power BI"; }), ldone = labs.filter(function (l) { return D.labDone && D.labDone(l.id); }).length;
    var r4 = {}; try { r4 = JSON.parse(localStorage.getItem("dat-r4-v1")) || {}; } catch (e) { r4 = {}; }
    var dax = Object.keys(r4.labs || {}).length, px = Object.keys(pbiDone()).length, ln = ids.filter(function (i) { return L[i]; }).length;
    var h = header("Power BI hub", "#/home");
    h += '<div class="card hero"><h2>Power BI: lessons, practice and laptop labs</h2><div class="r8stats4"><div><b>' + ln + "/" + ids.length + "</b><span>lessons</span></div><div><b>" + dax + '/14</b><span>DAX labs</span></div><div><b>' + px + "/" + (typeof PBIX8 !== "undefined" ? PBIX8.length : 0) + "</b><span>practice</span></div><div><b>" + ldone + "/" + labs.length + '</b><span>laptop labs</span></div></div></div>';
    h += '<div class="card"><h3>1. Learn (phone) - ' + ids.length + " lessons</h3>" + E.TREE.pbi.map(function (g) { return "<p><b>" + esc(g.name) + "</b></p>" + g.ids.map(function (id) { return '<a class="r8ov" href="#/topic/' + id + '">' + (L[id] ? "✅ " : "⬜ ") + esc(TBY[id].at(1)) + "</a>"; }).join(""); }).join("") + "</div>";
    h += '<div class="card"><h3>2. Practise in the app</h3><a class="r8ov" href="#/r8/px"><b>🧩 Power BI practice exercises (' + (typeof PBIX8 !== "undefined" ? PBIX8.length : 0) + ')</b><span class="muted">Predict DAX results, order the workflow, match visuals</span></a><a class="r8ov" href="#/r4/labs"><b>🧪 DAX labs (14, auto-checked)</b><span class="muted">Write real measures, checked against the data</span></a><a class="r8ov" href="#/r4/dax"><b>⚡ DAX Measure Lab</b><span class="muted">Free practice with rows and slicers</span></a><a class="r8ov" href="#/r3/bi/pbi"><b>📐 BI puzzles</b><span class="muted">Multiple-choice Power BI concepts</span></a><a class="r8ov" href="#/r8/rev/top/pbi"><b>⭐ 14 interview cards</b><span class="muted">Revise before interviews</span></a></div>';
    h += '<div class="card"><h3>3. Build on the laptop - ' + labs.length + " labs</h3>" + labs.map(function (l, i) { var d = D.labDone && D.labDone(l.id); return '<a class="r8ov" href="#/r7l/lab/' + l.id + '"><b>' + (d ? "✅ " : "⬜ ") + esc(l.t) + '</b><span class="muted">' + esc(l.tool) + " · ~" + l.mins + " min</span></a>"; }).join("") + "</div>";
    return h + '<div class="card muted">Suggested order: lessons of each group → its practice → the matching laptop lab. Power BI Desktop runs on Windows; use your personal laptop.</div>';
  };
  var XS = null;
  V.px = function (i) {
    var X = typeof PBIX8 !== "undefined" ? PBIX8 : [], done = pbiDone();
    if (i === undefined) {
      var h = header("Power BI practice", "#/r8/pbi") + '<div class="muted">' + Object.keys(done).length + " of " + X.length + " solved</div>" + bar(Object.keys(done).length / X.length);
      X.forEach(function (x, k) { h += '<a class="card r8tc" href="#/r8/px/' + k + '"><span class="r8dot ' + (done[x.id] ? "known" : "new") + '"></span><div><b>' + esc(x.q) + '</b><div class="muted">' + ({ choice: "🎯 Predict / choose", order: "🔢 Put in order", match: "🔗 Match pairs" })[x.t] + " · " + esc(TBY[x.topic] ? TBY[x.topic].at(1) : x.topic) + "</div></div></a>"; });
      return h;
    }
    var x = X.at(+i); if (!x) return header("Not found", "#/r8/px");
    XS = { x: x, i: +i, pick: [], pool: [], match: {}, sel: null, miss: 0, done: false };
    var h2 = header("Power BI practice " + (+i + 1) + " of " + X.length, "#/r8/px") + '<div class="card"><span class="r8k k4">' + esc(TBY[x.topic] ? TBY[x.topic].at(1) : x.topic) + '</span><h2 class="q">' + esc(x.q) + "</h2>" + (x.code ? '<pre class="pre">' + esc(x.code) + "</pre>" : "");
    if (x.t === "choice") h2 += x.opts.map(function (o, k) { return '<button class="opt" data-k="' + k + '">' + esc(o) + "</button>"; }).join("");
    if (x.t === "order") { XS.pool = shuffle(x.items.map(function (v, k) { return k; })); h2 += '<div class="r8ansz" id="r8oa"></div><div class="r8pool" id="r8op"></div><button class="btn ok" id="r8ochk">✓ Check</button>'; }
    if (x.t === "match") { XS.right = shuffle(x.pairs.map(function (v, k) { return k; })); h2 += '<div class="r8match"><div id="r8ml"></div><div id="r8mr"></div></div>'; }
    h2 += '<div id="r8fb"></div></div><div class="row spread">' + (+i > 0 ? '<a class="btn small ghost" href="#/r8/px/' + (+i - 1) + '">‹ Previous</a>' : "<span></span>") + (+i < X.length - 1 ? '<a class="btn small" href="#/r8/px/' + (+i + 1) + '">Next ›</a>' : "") + "</div>";
    return h2;
  };
  function pxFinish(ok, why) {
    if (XS.done) return; XS.done = true;
    if (ok) { var d = pbiDone(); d[XS.x.id] = 1; localStorage.setItem("dat-r8-px", JSON.stringify(d)); D.confetti(); }
    $("#r8fb").innerHTML = '<div class="' + (ok ? "good" : "err") + '">' + (ok ? "Correct! " : "Not quite. ") + esc(why || XS.x.why || "") + "</div>";
  }
  V.px.after = function (i) {
    if (i === undefined || !XS) return; var x = XS.x;
    if (x.t === "choice") all(".opt").forEach(function (b) { b.onclick = function () { if (XS.done) return; var k = +b.getAttribute("data-k"); all(".opt").at(x.ans).classList.add("right"); if (k !== x.ans) b.classList.add("wrong"); pxFinish(k === x.ans); }; });
    if (x.t === "order") {
      var draw = function () {
        $("#r8oa").innerHTML = XS.pick.map(function (k, n) { return '<button type="button" class="r8pc on" data-n="' + n + '">' + (n + 1) + ". " + esc(x.items.at(k)) + "</button>"; }).join("") || '<span class="muted">Tap the steps below in order</span>';
        $("#r8op").innerHTML = XS.pool.map(function (k) { return '<button type="button" class="r8pc" data-k="' + k + '">' + esc(x.items.at(k)) + "</button>"; }).join("");
        all("#r8op .r8pc").forEach(function (b) { b.onclick = function () { if (XS.done) return; var k = +b.getAttribute("data-k"); XS.pool = XS.pool.filter(function (v) { return v !== k; }); XS.pick.push(k); draw(); }; });
        all("#r8oa .r8pc").forEach(function (b) { b.onclick = function () { if (XS.done) return; var n = +b.getAttribute("data-n"); XS.pool.push(XS.pick.at(n)); XS.pick.splice(n, 1); draw(); }; });
      };
      draw();
      $("#r8ochk").onclick = function () { if (XS.pool.length) { toast("Place every step first"); return; } var ok = XS.pick.every(function (v, n) { return v === n; }); all("#r8oa .r8pc").forEach(function (b, n) { b.classList.add(XS.pick.at(n) === n ? "right" : "wrong"); }); pxFinish(ok, ok ? "" : "Correct order: " + x.items.join(" → ")); };
    }
    if (x.t === "match") {
      var drawM = function () {
        $("#r8ml").innerHTML = x.pairs.map(function (p, k) { return '<button type="button" class="r8m' + (XS.match.hasOwnProperty(k) ? " right" : XS.sel === k ? " sel" : "") + '" data-l="' + k + '">' + esc(p.at(0)) + "</button>"; }).join("");
        $("#r8mr").innerHTML = XS.right.map(function (k) { var used = Object.keys(XS.match).some(function (m) { return XS.match[m] === k; }); return '<button type="button" class="r8m' + (used ? " right" : "") + '" data-r="' + k + '">' + esc(x.pairs.at(k).at(1)) + "</button>"; }).join("");
        all("[data-l]").forEach(function (b) { b.onclick = function () { var k = +b.getAttribute("data-l"); if (XS.match.hasOwnProperty(k) || XS.done) return; XS.sel = k; drawM(); }; });
        all("[data-r]").forEach(function (b) { b.onclick = function () { if (XS.sel === null) { toast("Tap a left item first"); return; } var k = +b.getAttribute("data-r"); if (k === XS.sel) { XS.match[k] = k; XS.sel = null; drawM(); if (Object.keys(XS.match).length === x.pairs.length) pxFinish(XS.miss <= 1, XS.miss + " wrong attempt(s)."); } else { XS.miss++; b.classList.add("wrong"); setTimeout(function () { b.classList.remove("wrong"); }, 450); } }; });
      };
      drawM();
    }
  };

  /* ============================================================ TOOLS */
  V.tools = function () {
    var h = header("Interactive tools", "#/home");
    [["#/r8/step", "🧭", "SQL step-through", "Watch a query run clause by clause - predict the rows at each step"], ["#/r8/joins", "🔗", "Join visualiser", "See which rows survive INNER, LEFT, RIGHT, FULL and anti joins"], ["#/r8/eval", "🧮", "Evaluate formula", "Step through an Excel formula like Excel's Evaluate Formula"], ["#/r8/scen", "💬", "Stakeholder scenarios", "Branching conversations with feedback"], ["#/r4/sql", "🗄️", "SQL Studio", "Free SQL with charts and CSV export"], ["#/r4/nb", "📓", "Python Notebook", "Jupyter-style cells in the app"]]
      .forEach(function (x) { h += '<a class="card arow" href="' + x.at(0) + '"><span class="big">' + x.at(1) + "</span><div><b>" + esc(x.at(2)) + '</b><div class="muted">' + esc(x.at(3)) + "</div></div></a>"; });
    return h;
  };

  /* ---------- SQL step-through ---------- */
  var SS = null, Q8 = typeof STEP8 !== "undefined" ? STEP8 : [];
  V.step = function (i) {
    if (i === undefined) { var h = header("SQL step-through", "#/r8/tools") + '<div class="card muted">SQL is written SELECT first but RUN in a different order. Step through each query, predict how many rows remain, then reveal.</div>'; Q8.forEach(function (q, k) { h += '<a class="card arow" href="#/r8/step/' + k + '"><span class="big">🧭</span><div><b>' + esc(q.t) + '</b><div class="muted">' + q.stages.length + " steps</div></div></a>"; }); return h; }
    var q = Q8.at(+i); if (!q) return header("Not found", "#/r8/step");
    if (!SS || SS.i !== +i) SS = { i: +i, n: 0, res: [] };
    var h2 = header(q.t, "#/r8/step") + '<div class="card"><b>The query</b><pre class="pre">' + esc(q.sql) + '</pre><div class="r8ord">' + q.stages.map(function (s, k) { return '<span class="' + (k < SS.n ? "done" : k === SS.n ? "on" : "") + '">' + (k + 1) + ". " + esc(s.at(0).split(" ").slice(0, 2).join(" ")) + "</span>"; }).join("") + "</div></div>";
    SS.res.forEach(function (r, k) { var s = q.stages.at(k); h2 += '<div class="card r8stage"><div class="pline"><b>Step ' + (k + 1) + ": " + esc(s.at(0)) + '</b><span class="r8cnt">' + r.count.toLocaleString() + " rows</span></div><p class=\"muted\">" + esc(s.at(1)) + "</p>" + (r.guess !== "" ? '<div class="' + (+r.guess === r.count ? "good" : "r8mini") + '">Your prediction: ' + esc(r.guess) + (+r.guess === r.count ? " ✓ exactly right" : " · actual " + r.count) + "</div>" : "") + r.table + "</div>"; });
    if (SS.n < q.stages.length) { var nx = q.stages.at(SS.n); h2 += '<div class="card"><b>Next: ' + esc(nx.at(0)) + '</b><div class="row"><input id="r8guess" class="search" type="number" inputmode="numeric" placeholder="Predict: how many rows after this step? (optional)"><button class="btn" id="r8next">▶ Run step ' + (SS.n + 1) + "</button></div><div id=\"r8se\"></div></div>"; }
    else h2 += '<div class="card hero center"><h2>Query complete 🎉</h2><p>Order of execution: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT</p><button class="btn" id="r8again">Run again</button></div>';
    return h2;
  };
  V.step.after = function (i) {
    if (i === undefined || !SS) return; var q = Q8.at(+i);
    var ag = $("#r8again"); if (ag) ag.onclick = function () { SS = { i: +i, n: 0, res: [] }; E.render(); };
    var nb = $("#r8next"); if (!nb) return;
    nb.onclick = function () {
      var s = q.stages.at(SS.n), guess = $("#r8guess").value.trim();
      nb.disabled = true; nb.textContent = "Running…";
      D.getDB().then(function (db) {
        var cnt = D.runSQL(db, "SELECT COUNT(*) FROM (" + s.at(2) + ")").values.at(0).at(0), res = D.runSQL(db, s.at(2) + (s.at(2).indexOf("LIMIT") > 0 ? "" : " LIMIT 8"));
        SS.res.push({ count: cnt, guess: guess, table: D.tableHTML(res, 8) }); SS.n++; E.render(true);
      }).catch(function (e) { $("#r8se").innerHTML = '<div class="err">' + esc(e.message) + "</div>"; nb.disabled = false; nb.textContent = "▶ Run"; });
    };
  };

  /* ---------- join visualiser ---------- */
  var JC = [["C1", "Asha", "North"], ["C2", "Ben", "South"], ["C3", "Chen", "East"], ["C4", "Dev", "West"]];
  var JO = [["O1", "C1", 500], ["O2", "C1", 300], ["O3", "C2", 200], ["O4", "C5", 150], ["O5", "C3", 400]];
  var JT = { inner: ["INNER JOIN", "Only rows with a match on both sides. C1 appears twice because it has two orders (fan-out)."], left: ["LEFT JOIN", "All customers; Dev (C4) has no order, so order columns are NULL."], right: ["RIGHT JOIN", "All orders; O4 belongs to C5, who is not in customers, so customer columns are NULL."], full: ["FULL OUTER JOIN", "Everything from both sides - unmatched rows from each side get NULLs. Ideal for reconciliations."], anti: ["LEFT JOIN ... WHERE o.order_id IS NULL", "Anti-join: customers with NO orders - only Dev (C4)."] };
  var JK = "inner";
  function joinRows(k) {
    var out = [], usedO = {};
    JC.forEach(function (c) { var m = JO.filter(function (o) { return o.at(1) === c.at(0); }); m.forEach(function (o) { usedO[o.at(0)] = 1; if (k !== "anti") out.push([c, o]); }); if (!m.length && (k === "left" || k === "full" || k === "anti")) out.push([c, null]); });
    if (k === "right" || k === "full") JO.forEach(function (o) { if (!usedO[o.at(0)]) out.push([null, o]); });
    if (k === "right") { var ordered = []; JO.forEach(function (o) { out.forEach(function (r) { if (r.at(1) && r.at(1).at(0) === o.at(0)) ordered.push(r); }); }); return ordered; }
    return out;
  }
  V.joins = function () {
    var rows = joinRows(JK), cin = {}, oin = {};
    rows.forEach(function (r) { if (r.at(0)) cin[r.at(0).at(0)] = 1; if (r.at(1)) oin[r.at(1).at(0)] = 1; });
    var h = header("Join visualiser", "#/r8/tools") + '<div class="r8chips">' + Object.keys(JT).map(function (k) { return '<button type="button" class="r8chip' + (k === JK ? " on" : "") + '" data-j="' + k + '">' + esc(k === "anti" ? "ANTI" : JT[k].at(0).split(" ").at(0)) + "</button>"; }).join("") + "</div>";
    h += '<div class="card"><pre class="pre">SELECT c.id, c.name, o.order_id, o.amount\nFROM customers c\n' + esc(JK === "anti" ? "LEFT JOIN" : JT[JK].at(0)) + " orders o ON o.customer_id = c.id" + (JK === "anti" ? "\nWHERE o.order_id IS NULL" : "") + ';</pre><p class="muted">' + esc(JT[JK].at(1)) + "</p></div>";
    h += '<div class="r8jt"><div class="card"><b>customers</b><table><tr><th>id</th><th>name</th><th>region</th></tr>' + JC.map(function (c) { return '<tr class="' + (cin[c.at(0)] ? "in" : "out") + '"><td>' + c.join("</td><td>") + "</td></tr>"; }).join("") + '</table></div><div class="card"><b>orders</b><table><tr><th>order_id</th><th>customer_id</th><th>amount</th></tr>' + JO.map(function (o) { return '<tr class="' + (oin[o.at(0)] ? "in" : "out") + '"><td>' + o.join("</td><td>") + "</td></tr>"; }).join("") + "</table></div></div>";
    h += '<div class="card"><b>Result: ' + rows.length + ' rows</b><table class="r8jr"><tr><th>c.id</th><th>name</th><th>order_id</th><th>amount</th></tr>' + rows.map(function (r, k) { var c = r.at(0), o = r.at(1), n = '<td class="r8null">NULL</td>'; return '<tr style="animation-delay:' + k * 70 + 'ms">' + (c ? "<td>" + c.at(0) + "</td><td>" + c.at(1) + "</td>" : n + n) + (o ? "<td>" + o.at(0) + "</td><td>" + o.at(2) + "</td>" : n + n) + "</tr>"; }).join("") + "</table></div>";
    return h + '<div class="card muted">Green rows take part in the result; faded rows are dropped. Notice C1 matches two orders - joining one-to-many repeats the customer.</div>';
  };
  V.joins.after = function () { all("[data-j]").forEach(function (b) { b.onclick = function () { JK = b.getAttribute("data-j"); E.render(true); }; }); };

  /* ---------- evaluate formula ---------- */
  function innermost(f) {
    var inStr = false, open = -1;
    for (var i = 0; i < f.length; i++) {
      var ch = f.charAt(i);
      if (ch === '"') inStr = !inStr;
      if (inStr) continue;
      if (ch === "(") open = i;
      if (ch === ")" && open >= 0) { var s = open; while (s > 0 && /[A-Za-z0-9._]/.test(f.charAt(s - 1))) s--; return s < open ? { s: s, e: i + 1 } : null; }
    }
    return null;
  }
  function lit(v) { return typeof v === "number" ? String(Math.round(v * 1e6) / 1e6) : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : '"' + String(v) + '"'; }
  var EV = { f: '=IF(SUMIF(B2:B6,"North",F2:F6)>1000,"Big","Small")', steps: [] };
  V.eval = function () {
    var h = header("Evaluate formula", "#/r8/tools") + '<div class="card muted">Like Excel\'s Formulas > Evaluate Formula: the innermost function is calculated first and replaced by its value, step by step.</div>';
    if (typeof Engine !== "undefined" && Engine.SHEET) { h += '<div class="tblwrap"><table class="sheet"><tr><th></th>' + "ABCDEF".split("").map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr><tr><th>1</th>" + Engine.SHEET_HEAD.map(function (c) { return "<td><b>" + esc(c) + "</b></td>"; }).join("") + "</tr>" + Engine.SHEET.map(function (r, i) { return "<tr><th>" + (i + 2) + "</th>" + r.map(function (v) { return "<td>" + esc(v) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>"; }
    h += '<input id="r8f" class="code formula" value="' + esc(EV.f) + '"><div class="row"><button class="btn" id="r8ev">▶ Evaluate step</button><button class="btn ghost" id="r8evr">↺ Restart</button></div>';
    h += '<div class="r8chips">' + ['=IF(SUMIF(B2:B6,"North",F2:F6)>1000,"Big","Small")', '=ROUND(AVERAGE(F2:F6)/MAX(E2:E6),2)', '=UPPER(LEFT(C2,3))&"-"&B2', '=SUMPRODUCT(D2:D6,E2:E6)/SUM(D2:D6)'].map(function (x) { return '<button type="button" class="r8chip r8ex" data-f="' + esc(x) + '">' + esc(x) + "</button>"; }).join("") + "</div>";
    h += '<div class="card"><b>Steps</b>' + (EV.steps.length ? EV.steps.map(function (s, k) { return '<div class="r8evs"><span class="r8sn">' + (k + 1) + '</span><code>' + s + "</code></div>"; }).join("") : '<p class="muted">Press Evaluate step.</p>') + "</div>";
    return h;
  };
  V.eval.after = function () {
    var inp = $("#r8f");
    function cur() { return EV.steps.length ? EV.cur : inp.value.trim(); }
    $("#r8ev").onclick = function () {
      var f = cur(); if (!f) return; if (f.charAt(0) !== "=") f = "=" + f;
      if (!EV.steps.length) { EV.f = inp.value.trim(); EV.steps.push(esc(f)); }
      if (EV.final) { toast("Finished - press Restart"); return; }
      var m = innermost(f), r, nf;
      if (m) {
        var part = f.slice(m.s, m.e); r = Engine.evalFormula("=" + part);
        if (r.error) { EV.steps.push('<span class="r8bad">' + esc(part) + " → " + esc(r.error) + "</span>"); EV.final = true; E.render(true); return; }
        nf = f.slice(0, m.s) + lit(r.value) + f.slice(m.e);
        EV.steps.push(esc(f.slice(0, m.s)) + '<mark>' + esc(part) + "</mark> → " + esc(nf)); EV.cur = nf;
      } else {
        r = Engine.evalFormula(f);
        EV.steps.push(r.error ? '<span class="r8bad">' + esc(r.error) + "</span>" : "<b>Result: " + esc(Engine.show(r.value)) + "</b>"); EV.final = true;
      }
      E.render(true);
    };
    $("#r8evr").onclick = function () { EV.f = inp.value.trim(); EV.steps = []; EV.cur = ""; EV.final = false; E.render(true); };
    all(".r8ex").forEach(function (b) { b.onclick = function () { EV.f = b.getAttribute("data-f"); EV.steps = []; EV.cur = ""; EV.final = false; E.render(true); }; });
  };

  /* ---------- stakeholder scenarios ---------- */
  var SC = null, S8 = typeof SCEN8 !== "undefined" ? SCEN8 : [];
  V.scen = function (i) {
    if (i === undefined) { var h = header("Stakeholder scenarios", "#/r8/tools") + '<div class="card muted">Real situations analysts face. Choose what you would do - each choice gets feedback and points.</div>'; S8.forEach(function (s, k) { var best = (R.scen || {})[s.id]; h += '<a class="card arow" href="#/r8/scen/' + k + '"><span class="big">💬</span><div><b>' + esc(s.t) + '</b><div class="muted">' + esc(s.intro) + (best != null ? " · best " + best + "/9" : "") + "</div></div></a>"; }); return h; }
    var s = S8.at(+i); if (!s) return header("Not found", "#/r8/scen");
    if (!SC || SC.i !== +i || SC.fresh) SC = { i: +i, node: s.nodes.at(0).at(0), score: 0, log: [] };
    var h2 = header(s.t, "#/r8/scen") + '<div class="card hero"><p>' + esc(s.intro) + "</p></div>";
    SC.log.forEach(function (l) { h2 += '<div class="card r8chat"><div class="muted">' + esc(l.who) + ": " + esc(l.q) + '</div><p><b>You:</b> ' + esc(l.a) + '</p><div class="' + (l.p === 3 ? "good" : l.p === 0 ? "err" : "r8mini") + '">' + esc(l.fb) + " (+" + l.p + ")</div></div>"; });
    if (SC.node === "end") {
      if (!R.scen) R.scen = {}; R.scen[s.id] = Math.max(R.scen[s.id] || 0, SC.score); E.save(); if (SC.score >= 8) D.confetti();
      return h2 + '<div class="card hero center"><h2>' + SC.score + ' / 9</h2><p>' + (SC.score >= 8 ? "Excellent stakeholder handling." : SC.score >= 5 ? "Good - review the feedback above." : "Re-read the feedback and try again.") + '</p><button class="btn" id="r8sa">Try again</button></div>';
    }
    var n = s.nodes.filter(function (x) { return x.at(0) === SC.node; }).at(0);
    return h2 + '<div class="card"><div class="muted">' + esc(n.at(1)) + '</div><h2 class="q">' + esc(n.at(2)) + "</h2>" + shuffle(n.at(3).map(function (c, k) { return k; })).map(function (k) { return '<button class="opt" data-k="' + k + '">' + esc(n.at(3).at(k).at(0)) + "</button>"; }).join("") + "</div>";
  };
  V.scen.after = function (i) {
    if (i === undefined || !SC) return; var s = S8.at(+i);
    var a = $("#r8sa"); if (a) { a.onclick = function () { SC.fresh = true; E.render(); SC.fresh = false; }; return; }
    var n = s.nodes.filter(function (x) { return x.at(0) === SC.node; }).at(0); if (!n) return;
    all(".opt").forEach(function (b) { b.onclick = function () { var c = n.at(3).at(+b.getAttribute("data-k")); SC.log.push({ who: n.at(1), q: n.at(2), a: c.at(0), fb: c.at(2), p: c.at(3) }); SC.score += c.at(3); SC.node = c.at(1); E.render(); }; });
  };

  /* ============================================================ STYLES */
  var css = document.createElement("style");
  css.textContent = [
    ".r8two{display:grid;grid-template-columns:1fr;gap:10px}@media (min-width:700px){.r8two{grid-template-columns:1fr 1fr}}",
    ".r8side{display:flex;flex-direction:column;gap:4px;min-height:190px}.r8side h2{margin:.2rem 0}.r8s1{background:linear-gradient(160deg,color-mix(in srgb,#F59E0B 22%,var(--card)),var(--card))}.r8s2{background:linear-gradient(160deg,color-mix(in srgb,#6366F1 22%,var(--card)),var(--card))}",
    ".r8chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.r8chip{border:1px solid var(--line);background:var(--card);color:var(--text);border-radius:999px;padding:6px 12px;font-size:.84rem;cursor:pointer;font-family:inherit}.r8chip.on{background:var(--brand);border-color:var(--brand);color:#fff}",
    ".r8tc{display:flex;gap:10px;align-items:flex-start;padding:11px 14px}.r8tc>div{flex:1;min-width:0}.r8dot{flex:0 0 12px;height:12px;border-radius:50%;margin-top:5px;background:var(--line)}.r8dot.due{background:var(--brand2)}.r8dot.learning{background:#3B82F6}.r8dot.known{background:var(--good)}",
    ".r8k{display:inline-block;font-size:.72rem;font-weight:700;border-radius:8px;padding:2px 8px;background:var(--line)}.k1{background:#F59E0B33;color:#F59E0B}.k2{background:#6366F133;color:#818CF8}.k3{background:#EF444433;color:#F87171}.k4{background:#0E9F8E33;color:#2DD4BF}.k5{background:#DB277733;color:#F472B6}",
    ".r8pts{padding-left:20px}.r8pts li{margin:5px 0}.r8qbox{background:var(--code);border-radius:12px;padding:12px;margin:10px 0}.r8ans{animation:r8in .25s}.hide{display:none}",
    ".r8rate{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px}.r8rate button{border:0;border-radius:10px;padding:10px 4px;color:#fff;font-weight:700;cursor:pointer;font-family:inherit}.r8rate small{display:block;font-weight:400;opacity:.85;font-size:.72rem}",
    ".r8rate button:nth-child(1){background:#DC2626}.r8rate button:nth-child(2){background:#F59E0B}.r8rate button:nth-child(3){background:#16A34A}.r8rate button:nth-child(4){background:#2563EB}",
    ".r8flash{min-height:260px;display:flex;flex-direction:column;gap:8px}.r8flash h2{font-size:1.15rem}",
    ".r8grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}.r8ac{display:flex;flex-direction:column;gap:3px;margin:0}",
    ".r8mc summary{cursor:pointer;font-weight:600;line-height:1.4}.r8ov{display:flex;flex-direction:column;padding:9px 0;border-bottom:1px solid var(--line);color:var(--text)}",
    ".r8stats4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px}.r8stats4 div{background:rgba(255,255,255,.12);border-radius:10px;padding:8px;text-align:center}.r8stats4 b{display:block;font-size:1.2rem}.r8stats4 span{font-size:.75rem}",
    ".r8ansz{min-height:50px;border:2px dashed var(--line);border-radius:10px;padding:6px;margin:8px 0;display:flex;flex-direction:column;gap:6px}.r8pool{display:flex;flex-direction:column;gap:6px;margin:8px 0}",
    ".r8pc{text-align:left;padding:9px 10px;border-radius:9px;border:1px solid var(--line);background:var(--code);color:var(--text);cursor:pointer;font-family:inherit}.r8pc.on{border-color:var(--brand)}.r8pc.right{background:var(--good);color:#fff}.r8pc.wrong{background:var(--bad);color:#fff}",
    ".r8match{display:grid;grid-template-columns:1fr 1fr;gap:8px}.r8match>div{display:flex;flex-direction:column;gap:6px}.r8m{text-align:left;padding:10px;border-radius:9px;border:1.5px solid var(--line);background:transparent;color:var(--text);cursor:pointer;min-height:44px;font-family:inherit}.r8m.sel{border-color:var(--brand2)}.r8m.right{background:var(--good);color:#fff;border-color:var(--good)}.r8m.wrong{background:var(--bad);color:#fff}",
    ".r8ord{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.r8ord span{font-size:.75rem;border-radius:8px;padding:3px 8px;background:var(--line)}.r8ord span.done{background:var(--good);color:#fff}.r8ord span.on{background:var(--brand2);color:#fff}",
    ".r8stage{animation:r8in .3s}.r8cnt{background:var(--brand);color:#fff;border-radius:999px;padding:2px 10px;font-weight:700;font-size:.85rem;white-space:nowrap}",
    ".r8jt{display:grid;grid-template-columns:1fr 1fr;gap:10px}.r8jt table,.r8jr{width:100%;border-collapse:collapse;font-size:.85rem}.r8jt td,.r8jt th,.r8jr td,.r8jr th{padding:6px;border-bottom:1px solid var(--line);text-align:left}",
    ".r8jt tr.in td{background:color-mix(in srgb,var(--good) 20%,transparent)}.r8jt tr.out td{opacity:.4}.r8jr tr{animation:r8pop .35s both}.r8null{color:var(--brand2);font-style:italic}",
    ".r8evs{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--line);animation:r8in .25s}.r8evs code{white-space:pre-wrap;word-break:break-all}.r8evs mark{background:color-mix(in srgb,var(--brand2) 45%,transparent);color:inherit;border-radius:4px;padding:0 2px}.r8bad{color:var(--bad)}",
    ".r8chat{animation:r8in .25s}"
  ].join("\n");
  document.head.appendChild(css);
  E.render();
})();
