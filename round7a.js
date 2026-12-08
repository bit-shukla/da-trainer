/* round7a.js - Data Analyst Trainer add-on: synthetic InsureCo and PeopleCo datasets (added to every
   SQL/Python tool in the app), CSV download centre for laptop work, and 4 portfolio projects:
   financial reconciliation, HR attrition, customer churn and a sales dashboard.
   Load AFTER app.js and BEFORE round7b.js / round7c.js. Keeps its progress in "dat-r7a-v1". */
(function () {
  "use strict";
  var KEY = "dat-r7a-v1", SQLJS = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";
  var main = document.getElementById("main");
  if (!main || typeof Engine === "undefined") return;
  /* ---------- synthetic datasets: InsureCo (reconciliation + claims) and PeopleCo (HR) ---------- */
  function rng7(seed) { return function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function pick7(r, items, w) { var tot = 0, k; for (k = 0; k < w.length; k++) tot += w.at(k); var x = r() * tot; for (k = 0; k < items.length; k++) { x -= w.at(k); if (x < 0) return items.at(k); } return items.at(-1); }
  function pad7(n, w) { n = String(n); while (n.length < w) n = "0" + n; return n; }
  function day7(d0, add) { return new Date(Date.UTC(2025, 0, 1) + (d0 + add) * 864e5).toISOString().slice(0, 10); }
  function r2(x) { return Math.round(x * 100) / 100; }
  function makeExtra() {
    var r = rng7(777), pol = [], gl = [], claims = [], emp = [], i, g = 1, c = 1;
    var PROD = ["Motor", "Home", "Health", "Travel", "Life"], PW = [35, 20, 25, 8, 12], BASE = { Motor: 9000, Home: 6000, Health: 14000, Travel: 1200, Life: 18000 };
    var CL = { Motor: [0.22, 0.6], Home: [0.08, 1.4], Health: [0.3, 0.75], Travel: [0.12, 0.9], Life: [0.01, 8] };
    for (i = 1; i <= 2000; i++) {
      var prod = pick7(r, PROD, PW), prem = r2(BASE[prod] * (0.6 + r() * 0.9)), eff = Math.floor(r() * 365), st = r() < 0.08 ? "Cancelled" : "Active", id = "P" + pad7(i, 5);
      pol.push([id, "CU" + pad7(1 + Math.floor(r() * 1500), 4), prod, prem, day7(eff, 0), st]);
      var x = r(), post = function (ref, amt, d) { gl.push(["G" + pad7(g++, 6), ref, amt, d, "Premium Income"]); };
      if (st === "Cancelled") { if (x < 0.3) post(id, prem, day7(eff, Math.floor(r() * 10))); }
      else if (x < 0.02) { /* missing in finance */ }
      else if (x < 0.03) { post(id, prem, day7(eff, 2)); post(id, prem, day7(eff, 2)); }
      else if (x < 0.045) post(id, r2(prem + (r() < 0.5 ? -1 : 1) * (0.01 + r() * 0.98)), day7(eff, Math.floor(r() * 10)));
      else if (x < 0.06) post(id, r2(prem * (r() < 0.5 ? 0.7 + r() * 0.25 : 1.05 + r() * 0.25)), day7(eff, Math.floor(r() * 10)));
      else if (x < 0.08) post(r() < 0.5 ? id.toLowerCase() : " " + id + " ", prem, day7(eff, Math.floor(r() * 10)));
      else if (x < 0.095) post(id, prem, day7(eff, 35 + Math.floor(r() * 25)));
      else post(id, prem, day7(eff, Math.floor(r() * 10)));
      if (st === "Active" && r() < CL[prod].at(0) * 1.6) {
        var nc = 1 + (r() < 0.2 ? 1 : 0);
        for (var k = 0; k < nc; k++) { var cs = r() < 0.85 ? "Paid" : "Open"; claims.push(["CL" + pad7(c++, 5), id, day7(eff, 10 + Math.floor(r() * 300)), cs === "Paid" ? r2(prem * CL[prod].at(1) * (0.3 + r() * 1.4)) : 0, cs]); }
      }
    }
    for (i = 1; i <= 25; i++) gl.push(["G" + pad7(g++, 6), "P9" + pad7(i, 4), r2(2000 + r() * 12000), day7(Math.floor(r() * 365), 0), "Premium Income"]);
    var DEPT = ["Sales", "Operations", "Technology", "Finance", "HR", "Customer Service"], DW = [22, 25, 18, 10, 5, 20];
    var LVL = ["L1", "L2", "L3", "L4", "L5"], LW = [35, 30, 20, 10, 5], PAY = { L1: 420000, L2: 650000, L3: 980000, L4: 1500000, L5: 2400000 };
    var LOC = ["Delhi NCR", "Bengaluru", "Mumbai", "Pune", "Hyderabad"], AGE = ["20-29", "30-39", "40-49", "50+"];
    for (i = 1; i <= 1200; i++) {
      var dept = pick7(r, DEPT, DW), lvl = pick7(r, LVL, LW), hire = -Math.floor(r() * 3285), ot = r() < (dept === "Customer Service" || dept === "Operations" ? 0.45 : 0.25) ? "Yes" : "No";
      var eng = Math.max(1, Math.min(5, Math.round((3.4 + (r() - 0.5) * 2.6 - (ot === "Yes" ? 0.5 : 0)) * 10) / 10));
      var perf = pick7(r, [1, 2, 3, 4, 5], [5, 15, 45, 25, 10]);
      var p = 0.08 + (ot === "Yes" ? 0.12 : 0) + (eng < 2.8 ? 0.18 : 0) + (lvl === "L1" ? 0.08 : 0) + (dept === "Customer Service" ? 0.08 : dept === "Sales" ? 0.05 : 0) - (perf >= 4 ? 0.03 : 0);
      var exit = "", why = "";
      if (r() < p) { var ed = Math.max(hire + 120, 360 - Math.floor(r() * 1000)); exit = day7(Math.min(ed, 364), 0); why = pick7(r, ["Better pay", "Career growth", "Work-life balance", "Relocation", "Manager", "Other"], [30, 25, 20, 8, 10, 7]); }
      var sal = Math.round(PAY[lvl] * (0.85 + r() * 0.35) / 1000) * 1000;
      emp.push(["E" + pad7(i, 4), dept, lvl, pick7(r, LOC, [30, 25, 20, 13, 12]), day7(hire, 0), exit, why, sal, perf, eng, ot, AGE.at(Math.min(3, Math.floor(r() * 3) + (lvl === "L4" || lvl === "L5" ? 1 : 0)))]);
    }
    return { pol: pol, gl: gl, claims: claims, emp: emp };
  }
  var EXTRA_SCHEMA = [
    "CREATE TABLE recon_policy(policy_id TEXT, customer_ref TEXT, product TEXT, premium REAL, effective_date TEXT, status TEXT)",
    "CREATE TABLE recon_gl(gl_id TEXT, policy_ref TEXT, amount REAL, posting_date TEXT, account TEXT)",
    "CREATE TABLE claims(claim_id TEXT, policy_id TEXT, claim_date TEXT, paid_amount REAL, claim_status TEXT)",
    "CREATE TABLE employees(emp_id TEXT, department TEXT, job_level TEXT, location TEXT, hire_date TEXT, exit_date TEXT, exit_reason TEXT, salary INTEGER, performance INTEGER, engagement REAL, overtime TEXT, age_band TEXT)"
  ];

  /* ---------- add the new tables to the shared practice database ---------- */
  var EXTRA = null;
  function extraData() { if (!EXTRA) EXTRA = makeExtra(); return EXTRA; }
  function addExtra(db) {
    try { db.exec("SELECT 1 FROM employees LIMIT 1"); return; } catch (e) { /* not added yet */ }
    var d = extraData();
    EXTRA_SCHEMA.forEach(function (s) { db.run(s); });
    [["recon_policy", d.pol], ["recon_gl", d.gl], ["claims", d.claims], ["employees", d.emp]].forEach(function (t) {
      var rows = t.at(1), st = db.prepare("INSERT INTO " + t.at(0) + " VALUES (" + rows.at(0).map(function () { return "?"; }).join(",") + ")");
      db.run("BEGIN"); rows.forEach(function (r) { st.run(r); }); db.run("COMMIT"); st.free();
    });
  }
  var origFill = Engine.fillDB;
  if (!Engine.fillDB.r7) { Engine.fillDB = function (db, data) { origFill(db, data); addExtra(db); }; Engine.fillDB.r7 = true; }

  /* ---------- helpers ---------- */
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var R = load(KEY); R.proj = R.proj || {}; R.notes = R.notes || {};
  function save() { localStorage.setItem(KEY, JSON.stringify(R)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function header(t, back) { return '<div class="top">' + (back ? '<a class="back" href="' + back + '">‹</a>' : "") + "<h1>" + esc(t) + "</h1></div>"; }
  function bar(p) { return '<div class="bar"><span style="width:' + Math.round(Math.max(0, Math.min(1, p)) * 100) + '%"></span></div>'; }
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.className = "show"; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ""; }, 2400); }
  function confetti() { var b = document.createElement("div"), cols = ["#0E9F8E", "#F28C28", "#3B82F6", "#E11D48", "#FACC15"]; b.className = "confetti"; for (var i = 0; i < 40; i++) { var p = document.createElement("i"); p.style.left = Math.random() * 100 + "%"; p.style.background = cols.at(i % 5); p.style.animationDelay = Math.random() * 0.4 + "s"; p.style.setProperty("--r", Math.round(Math.random() * 720) + "deg"); b.appendChild(p); } document.body.appendChild(b); setTimeout(function () { b.remove(); }, 2400); }
  function nfmt(v) { if (typeof v !== "number") return v; var r = Math.round(v * 100) / 100; return Math.abs(r) >= 10000 ? r.toLocaleString("en-US", { maximumFractionDigits: 2 }) : String(r); }
  var dbP = null;
  function loadScript(src) { return new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { bad(new Error("Could not download the SQL engine - check your internet connection.")); }; document.head.appendChild(s); }); }
  function getDB() {
    if (!dbP) dbP = (window.initSqlJs ? Promise.resolve() : loadScript(SQLJS + "sql-wasm.js")).then(function () { return initSqlJs({ locateFile: function (f) { return SQLJS + f; } }); })
      .then(function (SQL) { var db = new SQL.Database(); Engine.fillDB(db, Engine.makeData()); return db; });
    dbP.catch(function () { dbP = null; });
    return dbP;
  }
  function runSQL(db, q) { var res = db.exec(q); return res.length ? res.at(-1) : { columns: [], values: [] }; }
  function normRows(r, ord) { var rows = r.values.map(function (row) { return JSON.stringify(row.map(function (v) { return typeof v === "number" ? Math.round(v * 100) / 100 : v; })); }); return (ord ? rows : rows.slice().sort()).join("\n") + "|" + r.columns.length; }
  function whyRows(m, e, ord) {
    if (m.columns.length !== e.columns.length) return "You returned " + m.columns.length + " column(s); expected " + e.columns.length + ".";
    if (m.values.length !== e.values.length) return "You returned " + m.values.length + " row(s); expected " + e.values.length + ".";
    if (ord && normRows(m, false) === normRows(e, false)) return "Right rows, wrong order - check ORDER BY.";
    return "Same shape but different values - check filters, cleaned keys (UPPER/TRIM), rounding and grouping.";
  }
  function tableHTML(res, max) {
    if (!res.columns.length) return '<div class="muted">No rows returned.</div>';
    var h = '<div class="tblwrap"><table><tr>' + res.columns.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
    res.values.slice(0, max || 30).forEach(function (r) { h += "<tr>" + r.map(function (v) { return v === null ? '<td class="muted">NULL</td>' : typeof v === "number" ? '<td class="nc">' + esc(nfmt(v)) + "</td>" : "<td>" + esc(v) + "</td>"; }).join("") + "</tr>"; });
    return h + '</table></div><div class="muted">' + res.values.length + " row(s)</div>";
  }
  window.DAT7 = { getDB: getDB, runSQL: runSQL, tableHTML: tableHTML, esc: esc, header: header, bar: bar, toast: toast, confetti: confetti, normRows: normRows, whyRows: whyRows };

  /* ---------- CSV download centre ---------- */
  var DATASETS = [
    ["customers", "BrightMart customers", "1,000 rows"], ["products", "BrightMart products", "40 rows"], ["orders", "BrightMart orders", "6,000 rows"],
    ["order_items", "BrightMart order lines", "14,605 rows"], ["sales", "BrightMart sales (flat view: one row per order line, with revenue, cost, profit)", "14,605 rows"],
    ["ab_test", "Checkout A/B test", "10,000 rows"], ["recon_policy", "InsureCo policy system", "2,000 rows"], ["recon_gl", "InsureCo general ledger postings", "1,896 rows"],
    ["claims", "InsureCo claims", "601 rows"], ["employees", "PeopleCo HR employees", "1,200 rows"]
  ];
  function csvOf(res) { return [res.columns].concat(res.values).map(function (r) { return r.map(function (v) { v = v === null ? "" : String(v); return v.indexOf(",") >= 0 || v.indexOf('"') >= 0 || v.indexOf("\n") >= 0 ? '"' + v.split('"').join('""') + '"' : v; }).join(","); }).join("\r\n"); }
  function download(name, text) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  window.DAT7.download = function (t) { return getDB().then(function (db) { download(t + ".csv", csvOf(runSQL(db, "SELECT * FROM " + t))); }); };

  var V = {};
  V.data = function () {
    var h = header("Datasets for laptop work", "#/r7") + '<div class="card muted">All data is synthetic (made up, safe to share in a portfolio). Download the CSVs and use them in Excel, Power BI, Tableau, Python or a SQL database on your laptop. Tip: open this page on your laptop browser at bit-shukla.github.io/da-trainer/#/r7p/data to save files straight to the laptop.</div>';
    DATASETS.forEach(function (d) { h += '<div class="card r7row"><div><b>' + esc(d.at(0)) + '.csv</b><div class="muted">' + esc(d.at(1)) + " · " + esc(d.at(2)) + '</div></div><button type="button" class="btn small r7dl" data-t="' + d.at(0) + '">⬇ CSV</button></div>'; });
    h += '<button class="btn wide" id="dlall">⬇ Download all 10 files</button>';
    h += '<div class="card"><h3>Data dictionary</h3><pre class="pre">recon_policy(policy_id, customer_ref, product, premium, effective_date, status)\nrecon_gl(gl_id, policy_ref, amount, posting_date, account)\nclaims(claim_id, policy_id, claim_date, paid_amount, claim_status)\nemployees(emp_id, department, job_level, location, hire_date, exit_date, exit_reason,\n          salary, performance (1-5), engagement (1-5), overtime, age_band)\nexit_date is empty for current employees. Dates are YYYY-MM-DD text.</pre></div>';
    return h;
  };
  V.data.after = function () {
    all(".r7dl").forEach(function (b) { b.onclick = function () { b.textContent = "…"; window.DAT7.download(b.getAttribute("data-t")).then(function () { b.textContent = "✓ Saved"; }, function (e) { toast(e.message); b.textContent = "⬇ CSV"; }); }; });
    $("#dlall").onclick = function () { var i = 0; (function next() { if (i >= DATASETS.length) { toast("All files downloaded"); return; } window.DAT7.download(DATASETS.at(i++).at(0)).then(function () { setTimeout(next, 700); }, function (e) { toast(e.message); }); })(); };
  };

  /* ---------- portfolio projects: [task, solution SQL ("" = write-up), order matters, insight, hint] ---------- */
  var KEYG = "WITH g AS (SELECT UPPER(TRIM(policy_ref)) AS k, SUM(amount) AS amt, COUNT(*) AS n, MIN(posting_date) AS pd FROM recon_gl GROUP BY k) ";
  var PROJ7 = [
    { id: "recon", icon: "🧾", t: "Financial data reconciliation (InsureCo)", lab: "py-recon", tags: "fin.recon fin.reconsql sql.rightfull fin.controls",
      brief: "Finance says the general ledger does not agree with the policy system for 2025 premium. Reconcile the two sources, classify every break and prove the difference ties out.",
      deliver: "An exception report by break type with counts and amounts, a control-total tie-out and recommended fixes. Then automate it in Python and build an exception dashboard (laptop labs).",
      steps: [
        ["Control totals: policies, ledger rows, total premium of Active policies and total ledger amount (both rounded to 2 decimals) in one row.", "SELECT (SELECT COUNT(*) FROM recon_policy), (SELECT COUNT(*) FROM recon_gl), (SELECT ROUND(SUM(premium), 2) FROM recon_policy WHERE status = 'Active'), (SELECT ROUND(SUM(amount), 2) FROM recon_gl);", 0, "2,000 policies vs 1,896 postings. The ledger is 738,911.96 HIGHER than Active premium (19,732,505.86 vs 18,993,593.90). Your job is to explain every rupee of that gap.", "Four scalar subqueries in one SELECT."],
        ["How many ledger rows have a key that needs cleaning (policy_ref differs from UPPER(TRIM(policy_ref)))?", "SELECT COUNT(*) FROM recon_gl WHERE policy_ref <> UPPER(TRIM(policy_ref));", 0, "31 postings have lower-case or padded keys. Without cleaning they would wrongly appear as both 'missing' and 'orphan'.", "Compare the raw value with its cleaned version."],
        ["Active policies missing from the ledger: count and total premium (rounded to 2).", "SELECT COUNT(*), ROUND(SUM(premium), 2) FROM recon_policy p WHERE status = 'Active' AND NOT EXISTS (SELECT 1 FROM recon_gl g WHERE UPPER(TRIM(g.policy_ref)) = p.policy_id);", 0, "32 Active policies (372,320.08) were never posted - revenue is understated by that amount.", "NOT EXISTS on the cleaned key."],
        ["Orphans: ledger keys with no policy - count of keys and total amount (rounded to 2). Aggregate the ledger per cleaned key first.", KEYG + "SELECT COUNT(*), ROUND(SUM(amt), 2) FROM g WHERE k NOT IN (SELECT policy_id FROM recon_policy);", 0, "25 postings (224,377.56) refer to policies that do not exist (P9xxxx) - likely test or wrongly keyed entries.", "Use the CTE g, then k NOT IN (policy_id list)."],
        ["Duplicates: Active policies posted more than once - count and the extra amount (ledger total minus premium, rounded to 2).", KEYG + "SELECT COUNT(*), ROUND(SUM(g.amt - p.premium), 2) FROM g JOIN recon_policy p ON p.policy_id = g.k WHERE p.status = 'Active' AND g.n > 1;", 0, "16 policies were posted twice, overstating revenue by 179,521.82.", "Join g to policies, filter n > 1."],
        ["Posted but cancelled: cancelled policies that still have postings - count and amount (rounded to 2).", KEYG + "SELECT COUNT(*), ROUND(SUM(g.amt), 2) FROM g JOIN recon_policy p ON p.policy_id = g.k WHERE p.status = 'Cancelled';", 0, "60 cancelled policies still carry 697,501.97 of premium - the largest break. The reversal process is failing.", "status = 'Cancelled' and a match in g."],
        ["Amount mismatches above a 1.00 tolerance (single postings, Active): count and net difference (rounded to 2).", KEYG + "SELECT COUNT(*), ROUND(SUM(g.amt - p.premium), 2) FROM g JOIN recon_policy p ON p.policy_id = g.k WHERE p.status = 'Active' AND g.n = 1 AND ABS(g.amt - p.premium) > 1;", 0, "25 postings differ by more than 1.00, net +9,829.99. A further 29 differ by under 1.00 (total 0.70) - within tolerance, so not chased.", "ABS(amt - premium) > 1 with n = 1."],
        ["Full classification with FULL OUTER JOIN: result, items and ledger-minus-policy amount (Active premium only, rounded to 2), most items first. Categories in this order of priority: Missing in ledger, Cancelled - not posted, Orphan in ledger, Posted but cancelled, Duplicate posting, Amount mismatch (> 1.00), Timing difference (posting month differs from effective month), Matched.", KEYG + "SELECT CASE WHEN g.k IS NULL AND p.status = 'Active' THEN 'Missing in ledger' WHEN g.k IS NULL THEN 'Cancelled - not posted' WHEN p.policy_id IS NULL THEN 'Orphan in ledger' WHEN p.status = 'Cancelled' THEN 'Posted but cancelled' WHEN g.n > 1 THEN 'Duplicate posting' WHEN ABS(g.amt - p.premium) > 1 THEN 'Amount mismatch' WHEN strftime('%Y-%m', g.pd) <> strftime('%Y-%m', p.effective_date) THEN 'Timing difference' ELSE 'Matched' END AS result, COUNT(*) AS items, ROUND(SUM(COALESCE(g.amt, 0) - CASE WHEN p.status = 'Active' THEN COALESCE(p.premium, 0) ELSE 0 END), 2) AS diff FROM recon_policy p FULL OUTER JOIN g ON g.k = p.policy_id GROUP BY result ORDER BY items DESC;", 1, "The breaks add up to exactly 738,911.96 - the reconciliation ties out. 255 'timing differences' are postings that crossed a month end: agree a cut-off rule with Finance so they stop appearing as breaks.", "One FULL OUTER JOIN, one CASE, GROUP BY result."],
        ["Write the reconciliation summary for the Finance Controller.", "", 0, "Model answer: Ledger exceeds Active premium by 738,911.96; all of it is explained. Biggest issues: 60 cancelled policies still booked (697,501.97) - fix the reversal process; 32 policies missing (-372,320.08) - post them; 25 orphan postings (224,377.56) and 16 duplicates (179,521.82) - reverse after review; 25 amount mismatches (9,829.99) - correct. Clean keys at entry (31 badly formatted) and agree a month-end cut-off rule. Run this reconciliation monthly with an automated script and an exception dashboard."]
      ] },
    { id: "hr", icon: "👥", t: "HR analytics: employee attrition (PeopleCo)", lab: "pbi-hr", tags: "story.hr st.survival de.masking",
      brief: "The HR Director wants to know who is leaving, why, and where to act first. Analyse 1,200 employees (synthetic).",
      deliver: "Attrition drivers with numbers, a prioritised action list and an HR dashboard in Power BI (laptop lab).",
      steps: [
        ["Overall: employees, leavers and attrition % (1 decimal) in one row.", "SELECT COUNT(*), SUM(exit_date <> ''), ROUND(100.0 * AVG(exit_date <> ''), 1) FROM employees;", 0, "237 of 1,200 employees left over the period (19.8%).", "SUM(exit_date <> '') counts leavers."],
        ["Attrition % by department (1 decimal), highest first.", "SELECT department, ROUND(100.0 * AVG(exit_date <> ''), 1) AS a FROM employees GROUP BY department ORDER BY a DESC;", 1, "Customer Service (24.2%), Operations and Sales (about 21.5%) lose the most people; Technology the fewest (13.1%).", "GROUP BY department, ORDER BY the rate."],
        ["Attrition % by overtime (Yes/No).", "SELECT overtime, ROUND(100.0 * AVG(exit_date <> ''), 1) FROM employees GROUP BY overtime;", 0, "Employees working overtime leave at 28.0% vs 15.6% - almost double.", "GROUP BY overtime."],
        ["Engagement bands: Low (< 2.8), Medium (< 3.6), High (3.6+) with employees and attrition %, highest attrition first.", "SELECT CASE WHEN engagement < 2.8 THEN 'Low (<2.8)' WHEN engagement < 3.6 THEN 'Medium' ELSE 'High (3.6+)' END AS band, COUNT(*), ROUND(100.0 * AVG(exit_date <> ''), 1) AS a FROM employees GROUP BY band ORDER BY a DESC;", 1, "Low-engagement employees leave at 32.5% - more than twice the Medium (14.2%) and High (13.5%) bands. Engagement is the strongest early warning signal.", "CASE for the band, then GROUP BY."],
        ["Attrition % by job level, in level order.", "SELECT job_level, ROUND(100.0 * AVG(exit_date <> ''), 1) FROM employees GROUP BY job_level ORDER BY job_level;", 1, "Entry level L1 has the highest attrition (26.1%); L2-L5 are 14-17%.", "GROUP BY job_level ORDER BY job_level."],
        ["Top 3 exit reasons among leavers (reason, leavers), most first.", "SELECT exit_reason, COUNT(*) AS n FROM employees WHERE exit_date <> '' GROUP BY exit_reason ORDER BY n DESC LIMIT 3;", 1, "Career growth (69), better pay (63) and work-life balance (56) explain most exits.", "Filter leavers, then GROUP BY exit_reason."],
        ["Write your recommendation to the HR Director.", "", 0, "Model answer: Attrition is 19.8%, concentrated in Customer Service, Operations and Sales, at entry level (L1 26.1%), among overtime workers (28% vs 15.6%) and low-engagement staff (32.5%). Actions: cap and rebalance overtime in Customer Service and Operations; quarterly engagement pulse with manager follow-up for scores below 2.8; clear L1 to L2 career paths (career growth is the top exit reason); review pay bands for L1. Track monthly attrition and engagement on an HR dashboard."]
      ] },
    { id: "churn", icon: "📉", t: "Customer churn analysis (BrightMart)", lab: "py-churn", tags: "story.churnmodel story.rfm st.logistic",
      brief: "Marketing wants to know which customers have stopped buying, what they look like and who to win back. Churned = no order in the last 180 days of data (last order before 2025-07-04).",
      deliver: "Churn rate, churn drivers, a win-back target list and a simple predictive model in Python (laptop lab).",
      steps: [
        ["Customers who ordered, churned customers and churn % (1 decimal) in one row.", "WITH f AS (SELECT customer_id, MAX(order_date) AS d FROM orders GROUP BY customer_id) SELECT COUNT(*), SUM(d < '2025-07-04'), ROUND(100.0 * AVG(d < '2025-07-04'), 1) FROM f;", 0, "164 of 998 customers (16.4%) have churned by the 180-day rule.", "MAX(order_date) per customer in a CTE."],
        ["Churn % by customer segment (1 decimal), highest first.", "WITH f AS (SELECT customer_id, MAX(order_date) AS d FROM orders GROUP BY customer_id) SELECT c.segment, ROUND(100.0 * AVG(f.d < '2025-07-04'), 1) AS r FROM f JOIN customers c ON c.customer_id = f.customer_id GROUP BY c.segment ORDER BY r DESC;", 1, "Corporate customers churn most (19.7%) - the highest-value segment per order.", "Join the CTE to customers and group by segment."],
        ["Churn % by region (1 decimal), highest first.", "WITH f AS (SELECT customer_id, MAX(order_date) AS d FROM orders GROUP BY customer_id) SELECT c.region, ROUND(100.0 * AVG(f.d < '2025-07-04'), 1) AS r FROM f JOIN customers c ON c.customer_id = f.customer_id GROUP BY c.region ORDER BY r DESC;", 1, "North (17.8%) and West (17.4%) churn most; East least (13.6%).", "Same pattern, group by region."],
        ["Revenue at risk: lifetime completed revenue of churned customers (rounded) and its share of all completed revenue (%, 1 decimal).", "WITH f AS (SELECT customer_id, MAX(order_date) AS d FROM orders GROUP BY customer_id), v AS (SELECT customer_id, SUM(revenue) AS r FROM sales WHERE status = 'Completed' GROUP BY customer_id) SELECT ROUND(SUM(v.r)), ROUND(100.0 * SUM(v.r) / (SELECT SUM(r) FROM v), 1) FROM f JOIN v ON v.customer_id = f.customer_id WHERE f.d < '2025-07-04';", 0, "Churned customers had generated 986,901 (11.6% of revenue) - this is the value at stake.", "Two CTEs: last order date and revenue per customer."],
        ["Win-back list: the 5 most valuable churned customers (customer_id, last order date, lifetime revenue rounded), highest first.", "WITH f AS (SELECT customer_id, MAX(order_date) AS d FROM orders GROUP BY customer_id), v AS (SELECT customer_id, SUM(revenue) AS r FROM sales WHERE status = 'Completed' GROUP BY customer_id) SELECT f.customer_id, f.d, ROUND(v.r) AS r FROM f JOIN v ON v.customer_id = f.customer_id WHERE f.d < '2025-07-04' ORDER BY r DESC LIMIT 5;", 1, "C0180 (22,186) leads the list; all five last ordered in April-May 2025 - recent enough to win back.", "Join, filter churned, ORDER BY revenue DESC LIMIT 5."],
        ["Write the churn recommendation.", "", 0, "Model answer: 16.4% of customers (164) have churned, representing 11.6% of lifetime revenue. Corporate customers churn most (19.7%) and North/West regions are highest. Action: personalised win-back for the top churned customers starting with C0180; account reviews for Corporate customers with no order in 90 days; test the offer against a holdout group. Next: build a logistic regression on recency, frequency, spend and returns (Python lab) to score active customers monthly."]
      ] },
    { id: "salesdash", icon: "📊", t: "Sales analysis dashboard (BrightMart)", lab: "pbi-sales", tags: "story.metrics pbi.kpi viz.dashboard sql.groupby",
      brief: "Leadership wants a one-page sales dashboard. First extract and validate the numbers with SQL so you can check the Power BI dashboard you build on your laptop.",
      deliver: "Validated KPI numbers and a Power BI sales dashboard (laptop lab) whose totals match.",
      steps: [
        ["KPIs for completed sales: revenue, profit (both rounded to 2), orders and AOV (2 decimals) in one row.", "SELECT ROUND(SUM(revenue), 2), ROUND(SUM(profit), 2), COUNT(DISTINCT order_id), ROUND(SUM(revenue) / COUNT(DISTINCT order_id), 2) FROM sales WHERE status = 'Completed';", 0, "Revenue 8,496,229.19, profit 3,238,447.47, 5,297 orders, AOV 1,603.97. Your Power BI cards must show exactly these numbers.", "SUM, COUNT(DISTINCT order_id) and their ratio."],
        ["Revenue by year (year, revenue rounded to 2), oldest first.", "SELECT strftime('%Y', order_date) AS y, ROUND(SUM(revenue), 2) FROM sales WHERE status = 'Completed' GROUP BY y ORDER BY y;", 1, "2024: 4,000,711.22; 2025: 4,495,517.97 (+12.4%).", "strftime('%Y', order_date)."],
        ["Top 5 products by revenue (product, category, revenue rounded), highest first.", "SELECT product_name, category, ROUND(SUM(revenue)) AS r FROM sales WHERE status = 'Completed' GROUP BY product_name, category ORDER BY r DESC LIMIT 5;", 1, "All top five are Electronics, led by Monitor.", "GROUP BY product and category."],
        ["Revenue by region and channel (region, channel, revenue rounded), highest first.", "SELECT region, channel, ROUND(SUM(revenue)) AS r FROM sales WHERE status = 'Completed' GROUP BY region, channel ORDER BY r DESC;", 1, "North Online is the largest cell - the matrix visual in Power BI should show the same.", "GROUP BY region, channel."],
        ["Write the dashboard brief (audience, 4 KPIs, 3 charts, filters).", "", 0, "Model answer: Audience: leadership, monthly. KPIs: revenue, profit, margin %, orders (with vs last year). Charts: monthly revenue trend (line), revenue by category (sorted bar), region x channel matrix with conditional formatting. Slicers: year, region, channel. Show the data refresh date. Validate every card against the SQL numbers before publishing."]
      ] }
  ];
  window.DAT7.projects = PROJ7;

  function pst(p) { return R.proj[p.id] = R.proj[p.id] || { step: 0, done: false }; }
  V.projects = function () {
    var h = header("Portfolio projects", "#/r7") + '<div class="card muted">Four complete projects. Do the SQL steps here (checked on the data), then the laptop lab for the Power BI or Python part. Finish with the README for GitHub.</div>';
    PROJ7.forEach(function (p) { var s = R.proj[p.id] || { step: 0 }; h += '<a class="card arow" href="#/r7p/project/' + p.id + '"><span class="big">' + p.icon + '</span><div><b>' + esc(p.t) + '</b><div class="muted">' + (s.done ? "✅ SQL part complete" : Math.min(s.step || 0, p.steps.length) + " of " + p.steps.length + " steps") + "</div>" + bar(s.done ? 1 : (s.step || 0) / p.steps.length) + "</div></a>"; });
    return h;
  };
  V.project = function (id) {
    var p = PROJ7.filter(function (x) { return x.id === id; }).at(0); if (!p) return header("Not found", "#/r7p/projects");
    var s = pst(p), h = header(p.t, "#/r7p/projects");
    h += '<div class="card hero"><p><b>Brief:</b> ' + esc(p.brief) + "</p><p><b>Deliverable:</b> " + esc(p.deliver) + "</p>" + bar(s.done ? 1 : s.step / p.steps.length) + "</div>";
    h += '<details class="card"><summary>Tables</summary><pre class="pre">recon_policy(policy_id, customer_ref, product, premium, effective_date, status)\nrecon_gl(gl_id, policy_ref, amount, posting_date, account)\nclaims(claim_id, policy_id, claim_date, paid_amount, claim_status)\nemployees(emp_id, department, job_level, location, hire_date, exit_date, exit_reason, salary, performance, engagement, overtime, age_band)\ncustomers, orders, order_items, products, sales (view)</pre></details>';
    p.steps.forEach(function (st, k) {
      if (k < s.step) { h += '<details class="card"><summary>✅ Step ' + (k + 1) + ": " + esc(st.at(0).slice(0, 90)) + '</summary><p class="good">' + esc(st.at(3)) + "</p>" + (st.at(1) ? '<pre class="pre">' + esc(st.at(1)) + "</pre>" : "") + "</details>"; return; }
      if (k > s.step) return;
      h += '<div class="card"><h3>Step ' + (k + 1) + " of " + p.steps.length + "</h3><p><b>" + esc(st.at(0)) + "</b></p>";
      if (st.at(1)) h += '<textarea id="code" class="code" rows="7" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(localStorage.getItem("r7d-" + p.id + "-" + k) || "SELECT ") + '</textarea><div class="row"><button class="btn" id="prun">▶ Run</button><button class="btn ok" id="pchk">✓ Check</button><button class="btn ghost" id="phint">💡 Hint</button><button class="btn ghost" id="psol">Solution</button></div><div id="out"></div><div id="pbox"></div>';
      else h += '<textarea id="code" class="code" rows="6" placeholder="Your summary…">' + esc(R.notes[p.id] || "") + '</textarea><button class="btn wide ok" id="pfin">Compare with the model answer and finish</button>';
      h += "</div>";
    });
    if (s.done) {
      h += '<div class="card tip"><h3>Model answer</h3><p>' + esc(p.steps.at(-1).at(3)) + '</p></div>';
      h += '<a class="card arow" href="#/r7l/lab/' + p.lab + '"><span class="big">💻</span><div><b>Next: laptop lab</b><div class="muted">Build the dashboard or Python part of this project</div></div></a>';
      h += '<div class="card"><h3>📄 README for GitHub</h3><pre class="pre" id="readme">' + esc(readme(p)) + '</pre><div class="row"><button class="btn small" id="cpy">Copy README</button><button class="btn small ghost" id="prst">Restart</button></div></div>';
    }
    return h;
  };
  function readme(p) {
    var q = p.steps.filter(function (s) { return s.at(1); });
    return "# " + p.t + "\n\n## Business question\n" + p.brief + "\n\n## Data\nSynthetic data generated for practice (no real company or personal data).\n\n## Approach\n" + q.map(function (s, i) { return (i + 1) + ". " + s.at(0); }).join("\n") + "\n\n## Key findings\n" + q.map(function (s) { return "- " + s.at(3); }).join("\n") + "\n\n## Recommendation\n" + (R.notes[p.id] || p.steps.at(-1).at(3).replace("Model answer: ", "")) + "\n\n## Tools\nSQL, plus " + (p.lab.indexOf("pbi") === 0 ? "Power BI" : "Python (pandas)") + " for the dashboard / automation.\n";
  }
  V.project.after = function (id) {
    var p = PROJ7.filter(function (x) { return x.id === id; }).at(0); if (!p) return;
    var s = pst(p), st = p.steps.at(s.step), out = $("#out");
    var c = $("#cpy"); if (c) c.onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText($("#readme").textContent).then(function () { toast("README copied"); }); };
    var rs = $("#prst"); if (rs) rs.onclick = function () { R.proj[p.id] = { step: 0, done: false }; save(); render(); };
    var fin = $("#pfin"); if (fin) { fin.onclick = function () { R.notes[p.id] = $("#code").value.trim(); s.step = p.steps.length; s.done = true; save(); confetti(); render(true); }; return; }
    if (!st || s.done || !$("#pchk")) return;
    $("#code").addEventListener("input", function () { localStorage.setItem("r7d-" + p.id + "-" + s.step, this.value); });
    $("#phint").onclick = function () { $("#pbox").innerHTML = '<div class="card tip">💡 ' + esc(st.at(4)) + "</div>"; };
    $("#psol").onclick = function () { $("#pbox").innerHTML = '<div class="card tip"><pre class="pre">' + esc(st.at(1)) + "</pre></div>"; };
    $("#prun").onclick = function () { out.innerHTML = '<div class="muted">Running…</div>'; getDB().then(function (db) { try { out.innerHTML = tableHTML(runSQL(db, $("#code").value)); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; } }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); };
    $("#pchk").onclick = function () {
      out.innerHTML = '<div class="muted">Checking…</div>';
      getDB().then(function (db) {
        var mine; try { mine = runSQL(db, $("#code").value); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; return; }
        var exp = runSQL(db, st.at(1)), ord = !!st.at(2);
        if (normRows(mine, ord) === normRows(exp, ord)) { s.step++; save(); toast("Step complete! 🎉"); render(true); }
        else out.innerHTML = '<div class="err">Not yet. ' + esc(whyRows(mine, exp, ord)) + "</div>" + tableHTML(mine);
      }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
    };
  };

  /* ---------- router ---------- */
  function current() { var h = location.hash || ""; if (h.indexOf("#/r7p/") !== 0) return null; var p = h.split("?").shift().replace(/^#\/r7p\//, "").split("/"); return { name: p.shift() || "projects", a: p.shift() }; }
  function render(keep) {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.projects, y = window.scrollY;
    main.innerHTML = v.call(null, c.a); if (v.after) v.after.call(null, c.a);
    all("nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === "practice"); });
    window.scrollTo(0, keep ? y : 0);
  }
  var css = document.createElement("style");
  css.textContent = ".r7row{display:flex;justify-content:space-between;align-items:center;gap:10px}.r7row>div{flex:1;min-width:0}";
  document.head.appendChild(css);
  window.addEventListener("hashchange", function () { render(); });
  if (current()) render();
})();
