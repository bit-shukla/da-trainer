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
  var R = load(KEY5); R.cache = R.cache || {}; R.list = R.list || []; R.rate = R.rate || {};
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

  /* ---------- robust fetch layer: timeouts, retries, mirrors, ETag, rate limit, offline ---------- */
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
    function loop() { return go().catch(function (e) { if (e.kind === "retry" && attempt < 2) { attempt++; return sleep(attempt === 1 ? 800 : 2400).then(loop); } throw e; }); }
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
      }).catch(function (e) { lastErr = e; if (e.kind === "offline") throw e; return next(); });
    }
    return next();
  }
  function putCache(key, entry) {
    R.cache[key] = entry;
    try { localStorage.setItem(KEY5, JSON.stringify(R)); return; } catch (x) { /* storage full - drop the oldest saved items */ }
    var keys = Object.keys(R.cache).filter(function (k) { return k !== key; }).sort(function (a, b) { return R.cache[a].t - R.cache[b].t; });
    while (keys.length) { delete R.cache[keys.shift()]; try { localStorage.setItem(KEY5, JSON.stringify(R)); return; } catch (y) { /* keep dropping */ } }
  }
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
    if (res.checking) return '<div class="muted r5stamp">Saved copy from ' + t + src + " · checking for updates…</div>";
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
      return { area: c.area, skill: c.skill, ids: c.ids, have: have, covered: have.length > 0, learned: have.length ? learned.length / have.length : 0 };
    });
  }
  var V = {};
  V.hub = function () {
    var cov = coverage(), covered = cov.filter(function (c) { return c.covered; }).length, mastered = cov.filter(function (c) { return c.learned >= 1; }).length;
    var h = header("Explore & update", "#/home");
    h += '<div class="card hero"><h2>' + covered + " / " + cov.length + " skills covered in this app</h2>" + bar(covered / cov.length) + '<div class="muted">You have completed ' + mastered + " of them · " + TOPICS.length + " lessons in total</div></div>";
    h += '<div class="grid2">';
    [["#/r5/coverage", "✅", "Coverage audit", "Every data analyst skill, checked"],
     ["#/r5/roadmap", "🗺️", "Community roadmap", "Live from GitHub (MIT)"],
     ["#/r5/projects", "🛠️", "Real projects", "Live, recently updated on GitHub"],
     ["#/r5/news", "📰", "Tool updates", "Latest releases of analyst tools"],
     ["#/r5/list", "📌", "My study list", R.list.length + " saved"],
     ["#/r5/links", "🔗", "Trusted links", "Official docs and roadmaps"]
    ].forEach(function (t) { h += '<a class="card r5tile" href="' + t.at(0) + '"><span class="big">' + t.at(1) + "</span><b>" + t.at(2) + '</b><span class="muted">' + t.at(3) + "</span></a>"; });
    return h + "</div>" + statusHTML();
  };
  V.hub.after = function () { $("#r5clear").onclick = function () { R.cache = {}; R.rate = {}; save(); toast("Saved results cleared"); render(true); }; };
  V.coverage = function () {
    var cov = coverage(), h = header("Coverage audit", "#/r5"), S = app();
    var covered = cov.filter(function (c) { return c.covered; }).length;
    h += '<div class="card muted">A checklist of ' + cov.length + " skills a data analyst needs. For each skill the app checks which lessons teach it and how far you have got. " + covered + " covered" + (covered < cov.length ? ", " + (cov.length - covered) + " missing." : " - full coverage.") + "</div>";
    AREAS.forEach(function (a) {
      var items = cov.filter(function (c) { return c.area === a.at(0); }); if (!items.length) return;
      var c1 = items.filter(function (c) { return c.covered; }).length, done = items.reduce(function (s, c) { return s + c.learned; }, 0) / items.length;
      h += '<details class="card"><summary><span class="pline"><span>' + esc(a.at(2) + " " + a.at(1)) + '</span><span class="muted">' + c1 + "/" + items.length + " covered · you " + Math.round(done * 100) + "%</span></span>" + bar(done) + "</summary>";
      items.forEach(function (c) {
        h += '<div class="r5skill"><span class="r5dot ' + (c.covered ? (c.learned >= 1 ? "ok" : "half") : "no") + '"></span><div><b>' + esc(c.skill) + "</b>";
        if (c.covered) h += '<div class="r5ids">' + c.have.map(function (id) { return '<a href="#/topic/' + id + '">' + (S.learned[id] ? "✅ " : "📘 ") + esc(TBY[id].at(1)) + "</a>"; }).join("") + "</div>";
        else h += '<div class="muted">Not in the app yet.</div>';
        h += "</div></div>";
      });
      h += "</details>";
    });
    return h + '<div class="card muted">● green = learned · ● amber = in the app, not learned yet · ● red = missing</div>';
  };

  /* ============================================================ COMMUNITY ROADMAP (live) */
  function cleanText(s) { var out = "", skip = 0; String(s).split("").forEach(function (ch) { if (ch === "<") skip = 1; if (!skip && "*_`".indexOf(ch) < 0) out += ch; if (ch === ">") skip = 0; }); return out.replace(/\s+/g, " ").trim(); }
  function extractLinks(t) {
    var out = [], i = 0;
    while (i < t.length) {
      var a = t.indexOf("[", i); if (a < 0) break;
      var b = t.indexOf("]", a + 1); if (b < 0) break;
      if (t.charAt(b + 1) === "(") {
        var c = t.indexOf(")", b + 2); if (c < 0) break;
        var label = cleanText(t.slice(a + 1, b)), url = safeUrl(t.slice(b + 2, c).split(" ").at(0));
        if (url && label && url.indexOf(".png") < 0 && url.indexOf(".jpg") < 0) out.push({ t: label, url: url });
        i = c + 1;
      } else i = b + 1;
    }
    return out;
  }
  function parseMarkdown(md) {
    var lines = md.split("\n"), sections = [], cur = null;
    lines.forEach(function (ln) {
      var t = ln.trim(), level = 0; while (t.charAt(level) === "#") level++;
      if (level && t.charAt(level) === " ") {
        if (level > 3 && cur) { var sub = cleanText(t.slice(level + 1)); if (sub && cur.text.length < 3) cur.text.push("» " + sub); return; }
        cur = { level: level, title: cleanText(t.slice(level + 1)), links: [], text: [] }; sections.push(cur); return;
      }
      if (!cur || !t) return;
      var found = extractLinks(t);
      found.forEach(function (l) { cur.links.push(l); });
      if (!found.length && cur.text.length < 3 && t.charAt(0) !== "<" && t.charAt(0) !== "!") cur.text.push(cleanText(t));
    });
    return sections.filter(function (s) { return s.links.length || s.text.length; });
  }
  var MAPWORDS = [["statist", "st"], ["excel", "xl"], ["sql", "sql"], ["database", "sql"], ["python", "py"], ["pandas", "py"], ["power bi", "pbi"], ["powerbi", "pbi"], ["tableau", "tab"], ["visual", "viz"], ["business intelligence", "viz"], ["soft skill", "found"], ["resume", "car"], ["interview", "car"], ["career", "car"], ["job", "car"], ["portfolio", "car"], ["project", "car"], ["machine learning", "ai"], ["data engineering", "de"], ["etl", "de"], ["story", "story"], ["communication", "story"]];
  function mapArea(title) { var t = " " + title.toLowerCase() + " ", hit = MAPWORDS.filter(function (m) { return t.indexOf(m.at(0)) >= 0; }).at(0); return hit ? hit.at(1) : null; }
  function bindAdd() {
    all(".r5add").forEach(function (b) { b.onclick = function () { if (addList({ t: b.getAttribute("data-t"), url: b.getAttribute("data-u"), src: b.getAttribute("data-s") })) { b.textContent = "✓"; toast("Saved to My study list"); } else toast("Already in your list"); }; });
  }
  V.roadmap = function () {
    var s = SOURCES.roadmap, repoUrl = "https://github.com/" + s.owner + "/" + s.repo;
    return header("Community roadmap", "#/r5") + '<div class="card muted">Fetched live from <a href="' + repoUrl + '" target="_blank" rel="noopener">' + s.owner + "/" + s.repo + "</a> on GitHub (" + s.licence + ' licence). Each section is matched to the area in this app that teaches it. Tap ＋ to save a resource to your study list.</div><div class="row"><button class="btn small ghost" id="rmref">↻ Refresh now</button></div><div id="rmbox"><div class="muted">Loading…</div></div>';
  };
  V.roadmap.after = function () {
    var s = SOURCES.roadmap, path = s.owner + "/" + s.repo;
    var urls = [s.branch, "master"].reduce(function (acc, br) { return acc.concat(["https://raw.githubusercontent.com/" + path + "/" + br + "/" + s.file, "https://cdn.jsdelivr.net/gh/" + path + "@" + br + "/" + s.file]); }, []);
    $("#rmref").onclick = function () { delete R.cache.roadmap; save(); $("#rmbox").innerHTML = '<div class="muted">Loading…</div>'; V.roadmap.after(); };
    function draw(res) {
      var h = stamp(res);
      res.data.forEach(function (sec, i) {
        if (sec.level > 3) return;
        var area = mapArea(sec.title);
        h += '<details class="card"' + (i < 2 ? " open" : "") + "><summary>" + esc(sec.title) + (area ? ' <span class="tag">In app: ' + esc(areaName(area)) + "</span>" : "") + "</summary>";
        sec.text.forEach(function (p) { h += '<p class="muted">' + esc(p.length > 260 ? p.slice(0, 260) + "…" : p) + "</p>"; });
        if (area) h += '<a class="btn small ghost" href="#/area/' + area + '">Open ' + esc(areaName(area)) + " lessons</a>";
        sec.links.slice(0, 25).forEach(function (l) { h += '<div class="r5link"><a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.t) + '</a><button type="button" class="btn small ghost r5add" data-t="' + esc(l.t) + '" data-u="' + esc(l.url) + '" data-s="Roadmap: ' + esc(sec.title) + '">' + (inList(l.url) ? "✓" : "＋") + "</button></div>"; });
        h += "</details>";
      });
      var box = $("#rmbox"); if (box) { box.innerHTML = h; bindAdd(); }
    }
    cachedLoad("roadmap", 24 * 7, function () {
      return firstOk(urls, "text", function (t) { return typeof t === "string" && t.length > 500 && t.indexOf("#") >= 0; }).then(function (res) {
        var secs = parseMarkdown(res.body);
        if (secs.length < 3) throw ghErr("The roadmap file format changed.", "http");
        return { data: secs, source: res.source };
      });
    }, draw, function (e) {
      var box = $("#rmbox"); if (!box) return;
      box.innerHTML = '<div class="err">' + esc(e.message) + '</div><div class="card"><p>The roadmap could not be loaded. You can still:</p><a class="btn small" href="https://github.com/' + path + '" target="_blank" rel="noopener">Open it on GitHub</a> <a class="btn small ghost" href="#/r5/coverage">Use the Coverage audit</a></div>';
    });
  };

  /* ============================================================ LIVE PROJECTS */
  var projFilter = "all";
  var FALLBACK_IDEAS = [["Data quality audit before a board report", "#/r6/project/q1"], ["Product portfolio ABC analysis", "#/r6/project/q2"], ["Regional manager scorecard", "#/r6/project/q3"], ["Seasonality and Q4 stock planning", "#/r6/project/q4"], ["RFM customer segmentation in SQL", "#/r6/project/q5"], ["Financial data reconciliation", "#/r7p/project/recon"], ["HR attrition analytics", "#/r7p/project/hr"], ["Customer churn analysis", "#/r7p/project/churn"]];
  V.projects = function (f) {
    projFilter = SOURCES.projects.some(function (p) { return p.at(0) === f; }) ? f : "all";
    var h = header("Real projects", "#/r5") + '<div class="card muted">Live search of public GitHub repositories updated in the last 90 days, most-starred first. Use them for ideas, then publish your own version with a README.</div>';
    h += '<div class="tabs r5tabs">' + SOURCES.projects.map(function (p) { return '<a class="' + (p.at(0) === projFilter ? "on" : "") + '" href="#/r5/projects/' + p.at(0) + '">' + esc(p.at(1)) + "</a>"; }).join("") + '</div><div class="row"><button class="btn small ghost" id="pjref">↻ Refresh now</button></div><div id="pjbox"><div class="muted">Searching GitHub…</div></div>';
    return h;
  };
  V.projects.after = function () {
    var p = SOURCES.projects.filter(function (x) { return x.at(0) === projFilter; }).at(0), since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10), key = "proj-" + projFilter;
    var url = "https://api.github.com/search/repositories?q=" + encodeURIComponent(p.at(2) + " in:name,description,readme pushed:>" + since) + "&sort=stars&order=desc&per_page=20";
    $("#pjref").onclick = function () { delete R.cache[key]; save(); $("#pjbox").innerHTML = '<div class="muted">Searching GitHub…</div>'; V.projects.after(); };
    function draw(res) {
      var h = stamp(res);
      if (!res.data.length) h += '<div class="card muted">No results right now - try another filter.</div>';
      res.data.forEach(function (r) {
        var u = safeUrl(r.u); if (!u) return;
        h += '<div class="card r5repo"><div class="pline"><a href="' + esc(u) + '" target="_blank" rel="noopener"><b>' + esc(r.n) + '</b></a><span class="muted">⭐ ' + Number(r.s || 0).toLocaleString() + "</span></div>" + (r.d ? "<p>" + esc(r.d.length > 180 ? r.d.slice(0, 180) + "…" : r.d) + "</p>" : "") + '<div class="muted">' + (r.l ? esc(r.l) + " · " : "") + "updated " + ago(r.p) + (r.t.length ? " · " + r.t.map(esc).join(", ") : "") + '</div><button type="button" class="btn small ghost r5add" data-t="Project: ' + esc(r.n) + '" data-u="' + esc(u) + '" data-s="GitHub projects">' + (inList(u) ? "✓ Saved" : "＋ Save idea") + "</button></div>";
      });
      var box = $("#pjbox"); if (box) { box.innerHTML = h + '<div class="muted">Results come from GitHub search and are not reviewed - check the code and licence before reusing anything.</div>'; bindAdd(); }
    }
    cachedLoad(key, 6, function (c) {
      return request(url, "json", c && c.e).then(function (res) {
        if (res.notModified) return res;
        if (!res.body || !Array.isArray(res.body.items)) throw ghErr("GitHub returned an unexpected search result.", "http");
        return { etag: res.etag, data: res.body.items.map(function (r) { return { n: r.full_name, d: r.description || "", s: r.stargazers_count, u: r.html_url, p: r.pushed_at, l: r.language || "", t: (r.topics || []).slice(0, 5) }; }) };
      });
    }, draw, function (e) {
      var box = $("#pjbox"); if (!box) return;
      box.innerHTML = '<div class="err">' + esc(e.message) + '</div><div class="card"><b>Project ideas you can start now (offline)</b>' + FALLBACK_IDEAS.map(function (x) { return '<a class="r5link" href="' + x.at(1) + '">🏗️ ' + esc(x.at(0)) + "</a>"; }).join("") + "</div>";
    });
  };

  /* ============================================================ TOOL NEWS */
  V.news = function () { return header("Tool updates", "#/r5") + '<div class="card muted">Latest official releases of popular analyst tools, read live from their GitHub pages.</div><div class="row"><button class="btn small ghost" id="nwref">↻ Refresh now</button></div><div id="nwbox"><div class="muted">Loading…</div></div>'; };
  V.news.after = function () {
    $("#nwref").onclick = function () { delete R.cache.news; save(); $("#nwbox").innerHTML = '<div class="muted">Loading…</div>'; V.news.after(); };
    function draw(res) {
      var h = stamp(res);
      res.data.forEach(function (x) {
        var page = "https://github.com/" + x.repo + "/releases";
        if (x.err) { h += '<div class="card"><b>' + esc(x.name) + '</b><div class="muted">' + esc(x.err) + '</div><a href="' + page + '" target="_blank" rel="noopener">Open releases page ›</a></div>'; return; }
        h += '<div class="card"><div class="pline"><b>' + esc(x.name) + " " + esc(x.tag) + '</b><span class="muted">' + ago(x.date) + '</span></div><p class="muted r5body">' + esc(cleanText(String(x.body || "").split("#").join(" "))) + '</p><a href="' + esc(safeUrl(x.url) || page) + '" target="_blank" rel="noopener">Release notes ›</a></div>';
      });
      var box = $("#nwbox"); if (box) box.innerHTML = h;
    }
    cachedLoad("news", 24, function (c) {
      var old = {}; if (c) c.d.forEach(function (x) { old[x.repo] = x; });
      return Promise.all(SOURCES.releases.map(function (r) {
        var repo = r.at(0) + "/" + r.at(1), prev = old[repo];
        return request("https://api.github.com/repos/" + repo + "/releases/latest", "json", prev && !prev.err ? prev.etag : "").then(function (res) {
          if (res.notModified && prev) return prev;
          var j = res.body || {}; if (!j.tag_name) throw ghErr("No published release found.", "http");
          return { repo: repo, name: r.at(2), tag: j.tag_name, date: j.published_at, url: j.html_url, body: String(j.body || "").slice(0, 400), etag: res.etag };
        }).catch(function (e) { if (prev && !prev.err) return prev; return { repo: repo, name: r.at(2), err: e.message }; });
      })).then(function (list) {
        if (list.every(function (x) { return x.err; })) throw ghErr(list.at(0).err, "http");
        return { data: list };
      });
    }, draw, function (e) { var box = $("#nwbox"); if (box) box.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
  };

  /* ============================================================ STUDY LIST + LINKS */
  V.list = function () {
    var h = header("My study list", "#/r5");
    h += '<div class="card"><b>Add your own</b><input id="lt" class="search" placeholder="Title (e.g. Window functions video)"><input id="lu" class="search" placeholder="https://…"><button class="btn small" id="ladd">＋ Add</button></div>';
    if (!R.list.length) return h + '<div class="card muted">Nothing saved yet. Save resources from the Community roadmap or ideas from Real projects.</div>';
    var open = R.list.filter(function (x) { return !x.done; }).length;
    h += '<div class="muted">' + open + " to do · " + (R.list.length - open) + " done</div>";
    R.list.forEach(function (x, i) { h += '<div class="card r5item' + (x.done ? " done" : "") + '"><button type="button" class="r5chk" data-i="' + i + '">' + (x.done ? "✅" : "⬜") + '</button><div><a href="' + esc(safeUrl(x.url)) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a><div class="muted">' + esc(x.src || "") + " · added " + esc(x.at) + '</div></div><button type="button" class="btn small ghost r5del" data-i="' + i + '">✕</button></div>'; });
    return h;
  };
  V.list.after = function () {
    $("#ladd").onclick = function () { var t = $("#lt").value.trim(), u = safeUrl($("#lu").value); if (!t || !u) { toast("Enter a title and a link starting with https://"); return; } addList({ t: t, url: u, src: "My link" }); render(); };
    all(".r5chk").forEach(function (b) { b.onclick = function () { var x = R.list.at(+b.getAttribute("data-i")); x.done = !x.done; save(); render(true); }; });
    all(".r5del").forEach(function (b) { b.onclick = function () { R.list.splice(+b.getAttribute("data-i"), 1); save(); render(true); }; });
  };
  var LINKS = [
    ["Roadmaps", [["roadmap.sh - Data Analyst roadmap (interactive)", "https://roadmap.sh/data-analyst"], ["mtahiraslan/data-analyst-roadmap (MIT)", "https://github.com/mtahiraslan/data-analyst-roadmap"], ["GitHub topic: data-analyst-roadmap", "https://github.com/topics/data-analyst-roadmap"]]],
    ["Official docs", [["SQLite SQL reference", "https://www.sqlite.org/lang.html"], ["pandas user guide", "https://pandas.pydata.org/docs/user_guide/index.html"], ["DAX function reference (Microsoft Learn)", "https://learn.microsoft.com/dax/dax-function-reference"], ["Power BI documentation", "https://learn.microsoft.com/power-bi/"], ["Tableau help", "https://help.tableau.com/"]]],
    ["Practice and datasets", [["Kaggle datasets", "https://www.kaggle.com/datasets"], ["Open Government Data India", "https://data.gov.in/"], ["World Bank open data", "https://data.worldbank.org/"], ["GitHub topic: data-analysis-project", "https://github.com/topics/data-analysis-project"]]]
  ];
  V.links = function () {
    var h = header("Trusted links", "#/r5") + '<div class="card muted">Open in your browser. roadmap.sh content is linked, not copied, because its licence allows personal use only.</div>';
    LINKS.forEach(function (g) { h += '<div class="card"><h3>' + esc(g.at(0)) + "</h3>" + g.at(1).map(function (l) { return '<div class="r5link"><a href="' + esc(l.at(1)) + '" target="_blank" rel="noopener">' + esc(l.at(0)) + '</a><button type="button" class="btn small ghost r5add" data-t="' + esc(l.at(0)) + '" data-u="' + esc(l.at(1)) + '" data-s="Trusted links">' + (inList(l.at(1)) ? "✓" : "＋") + "</button></div>"; }).join("") + "</div>"; });
    return h;
  };
  V.links.after = function () { bindAdd(); };

  /* ============================================================ ROUTER, STYLES */
  function current() { var h = location.hash || ""; if (h !== "#/r5" && h.indexOf("#/r5/") !== 0) return null; var p = h.split("?").shift().replace(/^#\/r5\/?/, "").split("/"); return { name: p.shift() || "hub", a: p.shift() }; }
  function render(keep) {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.hub, y = window.scrollY;
    main.classList.remove("r10on");
    main.innerHTML = v.call(null, c.a);
    if (v.after) v.after.call(null, c.a);
    window.scrollTo(0, keep ? y : 0);
  }
  var css = document.createElement("style");
  css.textContent = ".r5tile{display:flex;flex-direction:column;gap:2px;margin:0}.r5tile .big{font-size:1.6rem}" +
    ".r5skill{display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)}.r5skill>div{flex:1;min-width:0}.r5dot{flex:0 0 12px;height:12px;border-radius:50%;margin-top:5px}.r5dot.ok{background:var(--good)}.r5dot.half{background:var(--brand2)}.r5dot.no{background:var(--bad)}" +
    ".r5ids{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:.85rem;margin-top:2px}" +
    ".r5link{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)}.r5link a{flex:1;min-width:0;overflow-wrap:anywhere}" +
    ".r5repo p{margin:.3rem 0}.r5repo .btn{margin-top:6px}.r5body{max-height:5.5em;overflow:hidden}" +
    ".r5item{display:flex;gap:10px;align-items:center}.r5item>div{flex:1;min-width:0;overflow-wrap:anywhere}.r5item.done a{text-decoration:line-through;opacity:.7}.r5chk{background:none;border:0;font-size:1.3rem;cursor:pointer}" +
    ".r5tabs{overflow-x:auto}.r5tabs a{flex:0 0 auto;padding:9px 10px}";
  document.head.appendChild(css);
  window.addEventListener("hashchange", function () { render(); });
  window.addEventListener("online", function () { if (current()) render(true); });
  if (current()) render();
})();
