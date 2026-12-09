/* round10.js - Data Analyst Trainer, Round 10: full backup and restore of EVERYTHING the app saves
   (lessons, exercises, quizzes, plans, laptop tasks, labs, projects, revision cards, notes, drafts,
   mock interviews, settings). Backup file, backup code, share, merge or replace restore with preview,
   automatic daily backups on the device, undo last restore, and backup reminders.
   Load LAST (after round9b.js). Settings: "dat-r10-v1". */
(function () {
  "use strict";
  var main = document.getElementById("main");
  if (!main) return;
  var SET = "dat-r10-v1", FORMAT = "da-trainer-backup", VERSION = 1;
  var PREFIXES = ["dat-", "draft-", "play-", "r3draft-", "r4draft-", "r6d-", "r7d-"];

  /* ---------- small helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function header(t, back) { return '<div class="top">' + (back ? '<a class="back" href="' + back + '">‹</a>' : "") + "<h1>" + esc(t) + "</h1></div>"; }
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.className = "show"; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ""; }, 2600); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function stamp() { var d = new Date(); return today() + "_" + ("0" + d.getHours()).slice(-2) + ("0" + d.getMinutes()).slice(-2); }
  function niceDate(iso) { try { return new Date(iso).toLocaleString(); } catch (e) { return iso; } }
  function daysSince(iso) { return iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 864e5) : Infinity; }
  function kb(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function loadSet() { try { return JSON.parse(localStorage.getItem(SET)) || {}; } catch (e) { return {}; } }
  var S = loadSet(); if (S.auto === undefined) S.auto = true;
  function saveSet() { localStorage.setItem(SET, JSON.stringify(S)); }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }

  /* ---------- what is an app key ---------- */
  function isAppKey(k) { if (k.indexOf("dat-r10-") === 0) return false; return PREFIXES.some(function (p) { return k.indexOf(p) === 0; }); }
  function readAll(opts) {
    var keys = {}, n = 0;
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i); if (!isAppKey(k)) continue;
      var raw = localStorage.getItem(k), val;
      try { val = JSON.parse(raw); } catch (e) { val = raw; }
      if (k === "dat-r5-v1" && val && typeof val === "object" && !(opts && opts.withCache)) { val = Object.assign({}, val); delete val.cache; }
      keys[k] = val; n++;
    }
    return { keys: keys, n: n };
  }

  /* ---------- summary of a backup (or of the current device) ---------- */
  function cnt(o) { return o && typeof o === "object" ? Object.keys(o).filter(function (k) { return o[k]; }).length : 0; }
  function summary(keys) {
    var g = function (k) { var v = keys[k]; return v && typeof v === "object" ? v : {}; };
    var p = g("dat-progress-v1"), r3 = g("dat-r3-v1"), r4 = g("dat-r4-v1"), r5 = g("dat-r5-v1"), r6 = g("dat-r6-v1"), r7a = g("dat-r7a-v1"), r7b = g("dat-r7b-v1"), r7c = g("dat-r7c-v1"), r8 = g("dat-r8-v1"), r9 = g("dat-r9-v1");
    var drafts = Object.keys(keys).filter(function (k) { return k.indexOf("dat-") !== 0; }).length;
    var done = function (o) { return Object.keys(o || {}).filter(function (k) { return o[k] && (o[k].done || o[k].ok || o[k] === 1 || o[k] === true || typeof o[k] === "string"); }).length; };
    return [
      ["📘", "Lessons learned", cnt(p.learned)], ["✏️", "Exercises solved", cnt(p.ex)], ["❓", "Quiz best scores", cnt(p.quiz)], ["📅", "90-day plan days done", cnt(p.days)],
      ["🔥", "Streak (days)", (p.streak && p.streak.n) || 0], ["🗓️", "Learning plans", (r9.plans || []).length], ["💻", "Laptop topic tasks", cnt(r9.lap)],
      ["🧪", "Laptop labs done", cnt(r7b.done)], ["🏗️", "Portfolio projects done", done(r7a.proj) + done(r6.proj) + done(r3.proj)], ["🧩", "Case studies done", done(r3.cases)],
      ["🏋️", "Skill Gym drills passed", done(r6.drills)], ["⚡", "DAX labs solved", cnt(r4.labs)], ["⭐", "Revision cards studied", cnt(r8.srs)],
      ["📝", "Notes", cnt(r8.notes) + cnt(r9.notes) + cnt(r7b.notes)], ["🔖", "Saved topics", cnt(r8.bm)], ["🎤", "Mock interviews", (r9.mocks || []).length],
      ["📌", "Study list items", (r5.list || []).length], ["🎯", "Lesson checks taken", cnt(r7c.checks)], ["🏅", "Badges earned", cnt(r3.badges)], ["📄", "Drafts and saved code", drafts]
    ];
  }
  function summaryHTML(keys, other) {
    var a = summary(keys), b = other ? summary(other) : null;
    return '<div class="r10sum">' + a.map(function (r, i) {
      var cmp = b ? '<span class="muted"> now ' + b.at(i).at(2) + "</span>" : "";
      return '<div class="r10row' + (r.at(2) ? "" : " zero") + '"><span>' + r.at(0) + " " + esc(r.at(1)) + "</span><b>" + r.at(2) + cmp + "</b></div>";
    }).join("") + "</div>";
  }

  /* ---------- build, encode and decode backups ---------- */
  function buildBackup(opts) {
    var r = readAll(opts), payload = JSON.stringify(r.keys);
    return { format: FORMAT, version: VERSION, created: new Date().toISOString(), device: deviceName(), app: location.origin + location.pathname, count: r.n, checksum: hash(payload), keys: r.keys };
  }
  function deviceName() { var u = navigator.userAgent || ""; return (/Android/i.test(u) ? "Android" : /iPhone|iPad/i.test(u) ? "iPhone/iPad" : /Windows/i.test(u) ? "Windows" : /Mac/i.test(u) ? "Mac" : "Device") + (window.matchMedia && matchMedia("(display-mode: standalone)").matches ? " app" : " browser"); }
  function bytesToB64(bytes) { var s = "", CH = 0x8000; for (var i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); return btoa(s); }
  function b64ToBytes(b64) { var bin = atob(b64), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  function streamBytes(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function toCode(obj) {
    var json = JSON.stringify(obj), bytes = new TextEncoder().encode(json);
    if (window.CompressionStream) return streamBytes(bytes, new CompressionStream("gzip")).then(function (z) { return "DAT1:" + bytesToB64(z); });
    return Promise.resolve("DAT0:" + bytesToB64(bytes));
  }
  function parseInput(text) {
    text = String(text || "").trim().replace(/\s+/g, " ");
    if (!text) return Promise.reject(new Error("Nothing to restore - paste a backup code or choose a backup file."));
    var codeMatch = text.match(/DAT([01]):([A-Za-z0-9+\/=\s]+)/);
    var p;
    if (text.charAt(0) === "{") p = Promise.resolve(text);
    else if (codeMatch) {
      var b64 = codeMatch.at(2).replace(/\s+/g, ""), bytes;
      try { bytes = b64ToBytes(b64); } catch (e) { return Promise.reject(new Error("The backup code is damaged or incomplete. Copy the whole code again.")); }
      if (codeMatch.at(1) === "1") {
        if (!window.DecompressionStream) return Promise.reject(new Error("This browser cannot open compressed codes. Use a backup FILE instead, or update Chrome."));
        p = streamBytes(bytes, new DecompressionStream("gzip")).then(function (u) { return new TextDecoder().decode(u); }, function () { throw new Error("The backup code is incomplete - it was probably cut off when copying. Use the backup file instead."); });
      } else p = Promise.resolve(new TextDecoder().decode(bytes));
    } else {
      try { var old = JSON.parse(decodeURIComponent(escape(atob(text)))); if (old && old.learned) return Promise.resolve({ format: FORMAT, version: 0, created: "", device: "old backup code", count: 1, keys: { "dat-progress-v1": old }, legacy: true }); } catch (e) { /* not an old code */ }
      return Promise.reject(new Error("This is not a DA Trainer backup. Backup codes start with DAT1: or DAT0:."));
    }
    return p.then(function (json) {
      var obj; try { obj = JSON.parse(json); } catch (e) { throw new Error("The backup is damaged (invalid data)."); }
      if (!obj || obj.format !== FORMAT || !obj.keys) throw new Error("This file is not a DA Trainer backup.");
      if (obj.checksum && hash(JSON.stringify(obj.keys)) !== obj.checksum) throw new Error("The backup failed its integrity check - it may be incomplete or edited.");
      return obj;
    });
  }

  /* ---------- merge: keep the best of both ---------- */
  function isObj(x) { return x && typeof x === "object" && !Array.isArray(x); }
  function mergeVal(a, b) {
    if (a === undefined || a === null || a === "") return b;
    if (b === undefined || b === null || b === "") return a;
    if (Array.isArray(a) && Array.isArray(b)) {
      var withId = a.concat(b).every(function (x) { return isObj(x) && x.id !== undefined; });
      if (withId) { var map = {}, order = []; a.concat(b).forEach(function (x) { if (!map[x.id]) { order.push(x.id); map[x.id] = x; } else map[x.id] = mergeVal(map[x.id], x); }); return order.map(function (id) { return map[id]; }); }
      var seen = {}, out = []; a.concat(b).forEach(function (x) { var k = JSON.stringify(x); if (!seen[k]) { seen[k] = 1; out.push(x); } }); return out;
    }
    if (isObj(a) && isObj(b)) { var o = {}; Object.keys(a).forEach(function (k) { o[k] = a[k]; }); Object.keys(b).forEach(function (k) { o[k] = k in a ? mergeVal(a[k], b[k]) : b[k]; }); return o; }
    if (typeof a === "number" && typeof b === "number") return Math.max(a, b);
    if (typeof a === "boolean" || typeof b === "boolean") return !!(a || b);
    if (typeof a === "string" && typeof b === "string" && /^\d{4}-\d{2}-\d{2}/.test(a) && /^\d{4}-\d{2}-\d{2}/.test(b)) return a < b ? a : b;
    return a;
  }

  /* ---------- write to storage ---------- */
  function writeKeys(keys, mode) {
    var cur = readAll({ withCache: true }).keys;
    if (mode === "replace") Object.keys(cur).forEach(function (k) { if (!(k in keys)) localStorage.removeItem(k); });
    Object.keys(keys).forEach(function (k) {
      var v = mode === "merge" && k in cur ? mergeVal(cur[k], keys[k]) : keys[k];
      if (k === "dat-r5-v1" && isObj(v) && isObj(cur[k]) && cur[k].cache && !v.cache) { v = Object.assign({}, v); v.cache = cur[k].cache; }
      localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
    });
  }

  /* ---------- automatic backups on this device (IndexedDB) ---------- */
  var DBN = "dat-backups", ST = "snaps";
  function idb() { return new Promise(function (ok, bad) { if (!window.indexedDB) { bad(new Error("no indexedDB")); return; } var r = indexedDB.open(DBN, 1); r.onupgradeneeded = function () { r.result.createObjectStore(ST, { keyPath: "id" }); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { bad(r.error); }; }); }
  function tx(mode, fn) { return idb().then(function (db) { return new Promise(function (ok, bad) { var t = db.transaction(ST, mode), st = t.objectStore(ST), res = fn(st); t.oncomplete = function () { ok(res && res.result !== undefined ? res.result : res); }; t.onerror = function () { bad(t.error); }; }); }); }
  function listSnaps() { return tx("readonly", function (st) { return st.getAll(); }).then(function (r) { return (r || []).sort(function (a, b) { return a.created < b.created ? 1 : -1; }); }); }
  function putSnap(kind, label) {
    var b = buildBackup();
    if (!b.count) return Promise.resolve(null);
    var snap = { id: kind + "-" + (kind === "auto" ? today() : Date.now()), kind: kind, label: label, created: b.created, data: b };
    return tx("readwrite", function (st) { st.put(snap); }).then(function () { return listSnaps(); }).then(function (list) {
      var autos = list.filter(function (s) { return s.kind === "auto"; }).slice(7), safety = list.filter(function (s) { return s.kind === "safety"; }).slice(3);
      return tx("readwrite", function (st) { autos.concat(safety).forEach(function (s) { st.delete(s.id); }); });
    }).then(function () { return snap; });
  }
  function delSnap(id) { return tx("readwrite", function (st) { st.delete(id); }); }
  function autoBackup() {
    if (!S.auto) return;
    listSnaps().then(function (list) { if (!list.some(function (s) { return s.id === "auto-" + today(); })) return putSnap("auto", "Automatic daily backup"); }).catch(function () { /* IndexedDB unavailable */ });
  }

  /* ---------- restore flow ---------- */
  var PENDING = null;
  function doRestore(obj, mode) {
    return putSnap("safety", "Before restore (" + niceDate(new Date().toISOString()) + ")").catch(function () { return null; }).then(function () {
      writeKeys(obj.keys, mode);
      S.lastRestore = { at: new Date().toISOString(), mode: mode, from: obj.created || "" }; saveSet();
      sessionStorage.setItem("dat-r10-msg", mode === "merge" ? "Backup merged - your progress is restored." : "Backup restored - everything replaced.");
      location.hash = "#/home"; location.reload();
    });
  }
  function download(obj, name) {
    var blob = new Blob([JSON.stringify(obj)], { type: "application/json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function markBackedUp(how) { S.last = new Date().toISOString(); S.lastHow = how; saveSet(); }

  /* ============================================================ VIEWS */
  var V = {};
  V.backup = function () {
    var cur = buildBackup(), size = JSON.stringify(cur).length, ds = daysSince(S.last);
    var h = header("Backup and restore", "#/home");
    h += '<div class="card hero"><h2>💾 Everything is saved on this device only</h2><p>Lessons, exercises, plans, laptop tasks, labs, projects, revision cards, notes and drafts live in this browser/app. Clearing app data, uninstalling or changing phone deletes them - unless you keep a backup.</p><div class="muted">' + (S.last ? "Last backup: " + niceDate(S.last) + " (" + (ds === 0 ? "today" : ds + " day(s) ago") + ")" : "You have never made a full backup.") + " · " + cur.count + " items · " + kb(size) + "</div></div>";
    h += '<div class="card"><h3>1. Make a backup</h3><div class="r10btns"><button class="btn" id="r10file">⬇ Download backup file</button><button class="btn ghost" id="r10share">📤 Share backup (WhatsApp, Drive, email)</button><button class="btn ghost" id="r10code">📋 Copy backup code</button></div><p class="muted">Best: download the file and keep a copy in Google Drive or email it to yourself. The code is handy for small backups but can get cut off in some apps.</p><textarea id="r10codebox" class="code hide" rows="4" readonly></textarea></div>';
    h += '<div class="card"><h3>2. Restore or move to another device</h3><div class="r10btns"><label class="btn ghost r10pick">📂 Choose backup file<input type="file" id="r10in" accept=".json,.txt,application/json,text/plain" hidden></label></div><textarea id="r10paste" class="code" rows="3" placeholder="…or paste a backup code here (starts with DAT1:)"></textarea><button class="btn small" id="r10check">Check backup</button><div id="r10prev"></div></div>';
    h += '<div class="card"><h3>3. Automatic backups on this device</h3><label class="r10tog"><input type="checkbox" id="r10auto"' + (S.auto ? " checked" : "") + '> Save an automatic backup once a day (last 7 kept)</label><p class="muted">These protect you from mistakes (like a wrong restore) but are deleted together with the app data - keep a downloaded file too.</p><div id="r10snaps" class="muted">Loading…</div></div>';
    if (S.lastRestore) h += '<div class="card"><b>Last restore:</b> ' + esc(niceDate(S.lastRestore.at)) + " (" + esc(S.lastRestore.mode) + ') · <button type="button" class="btn small ghost" id="r10undo">↩ Undo last restore</button></div>';
    h += '<details class="card"><summary><b>What is on this device now</b></summary>' + summaryHTML(cur.keys) + "</details>";
    h += '<div class="card muted"><b>Moving phone ↔ laptop:</b> on the old device tap <b>Download backup file</b> or <b>Share</b> → send it to yourself → on the new device open this page → <b>Choose backup file</b> → <b>Merge</b>. Merge keeps the best of both (nothing is lost); Replace makes the device an exact copy of the backup.</div>';
    return h;
  };
  function showPreview(obj) {
    PENDING = obj;
    var cur = readAll().keys, box = $("#r10prev");
    box.innerHTML = '<div class="card r10ok"><b>✓ Valid backup</b><div class="muted">Created ' + esc(obj.created ? niceDate(obj.created) : "unknown") + " on " + esc(obj.device || "unknown device") + " · " + Object.keys(obj.keys).length + " items" + (obj.legacy ? " · old-style code (lessons and exercises only)" : "") + "</div>" + summaryHTML(obj.keys, cur) +
      '<div class="r10btns"><button class="btn ok" id="r10merge">🔀 Merge (recommended)</button><button class="btn r10danger" id="r10replace">♻️ Replace everything</button></div><p class="muted"><b>Merge</b> combines the backup with what is on this device and keeps the best of both. <b>Replace</b> deletes this device\'s progress and uses only the backup. A safety copy is saved first either way, so you can undo.</p></div>';
    $("#r10merge").onclick = function () { doRestore(PENDING, "merge"); };
    $("#r10replace").onclick = function () { if (confirm("Replace ALL progress on this device with the backup? (A safety copy is kept so you can undo.)")) doRestore(PENDING, "replace"); };
  }
  function drawSnaps() {
    var box = $("#r10snaps"); if (!box) return;
    listSnaps().then(function (list) {
      if (!list.length) { box.innerHTML = "No automatic backups yet."; return; }
      box.innerHTML = list.map(function (s) {
        var sm = summary(s.data.keys);
        return '<div class="r10snap"><div><b>' + (s.kind === "safety" ? "🛟 " : "🕘 ") + esc(s.label) + '</b><div class="muted">' + esc(niceDate(s.created)) + " · " + sm.at(0).at(2) + " lessons · " + sm.at(1).at(2) + " exercises · " + sm.at(5).at(2) + ' plans</div></div><span class="r10sb"><button type="button" class="btn small ghost r10sr" data-id="' + esc(s.id) + '">Restore</button><button type="button" class="btn small ghost r10sd" data-id="' + esc(s.id) + '">⬇</button></span></div>';
      }).join("");
      all(".r10sr").forEach(function (b) { b.onclick = function () { var s = list.filter(function (x) { return x.id === b.getAttribute("data-id"); }).at(0); window.scrollTo(0, 0); showPreview(s.data); $("#r10prev").scrollIntoView({ behavior: "smooth" }); }; });
      all(".r10sd").forEach(function (b) { b.onclick = function () { var s = list.filter(function (x) { return x.id === b.getAttribute("data-id"); }).at(0); download(s.data, "da-trainer-" + s.id + ".json"); }; });
    }).catch(function () { box.textContent = "Automatic backups are not available in this browser (private mode?)."; });
  }
  V.backup.after = function () {
    $("#r10file").onclick = function () { var b = buildBackup(); download(b, "da-trainer-backup_" + stamp() + ".json"); markBackedUp("file"); toast("Backup file downloaded"); setTimeout(render, 300); };
    $("#r10share").onclick = function () {
          $("#r10share").onclick = function () {
      var b = buildBackup(), name = "da-trainer-backup_" + stamp() + ".txt";
      var file = new File([JSON.stringify(b)], name, { type: "text/plain" });
      function shareCode() {
        toCode(b).then(function (code) {
          if (navigator.share) navigator.share({ title: "DA Trainer backup", text: code }).then(function () { markBackedUp("share"); toast("Backup code shared"); }, function () { download(b, name); markBackedUp("file"); toast("Saved the backup file to Downloads instead"); });
          else { download(b, name); markBackedUp("file"); toast("Saved the backup file to Downloads"); }
        });
      }
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "DA Trainer backup" }).then(function () { markBackedUp("share"); toast("Backup shared"); }, function (e) { if (!e || e.name !== "AbortError") shareCode(); });
      } else shareCode();
    };
    };
    $("#r10code").onclick = function () {
      toCode(buildBackup()).then(function (code) {
        var box = $("#r10codebox"); box.value = code; box.classList.remove("hide"); box.select();
        var done = function () { markBackedUp("code"); toast("Backup code copied (" + kb(code.length) + ") - paste it somewhere safe"); };
        if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, function () { toast("Select the code above and copy it manually"); }); else done();
      });
    };
    $("#r10in").onchange = function () {
      var f = this.files && this.files.item(0); if (!f) return;
      f.text().then(parseInput).then(showPreview).catch(function (e) { $("#r10prev").innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
      this.value = "";
    };
    $("#r10check").onclick = function () { parseInput($("#r10paste").value).then(showPreview).catch(function (e) { $("#r10prev").innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); };
    $("#r10auto").onchange = function () { S.auto = this.checked; saveSet(); if (S.auto) autoBackup(); toast(S.auto ? "Daily automatic backups on" : "Automatic backups off"); };
    var u = $("#r10undo"); if (u) u.onclick = function () {
      listSnaps().then(function (list) { var s = list.filter(function (x) { return x.kind === "safety"; }).at(0); if (!s) { toast("No safety copy found"); return; } if (confirm("Undo the last restore and go back to " + niceDate(s.created) + "?")) { writeKeys(s.data.keys, "replace"); S.lastRestore = null; saveSet(); sessionStorage.setItem("dat-r10-msg", "Last restore undone."); location.reload(); } });
    };
    drawSnaps();
  };

  /* ============================================================ HOME REMINDER, PROGRESS LINK, NAV */
  function hasProgress() { try { var p = JSON.parse(localStorage.getItem("dat-progress-v1")) || {}; return cnt(p.learned) + cnt(p.ex) > 0 || !!localStorage.getItem("dat-r9-v1"); } catch (e) { return false; } }
  function patch() {
    var h = location.hash || "#/home";
    if ((h === "#/home" || h === "#/" || h === "#") && !main.querySelector(".r10rem") && main.querySelector(".hero") && hasProgress() && daysSince(S.last) >= 7) {
      var c = document.createElement("a"); c.className = "card r10rem"; c.href = "#/r10/backup";
      c.innerHTML = '<span class="big">💾</span><div><b>' + (S.last ? "Last full backup " + daysSince(S.last) + " days ago" : "Back up your progress") + '</b><div class="muted">Everything is stored only on this device. Download a backup file in one tap.</div></div><span class="btn small">Back up</span>';
      var hero = main.querySelector(".hero"); hero.parentNode.insertBefore(c, hero.nextSibling);
    }
    if (h === "#/me" && !main.querySelector(".r10me")) {
      var m = document.createElement("a"); m.className = "card r10me r10rem"; m.href = "#/r10/backup";
      m.innerHTML = '<span class="big">💾</span><div><b>Full backup and restore</b><div class="muted">Backs up EVERYTHING (plans, labs, revision, notes…). The older backup code below only covers lessons and exercises.</div></div><span class="btn small">Open</span>';
      var first = main.querySelector(".card"); if (first) first.parentNode.insertBefore(m, first);
    }
  }
  var nav = document.querySelector("nav");
  if (nav && !nav.querySelector(".r10nav")) { var l = document.createElement("a"); l.className = "r8nav r10nav"; l.href = "#/r10/backup"; l.innerHTML = "<span>💾</span>Backup"; var srch = nav.querySelector(".r8navs"); if (srch) nav.insertBefore(l, srch); else nav.appendChild(l); }

  /* ============================================================ ROUTER */
  function current() { var h = location.hash || ""; if (h !== "#/r10" && h.indexOf("#/r10/") !== 0) return null; return { name: h.replace(/^#\/r10\/?/, "").split("/").shift() || "backup" }; }
  function render() {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.backup;
    main.innerHTML = v(); if (v.after) v.after();
    all("nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#/r10/backup"); });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", render);
  new MutationObserver(function () { if (!current()) patch(); }).observe(main, { childList: true });
  window.DAT10 = { build: buildBackup, toCode: toCode, parse: parseInput, merge: mergeVal, write: writeKeys, summary: summary, snaps: listSnaps, putSnap: putSnap };

  var css = document.createElement("style");
  css.textContent = [
    ".r10btns{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.r10pick{cursor:pointer}.r10danger{background:#B91C1C}.hide{display:none}",
    ".r10sum{display:grid;grid-template-columns:1fr;gap:2px;margin:8px 0}@media (min-width:700px){.r10sum{grid-template-columns:1fr 1fr;column-gap:20px}}",
    ".r10row{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)}.r10row.zero{opacity:.5}",
    ".r10ok{border-left:4px solid var(--good)}.r10tog{display:flex;gap:8px;align-items:center;padding:6px 0}.r10tog input{width:20px;height:20px;accent-color:var(--brand)}",
    ".r10snap{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}.r10sb{display:flex;gap:6px;flex:0 0 auto}",
    ".r10rem{display:flex;gap:12px;align-items:center;border-left:4px solid var(--brand2)}.r10rem>div{flex:1}"
  ].join("\n");
  document.head.appendChild(css);

  var msg = sessionStorage.getItem("dat-r10-msg"); if (msg) { sessionStorage.removeItem("dat-r10-msg"); setTimeout(function () { toast(msg); }, 600); }
  setTimeout(autoBackup, 2500);
  if (current()) render(); else patch();
})();
