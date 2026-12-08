/* round8a.js - Data Analyst Trainer, Round 8 part 1: professional UI layer (laptop sidebar layout,
   command palette search, bottom sheets, smooth motion), interactive Course Map (learning path ->
   area branches -> topics -> lesson), lesson deep-dives, notes and bookmarks, extra Power BI labs.
   Load AFTER round7c.js. Needs map8.js, deep8.js, rev8.js. Progress: "dat-r8-v1". */
(function () {
  "use strict";
  var main = document.getElementById("main");
  if (!main || !window.DAT7 || typeof TOPICS === "undefined" || typeof MAP8 === "undefined") return;
  var D = window.DAT7, esc = D.esc, header = D.header, bar = D.bar, toast = D.toast;
  var KEY = "dat-r8-v1", APPKEY = "dat-progress-v1";
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var R = load(KEY); R.bm = R.bm || {}; R.notes = R.notes || {}; R.srs = R.srs || {}; R.done = R.done || {};
  function save() { localStorage.setItem(KEY, JSON.stringify(R)); }
  function learned() { return load(APPKEY).learned || {}; }
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function areaOf(id) { var a = String(id).split(".").shift(); return a === "pd" ? "py" : a; }
  var TBY = {}; TOPICS.forEach(function (t) { TBY[t.at(0)] = t; });
  var AREA = {}; AREAS.forEach(function (a) { AREA[a.at(0)] = { id: a.at(0), name: a.at(1), icon: a.at(2) }; });

  /* ---------- deep notes index ---------- */
  var DEEP = {};
  (typeof DEEP8 !== "undefined" ? DEEP8 : []).forEach(function (d, i) { d.at(0).split(" ").forEach(function (id) { DEEP[id] = i; }); });

  /* ---------- course structure: every lesson placed in an area branch ---------- */
  var ORDER = MAP8.order.filter(function (a) { return AREA[a]; });
  AREAS.forEach(function (a) { if (ORDER.indexOf(a.at(0)) < 0) ORDER.push(a.at(0)); });
  var TREE = {};
  ORDER.forEach(function (a) {
    var used = {}, groups = (MAP8.groups[a] || []).map(function (g) {
      var ids = g.at(1).split(" ").filter(function (id) { return TBY[id] && !used[id]; });
      ids.forEach(function (id) { used[id] = 1; });
      return { name: g.at(0), ids: ids };
    }).filter(function (g) { return g.ids.length; });
    var rest = TOPICS.filter(function (t) { return areaOf(t.at(0)) === a && !used[t.at(0)]; }).map(function (t) { return t.at(0); });
    if (rest.length) groups.push({ name: "More topics", ids: rest });
    TREE[a] = groups;
  });
  function groupOf(id) { var a = areaOf(id), gs = TREE[a] || []; for (var i = 0; i < gs.length; i++) if (gs.at(i).ids.indexOf(id) >= 0) return i; return 0; }
  function areaProg(a) { var L = learned(), ids = TOPICS.filter(function (t) { return areaOf(t.at(0)) === a; }).map(function (t) { return t.at(0); }); return ids.length ? ids.filter(function (i) { return L[i]; }).length / ids.length : 0; }
  function ring(p, size) {
    var r = 15, c = 2 * Math.PI * r, d = Math.max(0, Math.min(1, p)) * c;
    return '<svg class="r8ring" viewBox="0 0 36 36" width="' + (size || 36) + '" height="' + (size || 36) + '"><circle cx="18" cy="18" r="15" class="r8rbg"/><circle cx="18" cy="18" r="15" class="r8rfg" stroke-dasharray="' + d.toFixed(1) + " " + c.toFixed(1) + '" transform="rotate(-90 18 18)"/></svg>';
  }

  /* ---------- shared registry for round8b ---------- */
  var V = {};
  window.DAT8 = { V: V, R: R, save: save, TREE: TREE, ORDER: ORDER, AREA: AREA, TBY: TBY, DEEP: DEEP, areaOf: areaOf, ring: ring, learned: learned, sheet: openSheet, closeSheet: closeSheet, render: function (k) { render(k); } };

  /* ============================================================ COURSE MAP */
  var MS = { a: null, g: 0 };
  V.map = function (a, g) {
    var L = learned(), tot = TOPICS.length, done = TOPICS.filter(function (t) { return L[t.at(0)]; }).length;
    if (a && TREE[a]) { MS.a = a; MS.g = Math.min(+g || 0, TREE[a].length - 1); } else if (!MS.a) MS.a = ORDER.at(0);
    var h = header("Course map", "#/home");
    h += '<div class="card hero r8maphero"><div class="r8mh">' + ring(done / tot, 64) + '<div><h2>Your learning path</h2><div class="muted">' + done + " of " + tot + " topics learned · " + ORDER.length + ' steps · tap a step, then a branch, then a topic</div></div></div></div>';
    h += '<div class="r8mapwrap"><div class="r8path" id="r8path">';
    ORDER.forEach(function (id, i) {
      var p = areaProg(id), ar = AREA[id];
      h += '<button type="button" class="r8step' + (id === MS.a ? " on" : "") + (p >= 1 ? " done" : "") + '" data-a="' + id + '"><span class="r8sn">' + (i + 1) + '</span><span class="r8si">' + ar.icon + '</span><span class="r8st"><b>' + esc(ar.name) + '</b><span class="muted">' + Math.round(p * 100) + "% · " + TOPICS.filter(function (t) { return areaOf(t.at(0)) === id; }).length + " topics</span></span>" + ring(p, 30) + "</button>";
    });
    h += '</div><div class="r8branch" id="r8branch"></div></div>';
    return h;
  };
  function drawBranch() {
    var a = MS.a, gs = TREE[a], ar = AREA[a], L = learned(), box = $("#r8branch"); if (!box) return;
    var g = gs.at(MS.g) || gs.at(0);
    var h = '<div class="r8tree"><svg class="r8wires" id="r8wires"></svg>';
    h += '<div class="r8col r8c0"><div class="r8node r8root" id="r8root"><span class="big">' + ar.icon + "</span><b>" + esc(ar.name) + '</b><span class="muted">' + esc(MAP8.why[a] || "") + "</span>" + bar(areaProg(a)) + '<a class="btn small" href="#/area/' + a + '">All lessons</a></div></div>';
    h += '<div class="r8col r8c1">' + gs.map(function (x, i) { var d = x.ids.filter(function (id) { return L[id]; }).length; return '<button type="button" class="r8node r8grp' + (i === MS.g ? " on" : "") + (d === x.ids.length ? " done" : "") + '" data-g="' + i + '"><b>' + esc(x.name) + '</b><span class="muted">' + d + "/" + x.ids.length + "</span></button>"; }).join("") + "</div>";
    h += '<div class="r8col r8c2">' + g.ids.map(function (id, k) { var t = TBY[id]; return '<button type="button" class="r8node r8leaf' + (L[id] ? " done" : "") + (R.bm[id] ? " bm" : "") + '" data-t="' + id + '" style="animation-delay:' + (k * 35) + 'ms"><span class="r8lk">' + (L[id] ? "✓" : k + 1) + "</span><span>" + esc(t.at(1)) + (DEEP[id] !== undefined ? ' <span class="r8tag">deep dive</span>' : "") + "</span></button>"; }).join("") + "</div></div>";
    box.innerHTML = h;
    all(".r8grp").forEach(function (b) { b.onclick = function () { MS.g = +b.getAttribute("data-g"); history.replaceState(null, "", "#/r8/map/" + MS.a + "/" + MS.g); drawBranch(); }; });
    all(".r8leaf").forEach(function (b) { b.onclick = function () { topicSheet(b.getAttribute("data-t")); }; });
    requestAnimationFrame(wires);
  }
  function wires() {
    var svg = $("#r8wires"), tree = $(".r8tree"); if (!svg || !tree) return;
    var wide = tree.offsetWidth >= 760; tree.classList.toggle("wide", wide);
    if (!wide) { svg.innerHTML = ""; return; }
    var tb = tree.getBoundingClientRect(), p = "";
    function pt(el, side) { var b = el.getBoundingClientRect(); return [side ? b.right - tb.left : b.left - tb.left, b.top - tb.top + b.height / 2]; }
    function curve(a, b, cls) { var mx = (a.at(0) + b.at(0)) / 2; return '<path class="' + cls + '" d="M' + a.at(0) + "," + a.at(1) + " C" + mx + "," + a.at(1) + " " + mx + "," + b.at(1) + " " + b.at(0) + "," + b.at(1) + '"/>'; }
    var root = $("#r8root"), on = $(".r8grp.on");
    all(".r8grp").forEach(function (g) { p += curve(pt(root, 1), pt(g, 0), g.classList.contains("on") ? "r8w on" : "r8w"); });
    if (on) all(".r8leaf").forEach(function (l) { p += curve(pt(on, 1), pt(l, 0), "r8w on"); });
    svg.setAttribute("width", tb.width); svg.setAttribute("height", tree.scrollHeight); svg.innerHTML = p;
  }
  V.map.after = function () {
    all(".r8step").forEach(function (b) { b.onclick = function () { MS.a = b.getAttribute("data-a"); MS.g = 0; history.replaceState(null, "", "#/r8/map/" + MS.a); all(".r8step").forEach(function (x) { x.classList.toggle("on", x === b); }); drawBranch(); b.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" }); }; });
    drawBranch();
    var on = $(".r8step.on"); if (on) on.scrollIntoView({ block: "nearest", inline: "center" });
  };
  window.addEventListener("resize", function () { if ($("#r8wires")) wires(); });

  /* ---------- topic sheet (opened from the map) ---------- */
  function topicSheet(id) {
    var t = TBY[id]; if (!t) return;
    var L = learned(), a = areaOf(id), labs = (D.labs || []).filter(function (l) { return (l.lessons || []).indexOf(id) >= 0; });
    var h = '<div class="muted">' + AREA[a].icon + " " + esc(AREA[a].name) + " › " + esc(TREE[a].at(groupOf(id)).name) + "</div><h2>" + esc(t.at(1)) + "</h2>";
    h += '<p>' + esc(t.at(2)) + '</p><p class="muted"><b>Why:</b> ' + esc(t.at(3)) + "</p>";
    if (t.at(7)) h += '<div class="r8mini warn">⚠️ ' + esc(t.at(7)) + "</div>";
    h += '<div class="row"><a class="btn" href="#/topic/' + id + '">📘 Open full lesson</a><a class="btn ghost" href="#/r7/check/' + id + '">✅ Check understanding</a><button type="button" class="btn ghost" id="r8bm">' + (R.bm[id] ? "★ Saved" : "☆ Save") + "</button></div>";
    if (DEEP[id] !== undefined) h += '<div class="r8mini tip">🔬 Has a deep dive: <b>' + esc(DEEP8.at(DEEP[id]).at(1)) + "</b></div>";
    if (labs.length) h += "<b>💻 Laptop labs</b>" + labs.map(function (l) { return '<a class="r8row" href="#/r7l/lab/' + l.id + '">' + l.icon + " " + esc(l.t) + "</a>"; }).join("");
    h += '<div class="muted">' + (L[id] ? "✓ You have learned this topic." : "Not learned yet.") + "</div>";
    openSheet(h);
    $("#r8bm").onclick = function () { if (R.bm[id]) delete R.bm[id]; else R.bm[id] = new Date().toISOString().slice(0, 10); save(); this.textContent = R.bm[id] ? "★ Saved" : "☆ Save"; var n = $('.r8leaf[data-t="' + id + '"]'); if (n) n.classList.toggle("bm", !!R.bm[id]); };
  }

  /* ============================================================ SHEET + COMMAND PALETTE */
  var sheetEl = null;
  function openSheet(html) {
    closeSheet(true);
    sheetEl = document.createElement("div"); sheetEl.className = "r8sheet";
    sheetEl.innerHTML = '<div class="r8back"></div><div class="r8panel" role="dialog" aria-modal="true"><div class="r8grab"></div><button type="button" class="r8x" aria-label="Close">✕</button><div class="r8body">' + html + "</div></div>";
    document.body.appendChild(sheetEl);
    requestAnimationFrame(function () { sheetEl.classList.add("open"); });
    sheetEl.querySelector(".r8back").onclick = function () { closeSheet(); };
    sheetEl.querySelector(".r8x").onclick = function () { closeSheet(); };
    sheetEl.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { closeSheet(true); }); });
  }
  function closeSheet(now) { if (!sheetEl) return; var el = sheetEl; sheetEl = null; if (now) { el.remove(); return; } el.classList.remove("open"); setTimeout(function () { el.remove(); }, 260); }
  window.addEventListener("hashchange", function () { closeSheet(true); closePal(); });

  var PAGES = [["🏠 Home", "#/home"], ["🗺️ Course map", "#/r8/map"], ["⚡ Interview revision", "#/r8/rev"], ["⭐ Top 100 interview topics", "#/r8/rev/top"], ["📚 All mini-topics", "#/r8/rev/mini"], ["🔁 Review due cards", "#/r8/rev/review"], ["📊 Power BI hub", "#/r8/pbi"], ["🛠️ Interactive tools", "#/r8/tools"], ["🧭 SQL step-through", "#/r8/step"], ["🔗 Join visualiser", "#/r8/joins"], ["🧮 Evaluate formula", "#/r8/eval"], ["💬 Stakeholder scenarios", "#/r8/scen"], ["⭐ Saved and notes", "#/r8/rev/saved"], ["🗓️ My learning plan", "#/r7"], ["🎯 Skill tracker", "#/r7/tracker"], ["💻 Laptop labs", "#/r7l"], ["🏗️ Portfolio projects", "#/r7p/projects"], ["📁 Datasets (CSV)", "#/r7p/data"], ["🧪 Data Studio", "#/r4"], ["🗄️ SQL Studio", "#/r4/sql"], ["📓 Python Notebook", "#/r4/nb"], ["⚡ DAX Measure Lab", "#/r4/dax"], ["🧪 DAX labs", "#/r4/labs"], ["🚀 Level up", "#/r3"], ["🏋️ Skill Gym", "#/r6/gym"], ["🔬 Skill audit", "#/r6/audit"], ["📚 Full syllabus", "#/r6/syllabus"], ["🌐 Explore & update", "#/r5"], ["📘 Learn", "#/learn"], ["💻 Practice", "#/practice/sql"], ["❓ Quiz", "#/quizpick"], ["📊 Progress", "#/me"]];
  function palItems() {
    var out = PAGES.map(function (p) { return { t: p.at(0), s: "Page", h: p.at(1) }; });
    TOPICS.forEach(function (t) { var a = AREA[areaOf(t.at(0))]; out.push({ t: t.at(1), s: (a ? a.icon + " " + a.name : "") + " · lesson", h: "#/topic/" + t.at(0), x: t.at(2) }); });
    (D.labs || []).forEach(function (l) { out.push({ t: l.t, s: "💻 Laptop lab · " + l.track, h: "#/r7l/lab/" + l.id }); });
    (D.projects || []).forEach(function (p) { out.push({ t: p.t, s: "🏗️ Portfolio project", h: "#/r7p/project/" + p.id }); });
    (typeof TOP100 !== "undefined" ? TOP100 : []).forEach(function (c, i) { out.push({ t: c.at(1), s: "⭐ Interview card", h: "#/r8/rev/card/" + i }); });
    return out;
  }
  var palEl = null, palList = [], palSel = 0;
  function openPal() {
    if (palEl) return;
    palEl = document.createElement("div"); palEl.className = "r8pal";
    palEl.innerHTML = '<div class="r8back"></div><div class="r8palbox"><input id="r8q" type="search" placeholder="Search lessons, labs, projects, pages…" autocomplete="off"><div id="r8res" class="r8res"></div><div class="muted r8hint">↑↓ to move · Enter to open · Esc to close</div></div>';
    document.body.appendChild(palEl); requestAnimationFrame(function () { palEl.classList.add("open"); });
    var items = palItems(), q = $("#r8q");
    function draw() {
      var words = q.value.toLowerCase().split(" ").filter(Boolean);
      palList = (words.length ? items.filter(function (it) { var s = (it.t + " " + it.s + " " + (it.x || "")).toLowerCase(); return words.every(function (w) { return s.indexOf(w) >= 0; }); }) : items.slice(0, 32)).slice(0, 40);
      palList.sort(function (a, b) { var w = words.join(" "); return (b.t.toLowerCase().indexOf(w) === 0) - (a.t.toLowerCase().indexOf(w) === 0); });
      palSel = 0;
      $("#r8res").innerHTML = palList.map(function (it, i) { return '<a class="r8pi' + (i === 0 ? " sel" : "") + '" href="' + it.h + '"><b>' + esc(it.t) + '</b><span class="muted">' + esc(it.s) + "</span></a>"; }).join("") || '<div class="muted">No results</div>';
    }
    q.addEventListener("input", draw);
    q.addEventListener("keydown", function (e) {
      var els = all(".r8pi");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); palSel = Math.max(0, Math.min(els.length - 1, palSel + (e.key === "ArrowDown" ? 1 : -1))); els.forEach(function (x, i) { x.classList.toggle("sel", i === palSel); }); if (els.at(palSel)) els.at(palSel).scrollIntoView({ block: "nearest" }); }
      if (e.key === "Enter" && palList.at(palSel)) { location.hash = palList.at(palSel).h; closePal(); }
    });
    palEl.querySelector(".r8back").onclick = closePal;
    draw(); setTimeout(function () { q.focus(); }, 30);
  }
  function closePal() { if (!palEl) return; var el = palEl; palEl = null; el.remove(); }
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); if (palEl) closePal(); else openPal(); }
    else if (e.key === "Escape") { closePal(); closeSheet(); }
    else if (e.key === "/" && !palEl && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "")) { e.preventDefault(); openPal(); }
  });
  D.openSearch = openPal;

  /* ============================================================ LESSON ENHANCER: deep dive, notes, bookmark */
  function deepHTML(i) {
    var d = DEEP8.at(i);
    return '<div class="card r8deep"><div class="pline"><h3>🔬 Deep dive: ' + esc(d.at(1)) + '</h3></div><ol class="r8steps">' + d.at(2).split("|").map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" +
      '<div class="r8mini"><b>At work:</b> ' + esc(d.at(3)) + '</div><div class="r8mini tip"><b>Try it:</b> ' + esc(d.at(4)) + "</div>" +
      '<details class="r8qa"><summary>🎤 Interview: ' + esc(d.at(5)) + "</summary><p>" + esc(d.at(6)) + "</p></details>" +
      '<div class="r8keys">' + d.at(7).split("|").map(function (k) { return "<span>✓ " + esc(k) + "</span>"; }).join("") + "</div></div>";
  }
  function patchTopic() {
    var h = location.hash || ""; if (h.indexOf("#/topic/") !== 0 || main.querySelector(".r8tools")) return;
    var id = h.replace("#/topic/", "").split("?").shift(), t = TBY[id]; if (!t) return;
    var first = main.querySelector(".card"); if (!first) return;
    var bar1 = document.createElement("div"); bar1.className = "r8tools";
    var a = areaOf(id);
    bar1.innerHTML = '<span class="muted">' + (AREA[a] ? AREA[a].icon + " " + esc(AREA[a].name) + " › " + esc(TREE[a].at(groupOf(id)).name) : "") + '</span><span class="r8tb"><a class="btn small ghost" href="#/r8/map/' + a + "/" + groupOf(id) + '">🗺️ Map</a><button type="button" class="btn small ghost" id="r8bmk">' + (R.bm[id] ? "★ Saved" : "☆ Save") + "</button></span>";
    first.parentNode.insertBefore(bar1, first);
    if (DEEP[id] !== undefined) { var dv = document.createElement("div"); dv.innerHTML = deepHTML(DEEP[id]); first.parentNode.insertBefore(dv.firstChild, first.nextSibling); }
    var nb = document.createElement("div"); nb.className = "card r8notes";
    nb.innerHTML = '<b>📝 My notes</b><textarea class="code" rows="3" placeholder="Write what you understood, an example from your work, or a question to revise later…">' + esc(R.notes[id] || "") + "</textarea>";
    var learnedBtn = main.querySelector("#learned");
    if (learnedBtn) learnedBtn.parentNode.insertBefore(nb, learnedBtn); else main.appendChild(nb);
    nb.querySelector("textarea").addEventListener("input", function () { if (this.value.trim()) R.notes[id] = this.value; else delete R.notes[id]; save(); });
    $("#r8bmk").onclick = function () { if (R.bm[id]) delete R.bm[id]; else R.bm[id] = new Date().toISOString().slice(0, 10); save(); this.textContent = R.bm[id] ? "★ Saved" : "☆ Save"; toast(R.bm[id] ? "Saved to your revision list" : "Removed"); };
  }

  /* ============================================================ HOME CARD, NAV, LABS */
  function homeCard() {
    var h = location.hash || "#/home";
    if (h !== "#/home" && h !== "#/" && h !== "#") return;
    if (main.querySelector(".r8home") || !main.querySelector(".hero")) return;
    var box = document.createElement("div"); box.className = "r8home";
    box.innerHTML = '<a class="r8big r8b1" href="#/r8/map"><span class="r8bi">🗺️</span><span><b>Course map</b><span>See the whole path: steps → branches → topics</span></span></a>' +
      '<a class="r8big r8b2" href="#/r8/rev"><span class="r8bi">⚡</span><span><b>Interview revision</b><span>Top 100 topics + all mini-topics, spaced review</span></span></a>' +
      '<a class="r8big r8b3" href="#/r8/pbi"><span class="r8bi">📊</span><span><b>Power BI hub</b><span>Checklist, practice and 21 laptop labs</span></span></a>' +
      '<button type="button" class="r8big r8b4" id="r8srch"><span class="r8bi">🔎</span><span><b>Search everything</b><span>Ctrl+K on laptop</span></span></button>';
    var hero = main.querySelector(".hero"); hero.parentNode.insertBefore(box, hero.nextSibling);
    $("#r8srch").onclick = openPal;
  }
  function addNav() {
    var nav = document.querySelector("nav"); if (!nav || nav.querySelector(".r8nav")) return;
    [["🗺️", "Course map", "#/r8/map"], ["⚡", "Revision", "#/r8/rev"], ["📊", "Power BI", "#/r8/pbi"], ["💻", "Laptop labs", "#/r7l"], ["🛠️", "Tools", "#/r8/tools"]].forEach(function (x) {
      var a = document.createElement("a"); a.className = "r8nav"; a.href = x.at(2); a.innerHTML = "<span>" + x.at(0) + "</span>" + x.at(1); nav.appendChild(a);
    });
    var s = document.createElement("a"); s.className = "r8nav r8navs"; s.href = "javascript:void(0)"; s.innerHTML = "<span>🔎</span>Search <kbd>Ctrl K</kbd>"; s.onclick = function (e) { e.preventDefault(); openPal(); }; nav.appendChild(s);
    var fab = document.createElement("button"); fab.type = "button"; fab.className = "r8fab"; fab.setAttribute("aria-label", "Search"); fab.textContent = "🔎"; fab.onclick = openPal; document.body.appendChild(fab);
  }
  if (D.labs && typeof PBI_LABS8 !== "undefined") {
    var have = {}; D.labs.forEach(function (l) { have[l.id] = 1; });
    var at = D.labs.map(function (l) { return l.track; }).lastIndexOf("Power BI") + 1;
    PBI_LABS8.forEach(function (l, i) { if (!have[l.id]) D.labs.splice(at + i, 0, l); });
    if ((location.hash || "").indexOf("#/r7l") === 0) setTimeout(function () { window.dispatchEvent(new HashChangeEvent("hashchange")); }, 0);
  }

  /* ============================================================ ROUTER */
  function current() { var h = location.hash || ""; if (h !== "#/r8" && h.indexOf("#/r8/") !== 0) return null; var p = h.split("?").shift().replace(/^#\/r8\/?/, "").split("/"); return { name: p.shift() || "map", a: p.shift(), b: p.shift() }; }
  function render(keep) {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.map, y = window.scrollY;
    main.innerHTML = v.call(null, c.a, c.b); if (v.after) v.after.call(null, c.a, c.b);
    main.classList.remove("r8in"); void main.offsetWidth; main.classList.add("r8in");
    all("nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#/r8/" + c.name); });
    window.scrollTo(0, keep ? y : 0);
  }
  window.addEventListener("hashchange", function () { render(); });
  new MutationObserver(function () { if (!current()) { homeCard(); patchTopic(); } }).observe(main, { childList: true });

  /* ============================================================ STYLES: professional layer */
  var css = document.createElement("style");
  css.textContent = [
    ":root{--r8sh:0 1px 2px rgba(0,0,0,.18),0 6px 22px rgba(0,0,0,.18);--r8ease:cubic-bezier(.2,.8,.2,1)}",
    "html{scroll-behavior:smooth}body{-webkit-font-smoothing:antialiased}",
    ".card{transition:transform .18s var(--r8ease),box-shadow .18s var(--r8ease),border-color .18s}",
    "@media (hover:hover){a.card:hover,.tile:hover,.r8big:hover{transform:translateY(-2px);box-shadow:var(--r8sh);border-color:var(--brand)}.btn:hover{filter:brightness(1.08)}}",
    ":focus-visible{outline:2px solid var(--brand2);outline-offset:2px;border-radius:8px}",
    ".top{backdrop-filter:saturate(1.4) blur(10px);-webkit-backdrop-filter:saturate(1.4) blur(10px);background:color-mix(in srgb,var(--bg) 82%,transparent)}",
    "main.r8in{animation:r8in .28s var(--r8ease)}@keyframes r8in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
    ".r8home{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}.r8big{display:flex;gap:10px;align-items:center;padding:14px;border-radius:16px;color:#fff;border:0;text-align:left;font:inherit;cursor:pointer;box-shadow:var(--r8sh);transition:transform .18s var(--r8ease)}",
    ".r8big b{display:block;font-size:1rem}.r8big span span{display:block;font-size:.78rem;opacity:.9}.r8bi{font-size:1.7rem}.r8big:active{transform:scale(.97)}",
    ".r8b1{background:linear-gradient(135deg,#1F3A5F,#0E9F8E)}.r8b2{background:linear-gradient(135deg,#7C3AED,#DB2777)}.r8b3{background:linear-gradient(135deg,#B45309,#F59E0B)}.r8b4{background:linear-gradient(135deg,#0F766E,#2563EB)}",
    ".r8ring .r8rbg{fill:none;stroke:rgba(148,163,184,.3);stroke-width:4}.r8ring .r8rfg{fill:none;stroke:var(--brand2);stroke-width:4;stroke-linecap:round;transition:stroke-dasharray .6s var(--r8ease)}.hero .r8ring .r8rfg{stroke:#fff}",
    ".r8mh{display:flex;gap:14px;align-items:center}.r8mh h2{margin:0}",
    ".r8path{display:flex;gap:10px;overflow-x:auto;padding:6px 2px 12px;scroll-snap-type:x proximity;position:relative}",
    ".r8step{flex:0 0 auto;scroll-snap-align:center;display:flex;gap:8px;align-items:center;padding:10px 12px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);color:var(--text);cursor:pointer;position:relative;transition:all .2s var(--r8ease);font:inherit;text-align:left}",
    ".r8step:not(:last-child)::after{content:'';position:absolute;right:-11px;top:50%;width:10px;height:2px;background:var(--line)}",
    ".r8step.on{border-color:var(--brand);box-shadow:0 0 0 3px color-mix(in srgb,var(--brand) 30%,transparent);transform:translateY(-2px)}.r8step.done{border-color:var(--good)}",
    ".r8sn{width:22px;height:22px;border-radius:50%;background:var(--brand);color:#fff;font-size:.75rem;display:flex;align-items:center;justify-content:center;font-weight:700}.r8si{font-size:1.3rem}.r8st b{display:block;font-size:.85rem;white-space:nowrap}.r8st .muted{font-size:.72rem}",
    ".r8tree{position:relative;display:flex;flex-direction:column;gap:12px}.r8wires{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}.r8w{fill:none;stroke:var(--line);stroke-width:1.6}.r8w.on{stroke:var(--brand);stroke-width:2.2}",
    ".r8col{display:flex;flex-direction:column;gap:8px}.r8c1{flex-direction:row;flex-wrap:wrap}",
    ".r8node{background:var(--card);border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;color:var(--text);font:inherit;text-align:left;cursor:pointer;transition:all .18s var(--r8ease);position:relative;z-index:1}",
    ".r8root{display:flex;flex-direction:column;gap:4px;cursor:default;background:linear-gradient(135deg,var(--card),color-mix(in srgb,var(--brand) 18%,var(--card)))}.r8root .btn{align-self:flex-start;margin-top:6px}",
    ".r8grp{display:flex;gap:8px;align-items:center}.r8grp.on{background:var(--brand);border-color:var(--brand);color:#fff}.r8grp.on .muted{color:#e0fffb}.r8grp.done:not(.on){border-color:var(--good)}",
    ".r8leaf{display:flex;gap:10px;align-items:center;animation:r8pop .3s var(--r8ease) both}.r8leaf:hover{border-color:var(--brand)}.r8leaf.done .r8lk{background:var(--good);color:#fff}.r8leaf.bm{border-left:4px solid var(--brand2)}",
    "@keyframes r8pop{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}",
    ".r8lk{min-width:26px;height:26px;border-radius:50%;background:var(--line);display:flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:700}",
    ".r8c2{border-left:2px solid var(--line);padding-left:12px;margin-left:6px}.r8tag{font-size:.68rem;background:color-mix(in srgb,var(--brand2) 25%,transparent);color:var(--brand2);border-radius:8px;padding:1px 6px;margin-left:4px}",
    ".r8tree.wide{display:grid;grid-template-columns:240px 230px 1fr;gap:0 46px;align-items:start}.r8tree.wide .r8c1{flex-direction:column;flex-wrap:nowrap}.r8tree.wide .r8c2{border-left:0;padding-left:0;margin-left:0}",
    ".r8sheet{position:fixed;inset:0;z-index:80}.r8back{position:absolute;inset:0;background:rgba(2,6,23,.55);opacity:0;transition:opacity .25s}.r8sheet.open .r8back{opacity:1}",
    ".r8panel{position:absolute;left:0;right:0;bottom:0;max-height:86vh;overflow:auto;background:var(--card);border-radius:20px 20px 0 0;padding:14px 18px 28px;transform:translateY(100%);transition:transform .28s var(--r8ease);box-shadow:var(--r8sh)}.r8sheet.open .r8panel{transform:none}",
    ".r8grab{width:44px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 10px}.r8x{position:absolute;right:12px;top:10px;border:0;background:var(--line);color:var(--text);width:32px;height:32px;border-radius:50%;cursor:pointer}",
    ".r8mini{background:var(--code);border-radius:10px;padding:9px 12px;margin:8px 0;font-size:.9rem}.r8mini.warn{border-left:3px solid var(--bad)}.r8mini.tip{border-left:3px solid var(--brand)}.r8row{display:block;padding:8px 0;border-bottom:1px solid var(--line);color:var(--text)}",
    ".r8pal{position:fixed;inset:0;z-index:90}.r8pal .r8back{opacity:1}.r8palbox{position:absolute;left:50%;top:10vh;transform:translateX(-50%);width:min(640px,94vw);background:var(--card);border:1px solid var(--line);border-radius:16px;box-shadow:var(--r8sh);overflow:hidden;animation:r8in .2s var(--r8ease)}",
    "#r8q{width:100%;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--text);font-size:1.05rem;padding:16px 18px;outline:none}.r8res{max-height:56vh;overflow:auto}.r8pi{display:flex;flex-direction:column;padding:10px 18px;color:var(--text);border-left:3px solid transparent}.r8pi.sel,.r8pi:hover{background:color-mix(in srgb,var(--brand) 16%,transparent);border-left-color:var(--brand)}.r8hint{padding:8px 18px;font-size:.75rem}",
    ".r8tools{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:8px 0;flex-wrap:wrap}.r8tb{display:flex;gap:6px}",
    ".r8deep h3{margin:.2rem 0}.r8steps{padding-left:20px;margin:6px 0}.r8steps li{margin:6px 0}.r8qa summary{font-weight:600;cursor:pointer;padding:8px 0}.r8keys{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.r8keys span{background:color-mix(in srgb,var(--good) 22%,transparent);border-radius:9px;padding:3px 9px;font-size:.8rem}",
    ".r8nav,.r8navs{display:none!important}kbd{font:600 .68rem ui-monospace,monospace;border:1px solid var(--line);border-radius:5px;padding:1px 5px;margin-left:6px;color:var(--muted)}",
    ".r8fab{position:fixed;right:16px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:40;width:50px;height:50px;border-radius:50%;border:0;background:var(--brand);color:#fff;font-size:1.3rem;box-shadow:var(--r8sh);cursor:pointer;transition:transform .18s}.r8fab:active{transform:scale(.92)}",
    "@media (min-width:1024px){",
    " body{padding-left:236px}",
    " nav{left:0;top:0;bottom:0;right:auto;width:236px;flex-direction:column;justify-content:flex-start;padding:16px 10px;gap:2px;border-top:0;border-right:1px solid var(--line);overflow-y:auto}",
    " nav::before{content:'📊 DA Trainer';font-weight:800;font-size:1.05rem;padding:6px 12px 14px;color:var(--text)}",
    " nav a,.r8nav,.r8navs{display:flex!important;flex:0 0 auto;flex-direction:row;align-items:center;gap:10px;text-align:left;padding:10px 12px;border-radius:10px;font-size:.92rem}",
    " nav a span{font-size:1.15rem;display:inline}nav a:hover{background:color-mix(in srgb,var(--brand) 12%,transparent)}nav a.on{background:color-mix(in srgb,var(--brand) 20%,transparent)}nav a.on::before{display:none}",
    " .r8nav:first-of-type{margin-top:12px;border-top:1px solid var(--line);border-radius:0 0 10px 10px;padding-top:14px}",
    " main{max-width:1120px;padding:0 28px 60px}.top{margin:0 -28px 6px;padding:16px 28px}",
    " .grid2{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}.grid3{grid-template-columns:repeat(6,1fr)}.r8home{grid-template-columns:repeat(4,1fr)}",
    " #toast{bottom:30px}.r8fab{display:none}",
    " .r8panel{left:auto;top:0;width:460px;max-height:none;border-radius:0;transform:translateX(100%)}.r8grab{display:none}",
    "}",
    "@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}html{scroll-behavior:auto}}"
  ].join("\n");
  document.head.appendChild(css);

  addNav();
  if (current()) render(); else { homeCard(); patchTopic(); }
})();
