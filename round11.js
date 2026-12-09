/* round11.js - Data Analyst Trainer, Round 11: Interview prep - 60-question SQL interview bank (checked
   on the data), timed SQL interview sets, 3 timed Excel case tests and 2 Power BI take-home simulations
   with answer checks and a scoring rubric. Load after round10b.js. Needs sqlbank11.js. Progress: "dat-r12-v1". */
(function () {
  "use strict";
  var main = document.getElementById("main");
  if (!main || !window.DAT7 || typeof SQLBANK11 === "undefined") return;
  var D = window.DAT7, esc = D.esc, header = D.header, bar = D.bar, toast = D.toast;
  var KEY = "dat-r12-v1";
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  var R = load(); R.sql = R.sql || {}; R.sets = R.sets || []; R.xl = R.xl || {}; R.pbi = R.pbi || {}; R.drafts = R.drafts || {};
  function save() { localStorage.setItem(KEY, JSON.stringify(R)); }
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a.at(i); a.splice(i, 1, a.at(j)); a.splice(j, 1, t); } return a; }
  function fmtT(s) { s = Math.max(0, Math.round(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" + ("0" + m).slice(-2) : m) + ":" + ("0" + x).slice(-2); }

  var Q = SQLBANK11.map(function (r) { return { id: r.at(0), lv: r.at(1), cat: r.at(2), q: r.at(3), sol: r.at(4), ord: !!r.at(5), hint: r.at(6), tests: r.at(7) }; });
  var QBY = {}; Q.forEach(function (x) { QBY[x.id] = x; });
  var CATS = []; Q.forEach(function (x) { if (CATS.indexOf(x.cat) < 0) CATS.push(x.cat); });
  var LV = { M: "Medium", H: "Hard" };
  var TABLES = "customers(customer_id, customer_name, segment, region, city, signup_date)\nproducts(product_id, product_name, category, unit_price, unit_cost)\norders(order_id, customer_id, order_date, channel, status)\norder_items(order_id, product_id, quantity, discount)\nsales  (view: one row per order line - order_id, order_date, customer_id, segment, region, city,\n        channel, status, product_id, product_name, category, quantity, unit_price, discount,\n        revenue, cost, profit)\nab_test(user_id, grp, converted)\nrecon_policy(policy_id, customer_ref, product, premium, effective_date, status)\nrecon_gl(gl_id, policy_ref, amount, posting_date, account)\nclaims(claim_id, policy_id, claim_date, paid_amount, claim_status)\nemployees(emp_id, department, job_level, location, hire_date, exit_date, exit_reason,\n          salary, performance, engagement, overtime, age_band)   exit_date = '' if still employed";

  /* ============================================================ EXCEL CASE TESTS + POWER BI TAKE-HOMES */
  /* answer: [question, type n|t, expected, tolerance or accepted list, how to solve] */
  var XL = [
    { id: "x1", t: "Sales operations analyst test", mins: 30, files: ["sales", "orders", "products"], brief: "You join BrightMart's sales operations team. Your manager sends three exports and wants quick answers before a meeting. Use Excel only (SUMIFS, COUNTIFS, AVERAGEIFS, XLOOKUP, PivotTables). Completed sales means status = Completed.",
      qs: [["Total completed revenue (sales.csv), 2 decimals", "n", 8496229.19, 0.05, "=SUMIFS(revenue, status, \"Completed\")"],
        ["Completed revenue for North + Electronics in 2025, 2 decimals", "n", 910473.07, 0.05, "Add a Year helper column =LEFT(order_date,4), then SUMIFS with status, region, category and year"],
        ["Number of Returned orders (orders.csv)", "n", 416, 0, "=COUNTIFS(status, \"Returned\")"],
        ["Average discount on completed order lines, in % (2 decimals)", "n", 5.93, 0.01, "=AVERAGEIFS(discount, status, \"Completed\") x 100"],
        ["Unit price of product P017 (products.csv)", "n", 164.98, 0.005, "=XLOOKUP(\"P017\", product_id, unit_price)"],
        ["Which category has the highest completed PROFIT?", "t", "Electronics", ["electronics"], "PivotTable: rows category, values Sum of profit, filter status = Completed"],
        ["Month of 2025 with the highest completed revenue (format YYYY-MM)", "t", "2025-11", ["2025-11", "nov 2025", "november 2025", "nov-2025", "11-2025", "2025/11"], "Helper column =LEFT(order_date,7), pivot by month, sort descending"],
        ["Online share of completed revenue, % (1 decimal)", "n", 62.7, 0.05, "SUMIFS for Online / total completed revenue"]] },
    { id: "x2", t: "HR people analytics test", mins: 30, files: ["employees"], brief: "PeopleCo's HR director needs a quick fact pack from the HR export. exit_date is empty for current employees. Use COUNTIFS, AVERAGEIFS, MEDIAN and a PivotTable.",
      qs: [["Current headcount (exit_date empty)", "n", 963, 0, "=COUNTIFS(exit_date, \"\")"],
        ["Overall attrition % (leavers / all employees, 1 decimal)", "n", 19.8, 0.05, "=COUNTIFS(exit_date, \"<>\") / COUNTA(emp_id)"],
        ["Average salary of level L3 (rounded to whole number)", "n", 1008517, 1, "=AVERAGEIFS(salary, job_level, \"L3\")"],
        ["Customer Service employees with overtime = Yes AND engagement below 2.8", "n", 52, 0, "=COUNTIFS(department, \"Customer Service\", overtime, \"Yes\", engagement, \"<2.8\")"],
        ["Department with the highest attrition rate", "t", "Customer Service", ["customer service"], "Pivot: rows department, values count of emp_id and count of exit_date; add a % column"],
        ["Median salary of all employees", "n", 670500, 1, "=MEDIAN(salary)"],
        ["Most common exit reason among leavers", "t", "Career growth", ["career growth"], "Pivot or COUNTIFS on exit_reason for leavers"],
        ["Employees hired in 2024", "n", 137, 0, "=COUNTIFS(hire_date, \">=2024-01-01\", hire_date, \"<=2024-12-31\") (or a Year helper column)"]] },
    { id: "x3", t: "Finance reconciliation test", mins: 30, files: ["recon_policy", "recon_gl"], brief: "Month-end close at InsureCo: the general ledger (recon_gl) does not agree with the policy system (recon_policy). Clean the ledger keys with =UPPER(TRIM(policy_ref)) and use COUNTIF, SUMIFS and XLOOKUP.",
      qs: [["Total premium of Active policies, 2 decimals", "n", 18993593.9, 0.05, "=SUMIFS(premium, status, \"Active\")"],
        ["Total ledger amount, 2 decimals", "n", 19732505.86, 0.05, "=SUM(amount)"],
        ["Gap: ledger minus Active premium, 2 decimals", "n", 738911.96, 0.05, "Difference of the two control totals"],
        ["Ledger rows whose policy_ref needs cleaning", "n", 31, 0, "Helper =EXACT(policy_ref, UPPER(TRIM(policy_ref))); count FALSE"],
        ["Active policies with NO ledger posting (after cleaning keys)", "n", 32, 0, "In the policy sheet: =COUNTIF(ledger_key, policy_id) = 0 and status = Active"],
        ["Cleaned keys posted more than once (count of keys, not rows)", "n", 16, 0, "Pivot on the cleaned key with Count > 1, or UNIQUE + COUNTIF"],
        ["Ledger rows whose cleaned key is not a policy (orphans)", "n", 25, 0, "=COUNTIF(policy_id, key) = 0 in the ledger sheet"],
        ["Amount posted for CANCELLED policies, 2 decimals", "n", 697501.97, 0.05, "XLOOKUP the status onto each ledger row, then SUMIFS status = Cancelled"]] }
  ];
  /* checkpoints: [label, expected, tolerance, unit]; rubric: [criterion, weight, what good looks like] */
  var PB = [
    { id: "p1", t: "BrightMart sales performance (take-home)", hours: 3, files: ["sales", "customers", "products", "orders"],
      brief: "You are interviewing for a BI Analyst role. Build a 2-page Power BI report for the Head of Sales from the CSV files. Page 1 'Overview': KPIs, monthly trend, category and region breakdowns. Page 2 'Drivers': year-over-year by category, top 10 products, channel mix. Completed orders only for revenue and profit. Submit the .pbix and a 5-line summary of insights and recommendations.",
      req: ["Star schema: Sales fact related to customers, products and a marked Date table", "Explicit DAX measures (no implicit sums): Revenue, Profit, Margin %, Orders, AOV, Revenue LY, YoY %", "Page 1: 4 KPI cards, monthly revenue line, revenue by category (sorted bar), revenue by region", "Page 2: YoY % by category, top 10 products table with conditional formatting, Online vs Store share", "Slicers for Year, Region and Channel that filter both pages (sync slicers)", "Action titles stating insights, consistent theme and number formats", "A text box with 3 insights and 2 recommendations", "Data refresh date shown; no errors or blank visuals"],
      cp: [["Revenue (completed, all years)", 8496229.19, 1, ""], ["Profit (completed)", 3238447.47, 1, ""], ["Margin %", 38.1, 0.05, "%"], ["Orders (completed)", 5297, 0, ""], ["AOV", 1603.97, 0.01, ""], ["Revenue 2025", 4495517.97, 1, ""], ["YoY % 2025 vs 2024", 12.4, 0.05, "%"], ["North share of revenue", 31.5, 0.05, "%"], ["Furniture revenue (completed)", 2117755.77, 1, ""]],
      rub: [["Correct numbers (checkpoints match)", 20, "Every KPI ties to the validated numbers"], ["Data model", 15, "Star schema, single-direction one-to-many, marked date table, hidden keys"], ["DAX quality", 15, "Explicit measures, DIVIDE, CALCULATE, time intelligence, readable names"], ["Insight and recommendation", 15, "Clear 'so what' and 'now what', backed by numbers"], ["Visual design", 10, "Right chart types, sorted, consistent colours, no clutter"], ["Interactivity", 10, "Slicers sync, cross-filtering makes sense, drill-through or tooltips"], ["Storytelling and titles", 10, "Action titles, logical page flow, executive-friendly"], ["Hygiene", 5, "No errors, formats consistent, refresh date, tidy field names"]] },
    { id: "p2", t: "InsureCo claims and premium (take-home)", hours: 3, files: ["recon_policy", "claims"],
      brief: "An insurer's finance analytics team wants a one-page claims dashboard and a short memo. Use recon_policy.csv and claims.csv. Show premium, claims and loss ratio by product, claim frequency and severity, the monthly claims trend and the policies with multiple claims. Use Active policies for premium. Submit the .pbix and a 5-line memo with your view on which product needs pricing attention.",
      req: ["Model: claims (many) related to recon_policy (one); a Date table on claim_date", "Measures: Active Premium, Paid Claims, Loss Ratio, Claims Count, Paid Claims Count, Frequency per 100 policies, Average Paid Claim", "KPI cards with Loss Ratio conditionally formatted (green < 20%, amber 20-30%, red > 30%)", "Loss ratio by product with a 30% target line", "Frequency and severity table by product", "Monthly paid claims trend", "Table of policies with more than one claim", "Memo: which product needs pricing review and why (frequency vs severity)"],
      cp: [["Active premium", 18993593.9, 1, ""], ["Paid claims (total paid_amount)", 4723726.15, 1, ""], ["Loss ratio", 24.9, 0.05, "%"], ["Claims count", 601, 0, ""], ["Paid claims count", 514, 0, ""], ["Health loss ratio", 36.4, 0.05, "%"], ["Average paid claim (Paid status)", 9190, 1, ""], ["Policies with more than one claim", 109, 0, ""], ["Claims per 100 Active policies", 32.9, 0.05, ""]],
      rub: [["Correct numbers (checkpoints match)", 20, "All KPIs tie to the validated numbers"], ["Data model and measures", 20, "Correct relationship direction, no fan-out, explicit measures with DIVIDE"], ["Domain understanding", 15, "Separates frequency and severity, mentions written vs earned premium"], ["Insight and recommendation", 15, "Names the product to review with evidence and next steps"], ["Visual design", 10, "Clear KPI hierarchy, correct chart choices, target line"], ["Conditional formatting and thresholds", 10, "Consistent, explained thresholds"], ["Hygiene", 10, "No errors, formatting, refresh date, tidy names"]] }
  ];

  /* ---------- answer checking ---------- */
  function num(v) { var s = String(v || "").replace(/[,\s₹$%]/g, ""); if (!s || isNaN(+s)) return null; return +s; }
  function norm(v) { return String(v || "").trim().toLowerCase().replace(/\s+/g, " "); }
  function okAns(q, v) { if (q.at(1) === "t") return q.at(3).indexOf(norm(v)) >= 0; var n = num(v); return n !== null && Math.abs(n - q.at(2)) <= q.at(3) + 1e-9; }
  function okCp(c, v) { var n = num(v); return n !== null && Math.abs(n - c.at(1)) <= c.at(2) + 1e-9; }
  function nf(x) { return typeof x === "number" ? x.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : x; }

  /* ============================================================ VIEWS */
  var V = {};
  function solvedN() { return Q.filter(function (x) { return R.sql[x.id] && R.sql[x.id].ok; }).length; }
  V.hub = function () {
    var s = solvedN(), best = R.sets.length ? Math.max.apply(null, R.sets.map(function (x) { return x.pct; })) : null;
    var h = header("Interview prep", "#/home");
    h += '<div class="card hero"><h2>🎯 Practise like the real interview</h2><p>Medium and hard SQL questions, timed SQL rounds, Excel case tests and Power BI take-homes - all checked against the practice data.</p><div class="r12k"><div><b>' + s + '/60</b><span>SQL solved</span></div><div><b>' + (best === null ? "–" : best + "%") + '</b><span>best timed set</span></div><div><b>' + Object.keys(R.xl).length + '/3</b><span>Excel tests</span></div><div><b>' + Object.keys(R.pbi).filter(function (k) { return R.pbi[k].score != null; }).length + '/2</b><span>take-homes</span></div></div></div>';
    h += '<div class="r12grid">' +
      tile("#/r12/sql", "🗄️", "SQL interview bank", "60 questions · " + Q.filter(function (x) { return x.lv === "M"; }).length + " medium, " + Q.filter(function (x) { return x.lv === "H"; }).length + " hard", bar(s / 60)) +
      tile("#/r12/timed", "⏱️", "Timed SQL round", "5 questions in 25 minutes, like a live screen", "") +
      tile("#/r12/xl", "📊", "Excel case tests", "3 timed 30-minute tests on the CSV files", "") +
      tile("#/r12/pbi", "⚡", "Power BI take-homes", "2 realistic 3-hour briefs with rubric", "") + "</div>";
    h += '<div class="card"><h3>Suggested routine</h3><p>• 3 bank questions a day (phone) · • 1 timed SQL round a week · • Excel tests on the laptop when your Excel track is done · • One Power BI take-home after the Power BI labs · • Mock interview (🎤) the week before applying.</p></div>';
    return h;
  };
  function tile(href, ic, t, sub, extra) { return '<a class="card r12tile" href="' + href + '"><span class="big">' + ic + "</span><b>" + esc(t) + '</b><span class="muted">' + esc(sub) + "</span>" + extra + "</a>"; }

  /* ---------- SQL bank ---------- */
  var F = { lv: "all", cat: "all", st: "all" };
  V.sql = function () {
    var h = header("SQL interview bank", "#/r12");
    h += '<div class="r12chips">' + [["all", "All"], ["M", "Medium"], ["H", "Hard"]].map(function (x) { return '<button type="button" class="r12chip' + (F.lv === x.at(0) ? " on" : "") + '" data-lv="' + x.at(0) + '">' + x.at(1) + "</button>"; }).join("") + [["all", "Any status"], ["todo", "Not solved"], ["ok", "Solved"]].map(function (x) { return '<button type="button" class="r12chip' + (F.st === x.at(0) ? " on" : "") + '" data-st="' + x.at(0) + '">' + x.at(1) + "</button>"; }).join("") + "</div>";
    h += '<div class="r12chips"><button type="button" class="r12chip' + (F.cat === "all" ? " on" : "") + '" data-cat="all">All topics</button>' + CATS.map(function (c) { return '<button type="button" class="r12chip' + (F.cat === c ? " on" : "") + '" data-cat="' + esc(c) + '">' + esc(c) + "</button>"; }).join("") + "</div>";
    var list = Q.filter(function (x) { var s = R.sql[x.id]; return (F.lv === "all" || x.lv === F.lv) && (F.cat === "all" || x.cat === F.cat) && (F.st === "all" || (F.st === "ok" ? s && s.ok : !(s && s.ok))); });
    h += '<div class="muted">' + list.length + " questions</div>";
    list.forEach(function (x) { var s = R.sql[x.id]; h += '<a class="card r12q" href="#/r12/q/' + x.id + '"><span class="r12st ' + (s && s.ok ? "ok" : s ? "try" : "") + '">' + (s && s.ok ? "✓" : s ? "↻" : "") + '</span><span><span class="r12lv ' + x.lv + '">' + LV[x.lv] + '</span> <span class="muted">' + esc(x.cat) + "</span><br>" + esc(x.q) + "</span></a>"; });
    return h;
  };
  V.sql.after = function () {
    all("[data-lv]").forEach(function (b) { b.onclick = function () { F.lv = b.getAttribute("data-lv"); render(true); }; });
    all("[data-st]").forEach(function (b) { b.onclick = function () { F.st = b.getAttribute("data-st"); render(true); }; });
    all("[data-cat]").forEach(function (b) { b.onclick = function () { F.cat = b.getAttribute("data-cat"); render(true); }; });
  };
  V.q = function (id) {
    var x = QBY[id]; if (!x) return header("Not found", "#/r12/sql");
    var i = Q.indexOf(x), s = R.sql[id] || {};
    var h = header("SQL " + (i + 1) + " of 60", "#/r12/sql");
    h += '<div class="card"><span class="r12lv ' + x.lv + '">' + LV[x.lv] + '</span> <span class="muted">' + esc(x.cat) + (s.ok ? " · ✅ solved" : s.n ? " · " + s.n + " attempt(s)" : "") + '</span><h2 class="q">' + esc(x.q) + '</h2><details><summary class="muted">Tables</summary><pre class="pre">' + esc(TABLES) + "</pre></details></div>";
    h += '<textarea id="r12code" class="code" rows="8" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(R.drafts[id] || "SELECT ") + '</textarea><div class="row"><button class="btn" id="r12run">▶ Run</button><button class="btn ok" id="r12chk">✓ Check</button><button class="btn ghost" id="r12hint">💡 Hint</button><button class="btn ghost" id="r12sol">Solution</button></div><div id="r12out"></div><div id="r12box"></div>';
    h += '<div class="row spread">' + (i > 0 ? '<a class="btn small ghost" href="#/r12/q/' + Q.at(i - 1).id + '">‹ Previous</a>' : "<span></span>") + (i < Q.length - 1 ? '<a class="btn small ghost" href="#/r12/q/' + Q.at(i + 1).id + '">Next ›</a>' : "") + "</div>";
    return h;
  };
  function runInto(sql, out) { out.innerHTML = '<div class="muted">Running…</div>'; return D.getDB().then(function (db) { try { out.innerHTML = D.tableHTML(D.runSQL(db, sql), 30); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; } }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); }
  function check(sql, x) { return D.getDB().then(function (db) { var mine; try { mine = D.runSQL(db, sql); } catch (e) { return { ok: false, err: e.message }; } var exp = D.runSQL(db, x.sol); var ok = D.normRows(mine, x.ord) === D.normRows(exp, x.ord); return { ok: ok, mine: mine, why: ok ? "" : D.whyRows(mine, exp, x.ord) }; }); }
  V.q.after = function (id) {
    var x = QBY[id]; if (!x) return;
    var ta = $("#r12code"), out = $("#r12out");
    ta.addEventListener("input", function () { R.drafts[id] = ta.value; save(); });
    $("#r12run").onclick = function () { runInto(ta.value, out); };
    $("#r12chk").onclick = function () {
      out.innerHTML = '<div class="muted">Checking…</div>';
      check(ta.value, x).then(function (r) {
        var s = R.sql[id] = R.sql[id] || { n: 0 }; s.n++; if (r.ok && !s.ok) { s.ok = today(); D.confetti(); } save();
        if (r.err) { out.innerHTML = '<div class="err">' + esc(r.err) + "</div>"; return; }
        out.innerHTML = '<div class="' + (r.ok ? "good" : "err") + '">' + (r.ok ? "Correct! " : "Not yet. " + esc(r.why)) + "</div>" + D.tableHTML(r.mine, 20) + (r.ok ? '<div class="card tip"><b>What the interviewer is testing:</b> ' + esc(x.tests) + "</div>" : "");
      }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
    };
    $("#r12hint").onclick = function () { $("#r12box").innerHTML = '<div class="card tip">💡 ' + esc(x.hint) + "</div>"; };
    $("#r12sol").onclick = function () { $("#r12box").innerHTML = '<div class="card tip"><b>Model solution</b><pre class="pre">' + esc(x.sol) + '</pre><b>What it tests:</b> ' + esc(x.tests) + "</div>"; };
  };

  /* ---------- timed SQL round ---------- */
  var TS = null, timer = null;
  function stopT() { if (timer) { clearInterval(timer); timer = null; } }
  V.timed = function () {
    if (!TS) {
      var h = header("Timed SQL round", "#/r12");
      h += '<div class="card hero"><h2>⏱️ 5 questions · 25 minutes</h2><p>No hints or solutions until the end - like a live SQL screen. Questions you have not solved yet are picked first.</p></div>';
      h += '<div class="card"><b>Difficulty</b><div class="r12chips"><button type="button" class="r12chip on" data-d="mix">Mixed</button><button type="button" class="r12chip" data-d="M">Medium</button><button type="button" class="r12chip" data-d="H">Hard</button></div></div><button class="btn wide ok" id="r12go">Start</button>';
      if (R.sets.length) h += '<div class="card"><h3>History</h3>' + R.sets.slice().reverse().slice(0, 10).map(function (x) { return '<div class="pline"><span>' + esc(x.date) + " · " + esc(x.d) + "</span><b>" + x.score + "/5 · " + fmtT(x.used) + "</b></div>"; }).join("") + "</div>";
      return h;
    }
    if (TS.done) {
      var h2 = header("Round result", "#/r12/timed") + '<div class="card hero center"><h2>' + TS.score + " / 5</h2><p>Time used " + fmtT(TS.used) + "</p></div>";
      TS.qs.forEach(function (id, k) { var x = QBY[id], a = TS.ans.at(k) || {}; h2 += '<details class="card"><summary>' + (a.ok ? "✅ " : "❌ ") + esc(x.q) + '</summary><p class="muted">Your answer</p><pre class="pre">' + esc(a.sql || "(skipped)") + '</pre><p class="muted">Model solution</p><pre class="pre">' + esc(x.sol) + "</pre><p><b>Tests:</b> " + esc(x.tests) + "</p></details>"; });
      return h2 + '<button class="btn wide" id="r12again">New round</button>';
    }
    var x = QBY[TS.qs.at(TS.i)];
    var h3 = header("Timed SQL round", "#/r12/timed") + '<div class="r12bar"><b>Question ' + (TS.i + 1) + ' of 5</b><span class="r12tm" id="r12tm">' + fmtT(TS.left) + "</span></div>" + bar(TS.i / 5);
    h3 += '<div class="card"><span class="r12lv ' + x.lv + '">' + LV[x.lv] + '</span><h2 class="q">' + esc(x.q) + '</h2><details><summary class="muted">Tables</summary><pre class="pre">' + esc(TABLES) + "</pre></details></div>";
    h3 += '<textarea id="r12code" class="code" rows="8" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">SELECT </textarea><div class="row"><button class="btn" id="r12run">▶ Run</button><button class="btn ok" id="r12sub">Submit</button><button class="btn ghost" id="r12skip">Skip</button></div><div id="r12out"></div>';
    return h3;
  };
  function finishT() { stopT(); TS.done = true; TS.used = 1500 - TS.left; TS.score = TS.ans.filter(function (a) { return a.ok; }).length; R.sets.push({ date: today(), d: TS.d, score: TS.score, pct: TS.score * 20, used: TS.used }); save(); if (TS.score >= 4) D.confetti(); render(); }
  V.timed.after = function () {
    var go = $("#r12go");
    if (go) {
      var d = "mix"; all("[data-d]").forEach(function (b) { b.onclick = function () { d = b.getAttribute("data-d"); all("[data-d]").forEach(function (y) { y.classList.toggle("on", y === b); }); }; });
      go.onclick = function () {
        var pool = Q.filter(function (x) { return d === "mix" || x.lv === d; }), fresh = shuffle(pool.filter(function (x) { return !(R.sql[x.id] && R.sql[x.id].ok); })), old = shuffle(pool.filter(function (x) { return R.sql[x.id] && R.sql[x.id].ok; }));
        TS = { d: d === "mix" ? "Mixed" : LV[d], qs: fresh.concat(old).slice(0, 5).map(function (x) { return x.id; }), i: 0, ans: [], left: 1500, done: false };
        stopT(); timer = setInterval(function () { if (!TS || TS.done) return stopT(); TS.left--; var t = $("#r12tm"); if (t) { t.textContent = fmtT(TS.left); t.classList.toggle("low", TS.left < 120); } if (TS.left <= 0) { toast("Time is up"); finishT(); } }, 1000);
        render();
      };
      return;
    }
    var ag = $("#r12again"); if (ag) { ag.onclick = function () { TS = null; render(); }; return; }
    if (!TS || TS.done) return;
    var x = QBY[TS.qs.at(TS.i)], ta = $("#r12code"), out = $("#r12out");
    function next(a) { TS.ans.push(a); TS.i++; if (TS.i >= TS.qs.length) finishT(); else render(); }
    $("#r12run").onclick = function () { runInto(ta.value, out); };
    $("#r12skip").onclick = function () { next({ ok: false, sql: "" }); };
    $("#r12sub").onclick = function () { var sql = ta.value; check(sql, x).then(function (r) { if (r.ok) { var s = R.sql[x.id] = R.sql[x.id] || { n: 0 }; if (!s.ok) s.ok = today(); save(); } next({ ok: r.ok, sql: sql }); }); };
  };
  window.addEventListener("hashchange", function () { if ((location.hash || "").indexOf("#/r12/timed") !== 0) stopT(); });

  /* ---------- Excel case tests ---------- */
  V.xl = function () {
    var h = header("Excel case tests", "#/r12") + '<div class="card muted">Timed tests like real assessments. Download the CSV files, solve in Excel on your laptop, then type the answers here. The timer keeps running even if you switch apps.</div>';
    XL.forEach(function (t) { var r = R.xl[t.id]; h += '<a class="card r12q" href="#/r12/xt/' + t.id + '"><span class="big">📊</span><span><b>' + esc(t.t) + '</b><br><span class="muted">' + t.qs.length + " questions · " + t.mins + " min · files: " + t.files.join(", ") + (r ? " · best " + r.best + "/" + t.qs.length : "") + "</span></span></a>"; });
    return h;
  };
  function remaining(start, mins) { return start ? mins * 60 - Math.floor((Date.now() - start) / 1000) : mins * 60; }
  V.xt = function (id) {
    var t = XL.filter(function (x) { return x.id === id; }).at(0); if (!t) return header("Not found", "#/r12/xl");
    var st = R.xl[id] = R.xl[id] || { best: 0 }, left = remaining(st.start, t.mins);
    var h = header(t.t, "#/r12/xl") + '<div class="card hero"><p>' + esc(t.brief) + '</p><div class="row">' + t.files.map(function (f) { return '<button type="button" class="btn small r12dl" data-f="' + f + '">⬇ ' + f + ".csv</button>"; }).join("") + "</div></div>";
    if (!st.start || st.res) h += '<button class="btn wide ok" id="r12xs">' + (st.res ? "Retake the test" : "Start the " + t.mins + "-minute test") + "</button>";
    if (st.start && !st.res) h += '<div class="r12bar"><b>Answer all ' + t.qs.length + ' questions</b><span class="r12tm' + (left < 0 ? " low" : "") + '" id="r12tm">' + (left < 0 ? "+" + fmtT(-left) + " over" : fmtT(left)) + "</span></div>";
    if (st.start || st.res) {
      h += '<div class="card">' + t.qs.map(function (q, k) {
        var v = (st.ans || {})[k] || "", res = st.res ? st.res.at(k) : null;
        return '<div class="r12a"><label><b>' + (k + 1) + ".</b> " + esc(q.at(0)) + '</label><input class="search r12in" data-k="' + k + '" value="' + esc(v) + '"' + (st.res ? " disabled" : "") + ' inputmode="' + (q.at(1) === "n" ? "decimal" : "text") + '">' + (res !== null ? '<div class="' + (res ? "r12ok" : "r12no") + '">' + (res ? "✓ Correct" : "✗ Expected " + esc(nf(q.at(2)))) + ' · <span class="muted">' + esc(q.at(4)) + "</span></div>" : "") + "</div>";
      }).join("") + "</div>";
      if (!st.res) h += '<button class="btn wide ok" id="r12xsub">Submit answers</button>';
      else h += '<div class="card hero center"><h2>' + st.res.filter(Boolean).length + " / " + t.qs.length + "</h2><p>Time used " + fmtT(st.used) + " of " + t.mins + ":00" + (st.used > t.mins * 60 ? " (over time)" : "") + "</p></div>";
    }
    return h;
  };
  V.xt.after = function (id) {
    var t = XL.filter(function (x) { return x.id === id; }).at(0); if (!t) return; var st = R.xl[id];
    all(".r12dl").forEach(function (b) { b.onclick = function () { if (!D.download) { toast("Open Laptop labs > Datasets to download"); return; } b.textContent = "…"; D.download(b.getAttribute("data-f")).then(function () { b.textContent = "✓ " + b.getAttribute("data-f") + ".csv"; }, function (e) { toast(e.message); }); }; });
    var s = $("#r12xs"); if (s) s.onclick = function () { st.start = Date.now(); st.ans = {}; st.res = null; save(); render(); };
    all(".r12in").forEach(function (i) { i.addEventListener("input", function () { st.ans = st.ans || {}; st.ans[i.getAttribute("data-k")] = i.value; save(); }); });
    var sb = $("#r12xsub"); if (sb) sb.onclick = function () { st.res = t.qs.map(function (q, k) { return okAns(q, (st.ans || {})[k]); }); st.used = Math.floor((Date.now() - st.start) / 1000); var sc = st.res.filter(Boolean).length; st.best = Math.max(st.best || 0, sc); save(); if (sc >= 7) D.confetti(); render(); };
    stopT(); if (st.start && !st.res) timer = setInterval(function () { var el = $("#r12tm"); if (!el) return stopT(); var l = remaining(st.start, t.mins); el.textContent = l < 0 ? "+" + fmtT(-l) + " over" : fmtT(l); el.classList.toggle("low", l < 300); }, 1000);
  };
  window.addEventListener("hashchange", function () { if ((location.hash || "").indexOf("#/r12/xt") !== 0 && (location.hash || "").indexOf("#/r12/timed") !== 0) stopT(); });

  /* ---------- Power BI take-homes ---------- */
  V.pbi = function () {
    var h = header("Power BI take-homes", "#/r12") + '<div class="card muted">Realistic interview take-home tasks. Build on your laptop in Power BI Desktop, check your numbers here, then score yourself honestly with the interviewer\'s rubric.</div>';
    PB.forEach(function (p) { var r = R.pbi[p.id]; h += '<a class="card r12q" href="#/r12/pt/' + p.id + '"><span class="big">⚡</span><span><b>' + esc(p.t) + '</b><br><span class="muted">' + p.hours + " h · " + p.cp.length + " checkpoints · rubric " + p.rub.length + " criteria" + (r && r.score != null ? " · scored " + r.score + "/100" : "") + "</span></span></a>"; });
    return h;
  };
  V.pt = function (id) {
    var p = PB.filter(function (x) { return x.id === id; }).at(0); if (!p) return header("Not found", "#/r12/pbi");
    var st = R.pbi[id] = R.pbi[id] || { req: {}, cp: {}, rub: {} }, left = remaining(st.start, p.hours * 60);
    var h = header(p.t, "#/r12/pbi") + '<div class="card hero"><p>' + esc(p.brief) + '</p><div class="row">' + p.files.map(function (f) { return '<button type="button" class="btn small r12dl" data-f="' + f + '">⬇ ' + f + ".csv</button>"; }).join("") + "</div></div>";
    h += st.start ? '<div class="r12bar"><b>Time box ' + p.hours + ' h</b><span class="r12tm' + (left < 0 ? " low" : "") + '" id="r12tm">' + (left < 0 ? "+" + fmtT(-left) + " over" : fmtT(left)) + '</span></div>' : '<button class="btn wide ok" id="r12ps">Start the ' + p.hours + "-hour timer</button>";
    h += '<div class="card"><h3>1. Requirements</h3>' + p.req.map(function (r, k) { return '<label class="r12chk"><input type="checkbox" class="r12rq" data-k="' + k + '"' + (st.req[k] ? " checked" : "") + "> " + esc(r) + "</label>"; }).join("") + "</div>";
    var cpOk = p.cp.filter(function (c, k) { return okCp(c, st.cp[k]); }).length;
    h += '<div class="card"><h3>2. Check your numbers (' + cpOk + "/" + p.cp.length + ')</h3><p class="muted">Type the values your report shows. Percentages as numbers (e.g. 24.9).</p>' + p.cp.map(function (c, k) { var v = st.cp[k] || "", has = String(v).trim() !== "", ok = okCp(c, v); return '<div class="r12a"><label>' + esc(c.at(0)) + (c.at(3) ? " (" + c.at(3) + ")" : "") + '</label><input class="search r12cp" data-k="' + k + '" value="' + esc(v) + '" inputmode="decimal"><div class="r12m" id="r12m' + k + '">' + (has ? (ok ? '<span class="r12ok">✓ matches</span>' : '<span class="r12no">✗ check this - re-check filters (Completed / Active) and relationships</span>') : "") + "</div></div>"; }).join("") + '<button type="button" class="btn small ghost" id="r12reveal">Show expected values</button><div id="r12exp"></div></div>';
    var tot = p.rub.reduce(function (s, r) { return s + r.at(1); }, 0), sc = p.rub.reduce(function (s, r, k) { return s + (st.rub[k] || 0) / 4 * r.at(1); }, 0);
    h += '<div class="card"><h3>3. Score yourself like an interviewer</h3><p class="muted">0 = missing · 2 = acceptable · 4 = excellent</p>' + p.rub.map(function (r, k) { return '<div class="r12rub"><div><b>' + esc(r.at(0)) + '</b> <span class="muted">(' + r.at(1) + " pts)</span><br><span class=\"muted\">" + esc(r.at(2)) + '</span></div><div class="r12sc">' + [0, 1, 2, 3, 4].map(function (v) { return '<button type="button" class="' + (st.rub[k] === v ? "on" : "") + '" data-r="' + k + '" data-v="' + v + '">' + v + "</button>"; }).join("") + "</div></div>"; }).join("") + '<div class="r12tot">Total: <b>' + Math.round(sc / tot * 100) + "/100</b>" + (st.score != null ? ' · saved ' + st.score + "/100" : "") + '</div><button class="btn ok" id="r12save">Save score</button></div>';
    h += '<div class="card tip"><b>What strong candidates do:</b> validate every KPI against a second method (SQL or Excel), explain assumptions in a text box, keep 2 pages focused, and finish with clear recommendations. Re-use your Power BI labs 1-6 and 13.</div>';
    return h;
  };
  V.pt.after = function (id) {
    var p = PB.filter(function (x) { return x.id === id; }).at(0); if (!p) return; var st = R.pbi[id];
    all(".r12dl").forEach(function (b) { b.onclick = function () { if (!D.download) { toast("Open Laptop labs > Datasets to download"); return; } D.download(b.getAttribute("data-f")).then(function () { b.textContent = "✓ " + b.getAttribute("data-f") + ".csv"; }); }; });
    var s = $("#r12ps"); if (s) s.onclick = function () { st.start = Date.now(); save(); render(true); };
    all(".r12rq").forEach(function (c) { c.onchange = function () { st.req[c.getAttribute("data-k")] = c.checked; save(); }; });
    all(".r12cp").forEach(function (i) { i.addEventListener("change", function () { var k = i.getAttribute("data-k"); st.cp[k] = i.value; save(); var c = p.cp.at(+k), ok = okCp(c, i.value); $("#r12m" + k).innerHTML = String(i.value).trim() ? (ok ? '<span class="r12ok">✓ matches</span>' : '<span class="r12no">✗ check this - re-check filters (Completed / Active) and relationships</span>') : ""; }); });
    $("#r12reveal").onclick = function () { $("#r12exp").innerHTML = '<div class="pre">' + p.cp.map(function (c) { return esc(c.at(0)) + ": " + esc(nf(c.at(1))) + (c.at(3) ? " " + c.at(3) : ""); }).join("\n") + "</div>"; };
    all("[data-r]").forEach(function (b) { b.onclick = function () { st.rub[b.getAttribute("data-r")] = +b.getAttribute("data-v"); save(); render(true); }; });
    $("#r12save").onclick = function () { var tot = p.rub.reduce(function (a, r) { return a + r.at(1); }, 0), sc = p.rub.reduce(function (a, r, k) { return a + (st.rub[k] || 0) / 4 * r.at(1); }, 0); st.score = Math.round(sc / tot * 100); st.date = today(); save(); if (st.score >= 75) D.confetti(); toast("Score saved: " + st.score + "/100"); render(true); };
    stopT(); if (st.start) timer = setInterval(function () { var el = $("#r12tm"); if (!el) return stopT(); var l = remaining(st.start, p.hours * 60); el.textContent = l < 0 ? "+" + fmtT(-l) + " over" : fmtT(l); }, 1000);
  };

  /* ============================================================ ROUTER, ENTRY POINTS, STYLES */
  function current() { var h = location.hash || ""; if (h !== "#/r12" && h.indexOf("#/r12/") !== 0) return null; var p = h.split("?").shift().replace(/^#\/r12\/?/, "").split("/"); return { name: p.shift() || "hub", a: p.shift() }; }
  function render(keep) {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.hub, y = window.scrollY;
    main.classList.remove("r10on"); main.innerHTML = v(c.a); if (v.after) v.after(c.a);
    all("nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#/r12"); });
    window.scrollTo(0, keep ? y : 0);
  }
  window.addEventListener("hashchange", function () { render(); });
  function entry() {
    var h = location.hash || ""; if (!(h === "" || h === "#" || h === "#/" || h === "#/home")) return;
    if (main.querySelector(".r12home")) return;
    var anchor = main.querySelector(".r10dash .r10plan") || main.querySelector(".hero"); if (!anchor) return;
    var a = document.createElement("a"); a.className = "card r12home"; a.href = "#/r12";
    a.innerHTML = '<span class="big">🎯</span><span><b>Interview prep</b><span class="muted">' + solvedN() + '/60 SQL interview questions · Excel case tests · Power BI take-homes</span></span><span class="btn small">Open</span>';
    anchor.parentNode.insertBefore(a, anchor.nextSibling);
  }
  new MutationObserver(function () { if (!current()) entry(); }).observe(main, { childList: true, subtree: true });
  var nav = document.querySelector("nav");
  if (nav && !nav.querySelector(".r12nav")) { var l = document.createElement("a"); l.className = "r8nav r12nav"; l.href = "#/r12"; l.innerHTML = "<span>🎯</span>Interview prep"; var srch = nav.querySelector(".r8navs"); if (srch) nav.insertBefore(l, srch); else nav.appendChild(l); }
  var css = document.createElement("style");
  css.textContent = [
    ".r12k{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}.r12k div{background:rgba(255,255,255,.13);border-radius:10px;padding:8px 4px;text-align:center}.r12k b{display:block;font-size:1.15rem}.r12k span{font-size:.72rem}",
    ".r12grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.r12tile{display:flex;flex-direction:column;gap:3px;margin:0}@media (min-width:1024px){.r12grid{grid-template-columns:repeat(4,1fr)}}",
    ".r12chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.r12chip{border:1.5px solid var(--line);background:var(--card);color:var(--text);border-radius:999px;padding:6px 11px;font:inherit;font-size:.82rem;cursor:pointer}.r12chip.on{background:var(--brand);border-color:var(--brand);color:#fff}",
    ".r12q{display:flex;gap:10px;align-items:flex-start;padding:11px 14px}.r12q>span:last-child{flex:1;min-width:0}",
    ".r12st{flex:0 0 26px;height:26px;border-radius:50%;background:var(--line);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:.8rem;color:#fff}.r12st.ok{background:var(--good)}.r12st.try{background:var(--brand2)}",
    ".r12lv{display:inline-block;font-size:.72rem;font-weight:800;border-radius:7px;padding:1px 8px}.r12lv.M{background:#2563EB33;color:#60A5FA}.r12lv.H{background:#DC262633;color:#F87171}",
    ".r12bar{display:flex;justify-content:space-between;align-items:center;margin:8px 0}.r12tm{font:700 1.15rem ui-monospace,monospace;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:4px 10px}.r12tm.low{background:var(--bad);color:#fff}",
    ".r12a{padding:9px 0;border-bottom:1px solid var(--line)}.r12a label{display:block;margin-bottom:5px}.r12ok{color:var(--good);font-weight:700;font-size:.88rem}.r12no{color:#F87171;font-weight:700;font-size:.88rem}.r12m{min-height:4px;margin-top:3px}",
    ".r12chk{display:flex;gap:9px;align-items:flex-start;padding:7px 0;border-bottom:1px solid var(--line)}.r12chk input{width:20px;height:20px;flex:0 0 20px;accent-color:var(--brand)}",
    ".r12rub{display:flex;gap:10px;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid var(--line);flex-wrap:wrap}.r12sc{display:flex;gap:4px}.r12sc button{width:34px;height:34px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--text);font-weight:700;cursor:pointer}.r12sc button.on{background:var(--brand);border-color:var(--brand);color:#fff}",
    ".r12tot{margin:10px 0;font-size:1.05rem}.r12home{display:flex;gap:12px;align-items:center;border-left:4px solid #7C3AED;border-radius:18px}.r12home>span:nth-child(2){flex:1;display:flex;flex-direction:column}"
  ].join("\n");
  document.head.appendChild(css);
  if (current()) render(); else entry();
})();
