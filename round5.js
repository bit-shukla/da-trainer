/* round5.js - Data Analyst Trainer add-on: Coverage audit, live community roadmap from GitHub,
   live real-world projects, tool release news and a personal study list.
   Load AFTER app.js (and round3.js / round4.js if present). Keeps its own data in "dat-r5-v1". */
(function () {
  "use strict";
  var KEY5 = "dat-r5-v1", APPKEY = "dat-progress-v1";
  var main = document.getElementById("main");
  if (!main || typeof TOPICS === "undefined") return;

  /* ============================================================ SKILL CHECKLIST
     area | skill | lesson ids in this app that teach it (space separated) */
  var CHECK = [
    "found|What data analysis is, the analyst role and toolbox|found.data found.analyst found.roles found.tools",
    "found|Analysis workflow (ask, prepare, process, analyse, share, act)|found.workflow",
    "found|Types of analytics (descriptive to prescriptive)|found.types",
    "found|Asking SMART questions and gathering requirements|found.smart found.requirements",
    "found|Data types, grain, dimensions and measures|found.types2 found.grain found.dimmeasure",
    "found|Structured, semi-structured and unstructured data|found.structured",
    "found|File formats (CSV, Excel, JSON, Parquet)|found.formats",
    "found|Data sources, collection, APIs and scraping|found.sources found.apis found.scraping",
    "found|Data lifecycle|found.lifecycle",
    "found|Data quality, missing data and outliers|found.quality found.missing found.outliers",
    "found|Metadata and data dictionaries|found.metadata",
    "found|Bias, critical thinking and sanity checks|found.bias found.critical found.sanity",
    "found|Ethics, privacy and data protection|found.privacy",
    "found|Reproducible work|found.reproducible",
    "found|Soft skills and communication|found.softskills",
    "found|Metrics and KPIs|found.kpi",
    "xl|Workbook basics and cell references|xl.basics xl.refs",
    "xl|Shortcuts and Excel Tables|xl.shortcuts xl.tables",
    "xl|Aggregations and rounding|xl.agg xl.round",
    "xl|Logical functions (IF, IFS, AND, OR)|xl.if",
    "xl|Conditional functions (COUNTIFS, SUMIFS, MAXIFS)|xl.countif xl.sumifs xl.maxifs",
    "xl|Lookups (XLOOKUP, VLOOKUP, INDEX MATCH)|xl.lookup",
    "xl|Text and date functions|xl.text xl.dates",
    "xl|Errors and SUMPRODUCT|xl.errors xl.sumproduct",
    "xl|Ranking functions|xl.rank",
    "xl|Dynamic arrays, LET and LAMBDA|xl.dynamic xl.let",
    "xl|Data cleaning, Text to Columns, Flash Fill|xl.clean xl.textcols",
    "xl|Data validation and conditional formatting|xl.validation xl.condfmt",
    "xl|Power Query|xl.pq",
    "xl|PivotTables basic and advanced|xl.pivot xl.pivotadv",
    "xl|Data Model and Power Pivot|xl.powerpivot",
    "xl|Charts and dashboards|xl.charts xl.dashboard",
    "xl|What-if analysis (Goal Seek, Data Tables)|xl.whatif",
    "xl|Macros, VBA and Office Scripts|xl.macros",
    "xl|Google Sheets|xl.sheets",
    "sql|Relational databases and keys|sql.what sql.keys sql.normal",
    "sql|SELECT, aliases, DISTINCT, ORDER BY, LIMIT|sql.select sql.alias sql.orderby sql.limit",
    "sql|Filtering (WHERE, IN, BETWEEN, LIKE)|sql.where sql.in sql.like",
    "sql|NULL handling and CAST|sql.null sql.cast",
    "sql|Aggregation, GROUP BY, HAVING|sql.agg sql.groupby",
    "sql|CASE and conditional aggregation|sql.case sql.condagg",
    "sql|Joins, self joins and the fan-out trap|sql.join sql.leftjoin sql.selfjoin sql.fanout",
    "sql|UNION, INTERSECT, EXCEPT|sql.union sql.setops",
    "sql|String and date functions|sql.string sql.dates sql.datemath",
    "sql|Subqueries and CTEs|sql.subquery sql.cte",
    "sql|Recursive CTEs|sql.recursive",
    "sql|Window functions (ranking, LAG, running totals, frames)|sql.window sql.rankfns sql.lag sql.running sql.frames sql.pct",
    "sql|Pivoting and unpivoting|sql.pivotsql",
    "sql|Duplicates, medians, gaps and islands|sql.dupes sql.percentile sql.gaps",
    "sql|Views, DML and transactions|sql.views sql.dml sql.transactions",
    "sql|Indexes, query plans and order of execution|sql.index sql.order",
    "sql|Readable SQL and common patterns|sql.style sql.patterns",
    "sql|SQL dialects and JSON in SQL|sql.dialects sql.json",
    "py|Python basics, strings and collections|py.basics py.strings py.collections",
    "py|Control flow, functions and comprehensions|py.flow py.functions2 py.comprehension",
    "py|Errors and debugging|py.errors",
    "py|Setup: Jupyter, VS Code, virtual environments|py.setup",
    "py|NumPy|py.numpy",
    "py|Loading and reading files|pd.load py.files",
    "py|Selecting, filtering and sorting|pd.select pd.filter pd.sort",
    "py|New columns, apply, map, transform|pd.newcols py.apply",
    "py|Cleaning, types, missing values, duplicates|pd.clean pd.types pd.missing pd.dupes",
    "py|Regular expressions|py.regex",
    "py|groupby and named aggregations|pd.groupby pd.agg",
    "py|merge, concat, melt and pivot|pd.merge pd.concat pd.reshape pd.pivot",
    "py|Dates and time series|pd.dates pd.timeseries",
    "py|Binning|pd.cut",
    "py|Charts (matplotlib, seaborn, plotly)|pd.plot py.seaborn",
    "py|JSON and APIs|py.json",
    "py|SQL from Python|py.sqlpy",
    "py|Statistical tests in Python|py.scipy",
    "py|Intro to machine learning (scikit-learn)|py.sklearn",
    "py|Automating reports|pd.automate",
    "st|Central tendency and spread|st.center st.spread",
    "st|Distributions, normal curve and CLT|st.dist st.normal",
    "st|Z-scores and outliers|st.zscore",
    "st|Probability and Bayes|st.prob st.bayes",
    "st|Sampling and populations|st.sampling",
    "st|Correlation vs causation|st.corr",
    "st|Hypothesis tests and p-values|st.pvalue st.ttest st.chi2",
    "st|ANOVA and non-parametric tests|st.anova",
    "st|Confidence intervals, power, effect size|st.ci st.power st.effect",
    "st|A/B testing and multiple testing|st.ab st.multiple",
    "st|Regression (linear and logistic)|st.regression st.logistic",
    "st|Time series, seasonality and forecasting|st.seasonality st.forecast",
    "st|Statistical traps|st.traps",
    "viz|Choosing the right chart and how we read charts|viz.choose viz.encoding",
    "viz|Bar, line, stacked, pie charts|viz.bar viz.line viz.stacked viz.pie",
    "viz|Distributions, scatter and heatmaps|viz.dist viz.scatter viz.heatmap",
    "viz|Waterfall, funnel, KPI cards|viz.waterfall viz.funnel viz.kpi",
    "viz|Small multiples and maps|viz.smallmult viz.maps",
    "viz|Design, colour and accessibility|viz.design viz.color viz.access",
    "viz|Misleading charts|viz.mislead",
    "viz|Dashboard layout|viz.dashboard",
    "viz|BI tools landscape (incl. Looker Studio)|viz.tools viz.looker",
    "pbi|Power BI overview and Service|pbi.what pbi.service",
    "pbi|Power Query and M|pbi.pq pbi.m",
    "pbi|Star schema, relationships and date table|pbi.model pbi.date",
    "pbi|DAX measures, CALCULATE, context, iterators|pbi.measures pbi.calculate pbi.filtercontext pbi.iterators",
    "pbi|Time intelligence and calculation groups|pbi.time pbi.calcgroups",
    "pbi|Visuals, interactions, bookmarks, field parameters|pbi.visuals pbi.interact pbi.bookmarks",
    "pbi|Row-level security|pbi.rls",
    "pbi|Performance, gateways and refresh|pbi.perf pbi.refresh",
    "pbi|Fabric and Copilot|pbi.fabric",
    "tab|Tableau basics and pills|tab.what tab.pills",
    "tab|Data connections, relationships, Prep, extracts|tab.connect tab.prep",
    "tab|Calculated fields, LODs, table calcs|tab.calc tab.tablecalc",
    "tab|Parameters, filters, sets, groups|tab.params tab.filters tab.sets",
    "tab|Maps, dual axis, dashboards|tab.maps tab.dash",
    "tab|Tableau Public|tab.public",
    "de|ETL/ELT and pipelines|de.etl de.orchestration",
    "de|Warehouses, lakes and cloud platforms|de.warehouse de.cloud",
    "de|Dimensional modelling and SCDs|de.star de.scd",
    "de|dbt, testing and data quality|de.dbt de.quality",
    "de|Governance and lineage|de.governance",
    "de|Git and version control|de.git car.github",
    "de|Big data basics (Spark)|de.bigdata",
    "story|Storytelling frameworks (FSN, SCQA, action titles)|story.fsn story.scqa story.titles",
    "story|Audience, presenting and summary emails|story.audience story.present story.email",
    "story|Stakeholder management|story.stakeholders",
    "story|Business metrics (general, marketing, product, finance)|story.metrics story.marketing story.product story.finance",
    "story|Segmentation (RFM), cohorts, LTV and churn|story.rfm story.cohort story.ltv",
    "story|Funnels, root cause and variance analysis|story.funnel story.rootcause story.variance",
    "story|Pricing and promotion analysis|story.pricing",
    "ai|AI, ML and LLM fundamentals|ai.what ai.terms ai.ml",
    "ai|Prompting and verifying AI output|ai.prompt ai.verify ai.llmwork",
    "ai|AI safety and AI in analyst tools|ai.safe ai.copilot",
    "car|Portfolio, README, GitHub, datasets|car.portfolio car.readme car.github car.kaggle",
    "car|CV and LinkedIn|car.cv car.linkedin",
    "car|Interviews, STAR, case studies, take-homes|car.interview car.star car.case car.takehome",
    "car|Job search, offers and negotiation|car.apply car.negotiate",
    "car|First 90 days in the job|car.firstjob"
  ].map(function (s) { var p = s.split("|"); return { area: p.at(0), skill: p.at(1), ids: p.at(2).split(" ") }; });

  window.DAT_SKILLS = CHECK;

  var SOURCES = {
    roadmap: { owner: "mtahiraslan", repo: "data-analyst-roadmap", branch: "main", file: "README.md", licence: "MIT" },
    releases: [["pandas-dev", "pandas", "pandas"], ["duckdb", "duckdb", "DuckDB"], ["dbt-labs", "dbt-core", "dbt Core"], ["apache", "superset", "Apache Superset"], ["plotly", "plotly.py", "Plotly"], ["numpy", "numpy", "NumPy"]],
    projects: [["all", "All", "data analysis project"], ["sql", "SQL", "sql data analysis project"], ["pbi", "Power BI", "power bi dashboard"], ["py", "Python", "python data analysis project"], ["xl", "Excel", "excel dashboard project"], ["tab", "Tableau", "tableau dashboard"]]
  };

  /* ============================================================ STATE + HELPERS */
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var R = load(KEY5); R.cache = R.cache || {}; R.list = R.list || [];
  function save() { try { localStorage.setItem(KEY5, JSON.stringify(R)); } catch (e) { R.cache = {}; localStorage.setItem(KEY5, JSON.stringify(R)); } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function header(title, back) { return '<div class="top">' + (back ? '<a class="back" href="' + back + '">‹</a>' : "") + "<h1>" + esc(title) + "</h1></div>"; }
  function bar(p) { return '<div class="bar"><span style="width:' + Math.round(Math.max(0, Math.min(1, p)) * 100) + '%"></span></div>'; }
  function toast(msg) { var t = document.getElementById("toast"); if (!t) return; t.textContent = msg; t.className = "show"; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ""; }, 2400); }
  function safeUrl(u) { u = String(u || "").trim(); return u.indexOf("https://") === 0 || u.indexOf("http://") === 0 ? u : ""; }
  function ago(iso) { var d = (Date.now() - new Date(iso).getTime()) / 864e5; return d < 1 ? "today" : d < 2 ? "yesterday" : d < 60 ? Math.round(d) + " days ago" : Math.round(d / 30) + " months ago"; }
  function areaName(id) { var a = AREAS.filter(function (x) { return x.at(0) === id; }).at(0); return a ? a.at(2) + " " + a.at(1) : id; }
  var TBY = {}; TOPICS.forEach(function (t) { TBY[t.at(0)] = t; });
  function app() { var s = load(APPKEY); s.learned = s.learned || {}; return s; }
  function inList(url) { return R.list.some(function (x) { return x.url === url; }); }
  function addList(item) { if (!item.url || inList(item.url)) return false; R.list.unshift({ t: item.t, url: item.url, src: item.src, done: false, at: new Date().toISOString().slice(0, 10) }); save(); return true; }

  /* ---------- robust fetch layer ----------
     timeouts, retries with back-off, mirrors, ETag revalidation, rate-limit tracking,
     offline detection, stale-while-revalidate cache and storage-quota handling */
  R.rate = R.rate || {};
  var NET = { calls: 0, retries: 0, mirrors: 0 };
  function ghErr(msg, kind) { var e = new Error(msg); e.kind = kind; return e; }
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function host(u) { return String(u).split("/").slice(2, 3).join(""); }
  function timed(url, opts, ms) {
    var ctl = window.AbortController ? new AbortController() : null, t = null, o = {};
    Object.keys(opts || {}).forEach(function (k) { o[k] = opts[k]; });
    if (ctl) o.signal = ctl.signal;
    return new Promise(function (ok, bad) {
      t = setTimeout(function () { if (ctl) ctl.abort(); bad(ghErr("The request timed out.", "retry")); }, ms || 12000);
      fetch(url, o).then(function (r) { clearTimeout(t); ok(r); }, function () { clearTimeout(t); bad(ghErr("Network error - check your connection.", "retry")); });
    });
  }
  function rateBlocked() { return R.rate.remaining === 0 && R.rate.reset * 1000 > Date.now(); }
  function rateMsg() { var mins = Math.max(1, Math.round((R.rate.reset * 1000 - Date.now()) / 60000)); return "GitHub's free limit (60 requests per hour) is used up. It resets in about " + mins + " minute(s)."; }
  function noteRate(r) { var rem = r.headers.get("x-ratelimit-remaining"); if (rem !== null && rem !== "") R.rate = { remaining: +rem, limit: +(r.headers.get("x-ratelimit-limit") || 60), reset: +(r.headers.get("x-ratelimit-reset") || 0) }; }
  function request(url, kind, etag) {
    if (navigator.onLine === false) return Promise.reject(ghErr("You are offline.", "offline"));
    var api = url.indexOf("api.github.com") >= 0, attempt = 0;
    if (api && rateBlocked()) return Promise.reject(ghErr(rateMsg(), "rate"));
    var headers = api ? { Accept: "application/vnd.github+json" } : {};
    if (etag) headers["If-None-Match"] = etag;
    function go() {
      NET.calls++;
      return timed(url, { headers: headers, cache: "no-cache" }, 12000).then(function (r) {
        if (api) noteRate(r);
        if (r.status === 304) return { notModified: true };
        if (r.status === 429 || (r.status === 403 && r.headers.get("x-ratelimit-remaining") === "0")) {
          if (!R.rate.reset) R.rate = { remaining: 0, limit: 60, reset: Math.round(Date.now() / 1000) + 3600 };
          R.rate.remaining = 0; throw ghErr(rateMsg(), "rate");
        }
        if (r.status >= 500) throw ghErr("GitHub is having problems (" + r.status + ").", "retry");
        if (!r.ok) throw ghErr("Not available (" + r.status + ").", "http");
        var tag = r.headers.get("etag");
        return (kind === "json" ? r.json() : r.text()).then(function (body) { return { body: body, etag: tag }; }, function () { throw ghErr("GitHub sent an unreadable response.", "retry"); });
      });
    }
    function loop() { return go().catch(function (e) { if (e.kind === "retry" && attempt < 2) { attempt++; NET.retries++; return sleep(attempt === 1 ? 800 : 2400).then(loop); } throw e; }); }
    return loop().then(function (x) { save(); return x; }, function (e) { save(); throw e; });
  }
  function firstOk(urls, kind, validate) {
    var i = 0, lastErr = null;
    function next() {
      if (i >= urls.length) return Promise.reject(lastErr || ghErr("All sources failed.", "http"));
      var u = urls.at(i); i++;
      return request(u, kind).then(function (res) {
        if (validate && !validate(res.body)) throw ghErr("Unexpected content from " + host(u) + ".", "http");
        res.source = host(u); return res;
      }).catch(function (e) { lastErr = e; if (e.kind === "offline") throw e; if (i < urls.length) NET.mirrors++; return next(); });
    }
    return next();
  }
  function putCache(key, entry) {
    R.cache[key] = entry;
    try { localStorage.setItem(KEY5, JSON.stringify(R)); return; } catch (x) { /* storage full - drop the oldest saved items */ }
    var keys = Object.keys(R.cache).filter(function (k) { return k !== key; }).sort(function (a, b) { return R.cache[a].t - R.cache[b].t; });
    while (keys.length) { delete R.cache[keys.shift()]; try { localStorage.setItem(KEY5, JSON.stringify(R)); return; } catch (y) { /* keep dropping */ } }
  }
  /* stale-while-revalidate: draw the saved copy at once, then refresh in the background when it is old */
  function cachedLoad(key, maxHours, loader, draw, fail) {
    var c = R.cache[key];
    if (c) draw({ data: c.d, when: c.t, fromCache: true, src: c.s, checking: Date.now() - c.t >= maxHours * 3600e3 });
    if (c && Date.now() - c.t < maxHours * 3600e3) return;
    loader(c).then(function (res) {
      if (res.notModified && c) { c.t = Date.now(); putCache(key, c); draw({ data: c.d, when: c.t, fromCache: false, src: c.s, same: true }); return; }
      var e = { t: Date.now(), d: res.data, e: res.etag || "", s: res.source || "" };
      putCache(key, e); draw({ data: e.d, when: e.t, fromCache: false, src: e.s });
    }).catch(function (err) {
      if (c) draw({ data: c.d, when: c.t, fromCache: true, src: c.s, stale: err.message });
      else fail(err);
    });
  }
  function stamp(res) {
    var t = new Date(res.when).toLocaleString(), src = res.src && res.src !== "api.github.com" && res.src !== "raw.githubusercontent.com" ? " · via " + esc(res.src) + " (mirror)" : "";
    if (res.checking) return '<div class="muted r5stamp">Saved copy from ' + t + src + ' · checking for updates…</div>';
    if (res.stale) return '<div class="muted r5stamp">Saved copy from ' + t + src + " · " + esc(res.stale) + "</div>";
    return '<div class="muted r5stamp">' + (res.fromCache ? "Saved copy from " : res.same ? "Checked - no changes · " : "Updated ") + t + src + "</div>";
  }
  function statusHTML() {
    var on = navigator.onLine !== false, r = R.rate, keys = Object.keys(R.cache);
    var rate = r.limit ? r.remaining + " of " + r.limit + " GitHub requests left" + (r.reset ? " (resets " + new Date(r.reset * 1000).toLocaleTimeString().slice(0, 5) + ")" : "") : "GitHub requests: not used yet";
    return '<div class="card r5status"><b>Connection</b><div class="muted">' + (on ? "🟢 Online" : "🔴 Offline - showing saved copies") + " · " + rate + " · " + keys.length + ' saved result(s)</div><div class="row"><button type="button" class="btn small ghost" id="r5clear">Clear saved results</button></div></div>';
  }

  /* ============================================================ COVERAGE */
  function coverage() {
    var S = app();
    return CHECK.map(function (c) {
      var have = c.ids.filter(function (id) { return TBY.hasOwnProperty(id); });
      var learned = have.filter(function (id) { return S.learned[id]; });
      return { area: c.area, skill: c.skill, ids: c.ids, have: have, covered: have.length > 0, full: have.length === c.ids.length, learned: have.length ? learned.length / have.length : 0 };
    });
  }
  var V = {};
  V.hub = function () {
    var cov = coverage(), covered = cov.filter(function (c) { return c.covered; }).length, mastered = cov.filter(function (c) { return c.learned >= 1; }).length;
    var h = header
