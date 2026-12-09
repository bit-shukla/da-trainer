/* round10b.js - Data Analyst Trainer, Round 10 part 2: one clean Home dashboard (replaces the stack of
   cards from earlier rounds; classic Home still available), Check for updates (gets the newest version
   without clearing the cache - progress is never touched), and a Health check page.
   Load LAST (after round10.js). Settings: "dat-r10b-v1". */
(function () {
  "use strict";
  var main = document.getElementById("main");
  if (!main) return;
  var KEY = "dat-r10b-v1";
  var EXPECTED = ["content.js", "content2.js", "content3.js", "content4.js", "map8.js", "deep8.js", "rev8.js", "lap9.js", "engine.js", "app.js", "round3.js", "round4.js", "round5.js", "round6.js", "round7a.js", "round7b.js", "round7c.js", "round8a.js", "round8b.js", "round9a.js", "round9b.js", "round10.js", "round10b.js", "sqlbank11.js", "round11.js"];
  var ERRS = [];
  window.addEventListener("error", function (e) { ERRS.push((e.filename ? e.filename.split("/").pop() + ": " : "") + (e.message || "error")); });
  window.addEventListener("unhandledrejection", function (e) { ERRS.push("Promise: " + ((e.reason && e.reason.message) || String(e.reason))); });

  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var S = load(KEY);
  function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function header(t, back) { return '<div class="top">' + (back ? '<a class="back" href="' + back + '">‹</a>' : "") + "<h1>" + esc(t) + "</h1></div>"; }
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.className = "show"; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ""; }, 2600); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function bar(p) { return '<div class="bar"><span style="width:' + Math.round(Math.max(0, Math.min(1, p)) * 100) + '%"></span></div>'; }
  function ring(p, size, label) {
    var r = 26, c = 2 * Math.PI * r, d = Math.max(0, Math.min(1, p)) * c;
    return '<svg class="r10ring" viewBox="0 0 64 64" width="' + size + '" height="' + size + '"><circle cx="32" cy="32" r="26" class="bg"/><circle cx="32" cy="32" r="26" class="fg" stroke-dasharray="' + d.toFixed(1) + " " + c.toFixed(1) + '" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">' + esc(label) + "</text></svg>";
  }
  function isHome() { var h = location.hash || ""; return h === "" || h === "#" || h === "#/" || h === "#/home"; }
  function areaOf(id) { var a = String(id).split(".").shift(); return a === "pd" ? "py" : a; }

  /* ============================================================ HOME DASHBOARD */
  function data() {
    var P = load("dat-progress-v1"), L = P.learned || {}, X = P.ex || {};
    var tops = typeof TOPICS !== "undefined" ? TOPICS : [], ids = {};
    tops.forEach(function (t) { ids[t.at(0)] = 1; });
    var learned = Object.keys(L).filter(function (k) { return L[k] && ids[k]; }).length;
    var exTotal = (typeof SQL_EX !== "undefined" ? SQL_EX.length : 0) + (typeof PY_EX !== "undefined" ? PY_EX.length : 0) + (typeof XL_EX !== "undefined" ? XL_EX.length : 0);
    var srs = (window.DAT8 && window.DAT8.R && window.DAT8.R.srs) || load("dat-r8-v1").srs || {}, t = today();
    var due = Object.keys(srs).filter(function (k) { return srs[k] && srs[k].due && srs[k].due <= t; }).length;
    var streak = P.streak && P.streak.last && (P.streak.last === t || Math.round((new Date(t) - new Date(P.streak.last)) / 864e5) === 1) ? P.streak.n || 0 : 0;
    return { P: P, L: L, learned: learned, total: tops.length, ex: Object.keys(X).filter(function (k) { return X[k]; }).length, exTotal: exTotal, due: due, streak: streak, last: P.last };
  }
  function greet() { var h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }
  function planCard() {
    var N = window.DAT9, p = N && N.active ? N.active() : null;
    if (!p) {
      var P = load("dat-progress-v1"), start = P.start ? new Date(P.start + "T00:00:00") : new Date(), day = Math.min(90, Math.max(1, Math.floor((Date.now() - start) / 864e5) + 1));
      return '<div class="r10card r10plan"><div class="r10ph"><div><span class="r10eye">No personal plan yet</span><h2>Plan your learning</h2><p>Pick 1 day, 10 days, 1 month or any period - the app chooses the topics, laptop tasks and revision that fit.</p></div></div><div class="r10acts"><a class="btn" href="#/r9/new">Create a plan</a><a class="btn ghost" href="#/day/' + day + '">Classic plan · day ' + day + " of 90</a></div></div>";
    }
    var d = N.dayOf(p), pr = N.prog(p), td = p.items.filter(function (it) { return it.day === d; });
    var tdn = td.filter(function (it) { return N.itemDone(it, p); }).length, late = p.items.filter(function (it) { return it.day < d && !N.itemDone(it, p); }).length;
    var list = td.slice().sort(function (a, b) { return N.itemDone(a, p) - N.itemDone(b, p); }).slice(0, 4);
    var h = '<div class="r10card r10plan"><div class="r10ph">' + ring(pr.pct, 74, Math.round(pr.pct * 100) + "%") + '<div><span class="r10eye">Day ' + d + " of " + p.days + (late ? " · " + late + " to catch up" : " · on track") + "</span><h2>" + esc(p.name) + '</h2><p>Today ' + tdn + " of " + td.length + " done</p></div></div>";
    h += '<div class="r10today">' + (list.length ? list.map(function (it) { var dn = N.itemDone(it, p); return '<a class="r10ti' + (dn ? " done" : "") + '" href="' + N.itemLink(it) + '"><span class="r10ck">' + (dn ? "✓" : "") + '</span><span class="r10ic">' + (N.TICON ? N.TICON[it.t] || "•" : "•") + "</span><span class=\"r10tt\">" + esc(it.title) + '</span><span class="r10mn">' + it.mins + "m</span></a>"; }).join("") : '<div class="r10muted">Nothing scheduled today - review due cards or catch up.</div>') + "</div>";
    return h + '<div class="r10acts"><a class="btn" href="#/r9/today">Open today</a><a class="btn ghost" href="#/r9/plans">My plans</a></div></div>';
  }
  var TILES = [["#/r8/map", "🗺️", "Course map"], ["#/r8/rev", "⚡", "Revision"], ["#/practice/sql", "💻", "Practice"], ["#/r9/laptop", "🖥️", "Laptop learning"], ["#/r8/pbi", "📊", "Power BI"], ["#/r9/mock", "🎤", "Mock interview"], ["#/r4", "🧪", "Data Studio"], ["#/r3", "🚀", "Level up"]];
  var MORE = [["Learn", [["#/learn", "📘", "All lessons"], ["#/r8/rev/top", "⭐", "Top 100 topics"], ["#/r8/rev/mini", "📚", "Mini-topics"], ["#/quizpick", "❓", "Quizzes"], ["#/cardpick", "🃏", "Flashcards"], ["#/interview", "🎙️", "Interview Q&A"]]],
    ["Practise", [["#/r6/gym", "🏋️", "Skill Gym"], ["#/r6/daily", "🔁", "Daily 5"], ["#/r4/sql", "🗄️", "SQL Studio"], ["#/r4/nb", "📓", "Python notebook"], ["#/r4/labs", "⚡", "DAX labs"], ["#/r8/tools", "🛠️", "Interactive tools"]]],
    ["Build", [["#/r7l", "🧪", "Laptop labs"], ["#/r7p/projects", "🏗️", "Portfolio projects"], ["#/r6/projects", "📦", "Real-world projects"], ["#/r3/cases", "🧩", "Case studies"], ["#/r7p/data", "📁", "Datasets"], ["#/r8/scen", "💬", "Stakeholder scenarios"]]],
    ["Track", [["#/r9/report", "📈", "Weekly report"], ["#/r7/tracker", "🎯", "Skill tracker"], ["#/r6/audit", "🔬", "Skill audit"], ["#/r3/skills", "🏅", "Badges"], ["#/me", "📊", "Progress"], ["#/plan", "📅", "Classic 90 days"]]],
    ["Explore and settings", [["#/r5", "🌐", "Explore & update"], ["#/r6/syllabus", "📋", "Full syllabus"], ["#/r10/backup", "💾", "Backup"], ["#/r11/update", "🔄", "Check for updates"], ["#/r11/health", "🩺", "Health check"]]]];
  function dashHTML() {
    var D = data(), bk = load("dat-r10-v1"), bdays = bk.last ? Math.floor((Date.now() - new Date(bk.last)) / 864e5) : null;
    var h = '<div class="r10head"><div><div class="r10hi">' + greet() + ' 👋</div><div class="r10date">' + new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) + '</div></div><div class="r10hb">' + (D.streak ? '<span class="r10fire">🔥 ' + D.streak + "</span>" : "") + '<button type="button" class="r10icon" id="r10s" aria-label="Search">🔎</button></div></div>';
    if (S.upd) h += '<a class="r10banner" href="#/r11/update">✨ A new version is available - tap to update</a>';
    h += planCard();
    if (D.last && D.last.h) h += '<a class="r10card r10cont" href="' + esc(D.last.h) + '"><span class="r10play">▶</span><span><span class="r10eye">Continue where you left off</span><b>' + esc(D.last.t) + "</b></span></a>";
    h += '<div class="r10stats"><a href="#/me"><b>' + D.learned + '<small>/' + D.total + '</small></b><span>lessons</span></a><a href="#/practice/sql"><b>' + D.ex + "<small>/" + D.exTotal + '</small></b><span>exercises</span></a><a href="#/r8/rev/review/all"><b>' + D.due + '</b><span>cards due</span></a><a href="#/r9/report"><b>' + (D.streak || 0) + "</b><span>day streak</span></a></div>";
    if (D.learned + D.ex > 0 && (bdays === null || bdays >= 7)) h += '<a class="r10card r10bk" href="#/r10/backup"><span>💾</span><span><b>' + (bdays === null ? "Back up your progress" : "Last backup " + bdays + " days ago") + '</b><span class="r10muted">Progress is stored only on this device</span></span><span class="btn small">Back up</span></a>';
    h += '<div class="r10sec">Quick actions</div><div class="r10tiles">' + TILES.map(function (t) { return '<a href="' + t.at(0) + '"><span>' + t.at(1) + "</span>" + esc(t.at(2)) + "</a>"; }).join("") + "</div>";
    if (typeof AREAS !== "undefined" && typeof TOPICS !== "undefined") {
      var areas = AREAS.map(function (a) { var ids = TOPICS.filter(function (t) { return areaOf(t.at(0)) === a.at(0); }); var n = ids.filter(function (t) { return D.L[t.at(0)]; }).length; return { id: a.at(0), name: a.at(1), icon: a.at(2), p: ids.length ? n / ids.length : 0, n: n, t: ids.length }; });
      h += '<div class="r10sec">Progress by area</div><div class="r10areas">' + areas.map(function (a) { return '<a href="#/r8/map/' + a.id + '" title="' + esc(a.name) + '">' + ring(a.p, 52, Math.round(a.p * 100) + "%") + "<span>" + a.icon + " " + esc(a.name.split(" ").shift()) + "</span></a>"; }).join("") + "</div>";
    }
    h += '<div class="r10sec">Everything</div>' + MORE.map(function (g, i) { return '<details class="r10more"' + (i === 0 ? "" : "") + "><summary>" + esc(g.at(0)) + '</summary><div class="r10grid">' + g.at(1).map(function (x) { return '<a href="' + x.at(0) + '"><span>' + x.at(1) + "</span>" + esc(x.at(2)) + "</a>"; }).join("") + "</div></details>"; }).join("");
    h += '<div class="r10foot"><a href="#/r11/update">🔄 Check for updates</a><a href="#/r11/health">🩺 Health check</a><button type="button" id="r10classic">Classic home</button></div>';
    return h;
  }
  function mountDash() {
    if (S.classic) {
      if (isHome() && !main.querySelector(".r10back") && main.querySelector(".hero")) {
        var b = document.createElement("button"); b.type = "button"; b.className = "btn small ghost r10back"; b.textContent = "✨ Switch to the new Home";
        b.onclick = function () { S.classic = false; save(); location.reload(); };
        var top = main.querySelector(".top"); if (top) top.parentNode.insertBefore(b, top.nextSibling); else main.insertBefore(b, main.firstChild);
      }
      return;
    }
    if (!isHome() || main.querySelector(".r10dash") || !main.querySelector(".hero")) { main.classList.toggle("r10on", !!main.querySelector(".r10dash")); return; }
    var box = document.createElement("div"); box.className = "r10dash"; box.innerHTML = dashHTML();
    main.insertBefore(box, main.firstChild); main.classList.add("r10on");
    var s = $("#r10s"); if (s) s.onclick = function () { if (window.DAT7 && window.DAT7.openSearch) window.DAT7.openSearch(); else location.hash = "#/learn"; };
    var c = $("#r10classic"); if (c) c.onclick = function () { S.classic = true; save(); location.reload(); };
  }

  /* ============================================================ UPDATES */
  function serverVersion() {
    return fetch("sw.js?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }).then(function (t) { var m = t.match(/CACHE\s*=\s*.(dat[\w.-]+)./); return m ? m.at(1) : "unknown"; });
  }
  function localVersion() {
    if (!window.caches) return Promise.resolve("none");
    return caches.keys().then(function (ks) { var d = ks.filter(function (k) { return k.indexOf("dat") === 0; }).sort(function (a, b) { return num(b) - num(a); }); return d.length ? d.at(0) : "none"; });
  }
  function num(v) { var m = String(v).match(/(\d+)\D*$/); return m ? +m.at(1) : 0; }
  function scriptList() { return all("script[src]").map(function (s) { return s.getAttribute("src"); }); }
  function hardUpdate(btn) {
    if (btn) { btn.disabled = true; btn.textContent = "Updating…"; }
    var files = ["./", "index.html", "sw.js", "manifest.json", "style.css"].concat(scriptList());
    var refetch = Promise.all(files.map(function (f) { return fetch(f, { cache: "reload" }).catch(function () { return null; }); }));
    var wipe = Promise.all([
      window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : null,
      navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }) : null
    ]);
    wipe.then(function () { return refetch; }).then(function () {
      S.upd = false; S.updated = new Date().toISOString(); save();
      sessionStorage.setItem("dat-r10b-msg", "Updated to the latest version ✓ (your progress is unchanged)");
      location.reload();
    }).catch(function (e) { toast("Update failed: " + e.message); if (btn) { btn.disabled = false; btn.textContent = "Update now"; } });
  }
  function quietCheck() {
    if (sessionStorage.getItem("dat-r10b-chk")) return; sessionStorage.setItem("dat-r10b-chk", "1");
    Promise.all([serverVersion(), localVersion()]).then(function (v) {
      var sv = v.at(0), lv = v.at(1), newer = sv !== "unknown" && lv !== "none" && sv !== lv && num(sv) > num(lv);
      if (newer !== !!S.upd) { S.upd = newer; save(); if (isHome()) { var d = main.querySelector(".r10dash"); if (d) { d.remove(); mountDash(); } } }
    }).catch(function () { /* offline */ });
  }

  /* ============================================================ HEALTH CHECK */
  var V = {};
  V.update = function () {
    var h = header("Check for updates", "#/home");
    h += '<div class="card hero"><h2>🔄 App version</h2><div id="r11v" class="muted">Checking…</div></div>';
    h += '<div class="card"><p>Use <b>Update now</b> whenever you change files on GitHub or something looks old. It downloads the newest files and keeps <b>all your progress</b> (lessons, plans, notes, backups).</p><button class="btn ok" id="r11up">Update now</button></div>';
    h += '<div class="card muted">Tip: after committing to GitHub, wait for the green tick in the Actions tab (1-2 min) before updating. Remember to raise the CACHE number in sw.js with every change.</div>';
    return h;
  };
  V.update.after = function () {
    $("#r11up").onclick = function () { hardUpdate(this); };
    Promise.all([serverVersion().catch(function () { return "offline"; }), localVersion()]).then(function (v) {
      var sv = v.at(0), lv = v.at(1), box = $("#r11v"); if (!box) return;
      var state = sv === "offline" ? "You are offline - connect to the internet to check." : lv === "none" ? "Running directly from the internet (no offline copy yet)." : sv === lv ? "✓ You have the latest version." : num(sv) > num(lv) ? "✨ A newer version is available." : "Versions differ - tap Update now.";
      box.innerHTML = "<p><b>" + state + "</b></p>This device: <b>" + esc(lv) + "</b> · On GitHub: <b>" + esc(sv) + "</b>" + (S.updated ? "<br>Last updated " + esc(new Date(S.updated).toLocaleString()) : "");
      if (sv !== "offline" && sv !== lv && lv !== "none") { S.upd = num(sv) > num(lv); save(); }
    });
  };
  function feature(name, test) { var ok = false; try { ok = !!test(); } catch (e) { ok = false; } return { name: name, ok: ok }; }
  V.health = function () {
    var h = header("Health check", "#/home");
    h += '<div class="card hero"><h2>🩺 App health</h2><div id="r11sum" class="muted">Running checks…</div></div><div id="r11body"></div><button class="btn wide ghost" id="r11copy">📋 Copy report (send it to me if something is wrong)</button>';
    return h;
  };
  V.health.after = function () {
    var srcs = scriptList(), names = srcs.map(function (s) { return s.split("?").shift().split("/").pop(); });
    var missing = EXPECTED.filter(function (f) { return names.indexOf(f) < 0; }), extra = names.filter(function (f) { return EXPECTED.indexOf(f) < 0; });
    var dupes = names.filter(function (f, i) { return names.indexOf(f) !== i; });
    var order = [], pos = names.map(function (f) { return EXPECTED.indexOf(f); }).filter(function (i) { return i >= 0; });
    for (var i = 1; i < pos.length; i++) if (pos.at(i) < pos.at(i - 1)) order.push(EXPECTED.at(pos.at(i)) + " is above " + EXPECTED.at(pos.at(i - 1)));
    var tops = typeof TOPICS !== "undefined" ? TOPICS : [], has = function (id) { return tops.some(function (t) { return t.at(0) === id; }); };
    var feats = [
      feature("Lessons - base (content.js)", function () { return tops.length > 0 && typeof AREAS !== "undefined"; }),
      feature("Lessons - expansion (content2.js)", function () { return has("sql.rankfns"); }),
      feature("Lessons - gap fill (content3.js)", function () { return has("found.lifecycle"); }),
      feature("Finance & insurance lessons (content4.js)", function () { return has("fin.overview"); }),
      feature("Practice engine (engine.js)", function () { return typeof Engine !== "undefined"; }),
      feature("Explore & coverage (round5.js)", function () { return window.DAT_SKILLS; }),
      feature("Laptop labs and projects (round7a/b)", function () { return window.DAT7 && window.DAT7.labs; }),
      feature("Course map data (map8.js)", function () { return typeof MAP8 !== "undefined"; }),
      feature("Deep dives (deep8.js)", function () { return typeof DEEP8 !== "undefined"; }),
      feature("Top 100 revision (rev8.js)", function () { return typeof TOP100 !== "undefined"; }),
      feature("Course map and revision (round8a/b)", function () { return window.DAT8; }),
      feature("Laptop tasks data (lap9.js)", function () { return typeof LAP9 !== "undefined"; }),
      feature("Plans and laptop learning (round9a/b)", function () { return window.DAT9; }),
      feature("Full backup (round10.js)", function () { return window.DAT10; })
    ];
    var ex = (typeof SQL_EX !== "undefined" ? SQL_EX.length : 0) + (typeof PY_EX !== "undefined" ? PY_EX.length : 0) + (typeof XL_EX !== "undefined" ? XL_EX.length : 0);
    var counts = [["Lessons", tops.length, 306], ["Exercises", ex, 186], ["Quiz questions", typeof QUIZ !== "undefined" ? QUIZ.length : 0, 182], ["Laptop labs", window.DAT7 && window.DAT7.labs ? window.DAT7.labs.length : 0, 43], ["Top 100 cards", typeof TOP100 !== "undefined" ? TOP100.length : 0, 100]];
    var lsBytes = 0; for (var k = 0; k < localStorage.length; k++) { var kk = localStorage.key(k); lsBytes += kk.length + (localStorage.getItem(kk) || "").length; }
    Promise.all([serverVersion().catch(function () { return "offline"; }), localVersion(), Promise.all(srcs.map(function (s) { return fetch(s, { method: "HEAD", cache: "no-store" }).then(function (r) { return r.ok; }, function () { return null; }); })), navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve(null)]).then(function (r) {
      var sv = r.at(0), lv = r.at(1), reach = r.at(2), est = r.at(3), broken = srcs.filter(function (s, i) { return reach.at(i) === false; });
      var problems = missing.length + extra.length + dupes.length + order.length + broken.length + feats.filter(function (f) { return !f.ok; }).length + ERRS.length;
      $("#r11sum").innerHTML = "<p><b>" + (problems ? "⚠️ " + problems + " problem(s) found - see below" : "✓ Everything looks healthy") + "</b></p>Version on this device: " + esc(lv) + " · on GitHub: " + esc(sv) + (sv !== "offline" && lv !== "none" && sv !== lv ? ' · <a href="#/r11/update">Update now</a>' : "");
      var h = '<div class="card"><h3>Files (' + srcs.length + " loaded)</h3>";
      h += row("All expected files present", !missing.length, missing.length ? "Missing: " + missing.join(", ") : "");
      h += row("Files in the right order", !order.length, order.join("; "));
      h += row("No duplicate files", !dupes.length, dupes.join(", "));
      h += row("All files reachable on GitHub", !broken.length, broken.length ? "Not found (404): " + broken.join(", ") : reach.indexOf(null) >= 0 ? "Some files could not be checked (offline)" : "");
      if (extra.length) h += row("Extra files", true, extra.join(", "));
      h += '</div><div class="card"><h3>Features</h3>' + feats.map(function (f) { return row(f.name, f.ok, f.ok ? "" : "Not loaded - check the file exists and is in index.html"); }).join("") + "</div>";
      h += '<div class="card"><h3>Content</h3>' + counts.map(function (c) { return row(c.at(0) + ": " + c.at(1), c.at(1) >= c.at(2), c.at(1) < c.at(2) ? "Expected about " + c.at(2) + " - a content or round file may be old or missing" : ""); }).join("") + "</div>";
      h += '<div class="card"><h3>Device</h3>' + row("Saved progress: " + Math.round(lsBytes / 1024) + " KB", true, "") + (est ? row("Storage used: " + Math.round((est.usage || 0) / 1048576) + " MB of " + Math.round((est.quota || 0) / 1048576) + " MB", true, "") : "") + row("Offline support (service worker)", !!(navigator.serviceWorker && navigator.serviceWorker.controller), navigator.serviceWorker && navigator.serviceWorker.controller ? "" : "Not active yet - reload once") + row("Errors since the app opened: " + ERRS.length, !ERRS.length, ERRS.slice(0, 5).join(" | ")) + "</div>";
      $("#r11body").innerHTML = h;
      V.health.report = ["DA Trainer health report " + new Date().toLocaleString(), "Device version: " + lv + " | GitHub: " + sv, "Files loaded: " + names.join(", "), "Missing: " + (missing.join(", ") || "none"), "Order problems: " + (order.join("; ") || "none"), "Duplicates: " + (dupes.join(", ") || "none"), "Not found: " + (broken.join(", ") || "none"), "Features missing: " + (feats.filter(function (f) { return !f.ok; }).map(function (f) { return f.name; }).join(", ") || "none"), "Counts: " + counts.map(function (c) { return c.at(0) + " " + c.at(1); }).join(", "), "Errors: " + (ERRS.join(" | ") || "none"), "Browser: " + navigator.userAgent].join("\n");
    });
    $("#r11copy").onclick = function () { if (!V.health.report) { toast("Still checking…"); return; } if (navigator.clipboard) navigator.clipboard.writeText(V.health.report).then(function () { toast("Report copied"); }); };
  };
  function row(label, ok, note) { return '<div class="r11row"><span class="r11dot ' + (ok ? "ok" : "bad") + '">' + (ok ? "✓" : "!") + "</span><span><b>" + esc(label) + "</b>" + (note ? '<span class="r10muted">' + esc(note) + "</span>" : "") + "</span></div>"; }

  /* ============================================================ ROUTER, NAV, STYLES */
  function current() { var h = location.hash || ""; if (h.indexOf("#/r11/") !== 0 && h !== "#/r11") return null; return h.replace(/^#\/r11\/?/, "").split("/").shift() || "health"; }
  function render() {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c) ? V[c] : V.health;
    main.classList.remove("r10on"); main.innerHTML = v(); if (v.after) v.after();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", render);
  new MutationObserver(function () { if (!current()) mountDash(); }).observe(main, { childList: true });
  var nav = document.querySelector("nav");
  if (nav && !nav.querySelector(".r11nav")) { var l = document.createElement("a"); l.className = "r8nav r11nav"; l.href = "#/r11/update"; l.innerHTML = "<span>🔄</span>Updates"; var srch = nav.querySelector(".r8navs"); if (srch) nav.insertBefore(l, srch); else nav.appendChild(l); }

  var css = document.createElement("style");
  css.textContent = [
    "main.r10on>*:not(.r10dash):not(.top){display:none!important}main.r10on>.top{display:none}",
    ".r10dash{padding-top:14px;animation:r10in .3s ease}@keyframes r10in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
    ".r10head{display:flex;justify-content:space-between;align-items:center;margin:4px 0 14px}.r10hi{font-size:1.35rem;font-weight:800}.r10date{color:var(--muted);font-size:.88rem}.r10hb{display:flex;gap:8px;align-items:center}",
    ".r10fire{background:color-mix(in srgb,var(--brand2) 20%,var(--card));border:1px solid var(--brand2);color:var(--text);border-radius:999px;padding:5px 11px;font-weight:700;font-size:.9rem}",
    ".r10icon{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--card);font-size:1.1rem;cursor:pointer;color:var(--text)}",
    ".r10card{display:block;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;margin:12px 0;color:var(--text);text-decoration:none}",
    ".r10plan{background:linear-gradient(145deg,var(--navy,#1F3A5F),var(--brand));color:#fff;border:0;box-shadow:0 10px 30px rgba(0,0,0,.25)}.r10plan p{margin:.2rem 0;opacity:.92}.r10plan h2{margin:.15rem 0;font-size:1.25rem}",
    ".r10ph{display:flex;gap:14px;align-items:center}.r10eye{font-size:.76rem;text-transform:uppercase;letter-spacing:.06em;opacity:.85;font-weight:700}",
    ".r10ring .bg{fill:none;stroke:rgba(148,163,184,.28);stroke-width:7}.r10ring .fg{fill:none;stroke:var(--brand2);stroke-width:7;stroke-linecap:round;transition:stroke-dasharray .8s ease}.r10ring text{font:800 14px system-ui;fill:currentColor}.r10plan .r10ring .fg{stroke:#fff}",
    ".r10today{margin:12px 0 4px;background:rgba(255,255,255,.1);border-radius:14px;padding:4px 10px}.r10ti{display:flex;gap:10px;align-items:center;padding:9px 0;color:#fff;border-bottom:1px solid rgba(255,255,255,.14)}.r10ti:last-child{border-bottom:0}",
    ".r10ck{flex:0 0 22px;height:22px;border-radius:7px;border:2px solid rgba(255,255,255,.7);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:.8rem}.r10ti.done .r10ck{background:#fff;color:var(--brand)}.r10ti.done .r10tt{text-decoration:line-through;opacity:.7}",
    ".r10tt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.r10mn{font-size:.75rem;opacity:.8}.r10muted{display:block;color:var(--muted);font-size:.84rem}.r10plan .r10muted{color:#e0fffb}",
    ".r10acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.r10plan .btn{background:#fff;color:var(--navy,#1F3A5F)}.r10plan .btn.ghost{background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.75)}",
    ".r10cont{display:flex;gap:12px;align-items:center}.r10cont>span:last-child{display:flex;flex-direction:column;min-width:0}.r10play{flex:0 0 42px;height:42px;border-radius:50%;background:var(--brand2);color:#fff;display:flex;align-items:center;justify-content:center}",
    ".r10stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}.r10stats a{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 4px;text-align:center;color:var(--text)}.r10stats b{display:block;font-size:1.25rem}.r10stats small{font-size:.7rem;color:var(--muted);font-weight:600}.r10stats span{font-size:.72rem;color:var(--muted)}",
    ".r10bk{display:flex;gap:12px;align-items:center;border-left:4px solid var(--brand2)}.r10bk>span:nth-child(2){flex:1;display:flex;flex-direction:column}.r10bk>span:first-child{font-size:1.5rem}",
    ".r10banner{display:block;background:linear-gradient(90deg,#7C3AED,#DB2777);color:#fff;border-radius:12px;padding:10px 14px;font-weight:700;margin-bottom:10px}",
    ".r10sec{font-weight:800;font-size:.95rem;margin:18px 2px 8px}",
    ".r10tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.r10tiles a{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 4px;text-align:center;color:var(--text);font-size:.74rem;font-weight:600;transition:transform .15s}.r10tiles a:active{transform:scale(.95)}.r10tiles span{display:block;font-size:1.45rem;margin-bottom:3px}",
    ".r10areas{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x proximity}.r10areas a{flex:0 0 auto;scroll-snap-align:start;display:flex;flex-direction:column;align-items:center;gap:2px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:8px 10px;color:var(--text);font-size:.72rem;min-width:76px}",
    ".r10more{background:var(--card);border:1px solid var(--line);border-radius:14px;margin:8px 0;padding:0 14px}.r10more summary{padding:12px 0;font-weight:700;cursor:pointer}",
    ".r10grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding-bottom:12px}.r10grid a{text-align:center;font-size:.74rem;color:var(--text);padding:8px 2px;border-radius:10px;background:var(--code,#0B1220)}.r10grid span{display:block;font-size:1.25rem}",
    ".r10foot{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;margin:20px 0 10px;font-size:.82rem}.r10foot button{background:none;border:0;color:var(--muted);cursor:pointer;font:inherit;text-decoration:underline}",
    ".r11row{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--line)}.r11row>span:last-child{display:flex;flex-direction:column}.r11dot{flex:0 0 22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:800;color:#fff}.r11dot.ok{background:var(--good)}.r11dot.bad{background:var(--bad)}",
    "@media (min-width:1024px){.r10tiles{grid-template-columns:repeat(8,1fr)}.r10grid{grid-template-columns:repeat(6,1fr)}.r10dash{max-width:980px}}"
  ].join("\n");
  document.head.appendChild(css);

  var msg = sessionStorage.getItem("dat-r10b-msg"); if (msg) { sessionStorage.removeItem("dat-r10b-msg"); setTimeout(function () { toast(msg); }, 700); }
  setTimeout(quietCheck, 3000);
  if (current()) render(); else mountDash();
})();
