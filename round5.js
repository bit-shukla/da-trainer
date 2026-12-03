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

  /* ---------- fetch with cache (GitHub allows 60 requests/hour without login) ---------- */
  function cached(key, maxHours, loader) {
    var c = R.cache[key];
    if (c && Date.now() - c.t < maxHours * 3600e3) return Promise.resolve({ data: c.d, when: c.t, fromCache: true });
    return loader().then(function (d) { R.cache[key] = { t: Date.now(), d: d }; save(); return { data: d, when: Date.now(), fromCache: false }; })
      .catch(function (e) { if (c) return { data: c.d, when: c.t, fromCache: true, stale: e.message }; throw e; });
  }
  function getJSON(url) {
    return fetch(url, { headers: { Accept: "application/vnd.github+json" } }).then(function (r) {
      if (r.status === 403 || r.status === 429) {
        var reset = +r.headers.get("x-ratelimit-reset"), mins = reset ? Math.max(1, Math.round((reset * 1000 - Date.now()) / 60000)) : 60;
        throw new Error("GitHub's free limit was reached. Try again in about " + mins + " minute(s).");
      }
      if (!r.ok) throw new Error("GitHub returned an error (" + r.status + ").");
      return r.json();
    }, function () { throw new Error("No internet connection - showing saved data if available."); });
  }
  function getText(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error("Download failed (" + r.status + ")."); return r.text(); }, function () { throw new Error("No internet connection - showing saved data if available."); }); }
  function stamp(res) { return '<div class="muted">' + (res.fromCache ? "Saved copy from " : "Updated ") + new Date(res.when).toLocaleString() + (res.stale ? " · " + esc(res.stale) : "") + "</div>"; }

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
    var h = header("Explore & update", "#/home");
    h += '<div class="card hero"><h2>' + covered + " / " + cov.length + ' skills covered in this app</h2>' + bar(covered / cov.length) + '<div class="muted">You have completed ' + mastered + " of them · " + TOPICS.length + " lessons in total</div></div>";
    h += '<div class="grid2">';
    [["#/r5/coverage", "✅", "Coverage audit", "Every data analyst skill, checked"],
     ["#/r5/roadmap", "🗺️", "Community roadmap", "Live from GitHub (MIT)"],
     ["#/r5/projects", "🛠️", "Real projects", "Live, recently updated on GitHub"],
     ["#/r5/news", "📰", "Tool updates", "Latest releases of analyst tools"],
     ["#/r5/list", "📌", "My study list", R.list.length + " saved"],
     ["#/r5/links", "🔗", "Trusted links", "Official docs and roadmaps"]
    ].forEach(function (t) { h += '<a class="card r5tile" href="' + t.at(0) + '"><span class="big">' + t.at(1) + "</span><b>" + t.at(2) + '</b><span class="muted">' + t.at(3) + "</span></a>"; });
    return h + "</div>";
  };
  V.coverage = function () {
    var cov = coverage(), h = header("Coverage audit", "#/r5");
    var covered = cov.filter(function (c) { return c.covered; }).length;
    h += '<div class="card muted">A checklist of ' + cov.length + " skills a data analyst needs (foundations to career). For each skill the app checks which lessons teach it and how far you have got. " + covered + " covered" + (covered < cov.length ? ", " + (cov.length - covered) + " missing - update content files." : " - full coverage.") + "</div>";
    AREAS.forEach(function (a) {
      var items = cov.filter(function (c) { return c.area === a.at(0); }); if (!items.length) return;
      var c1 = items.filter(function (c) { return c.covered; }).length, done = items.reduce(function (s, c) { return s + c.learned; }, 0) / items.length;
      h += '<details class="card"><summary><span class="pline"><span>' + esc(a.at(2) + " " + a.at(1)) + '</span><span class="muted">' + c1 + "/" + items.length + " covered · you " + Math.round(done * 100) + "%</span></span>" + bar(done) + "</summary>";
      items.forEach(function (c) {
        h += '<div class="r5skill"><span class="r5dot ' + (c.covered ? (c.learned >= 1 ? "ok" : "half") : "no") + '"></span><div><b>' + esc(c.skill) + "</b>";
        if (c.covered) h += '<div class="r5ids">' + c.have.map(function (id) { var t = TBY[id]; return '<a href="#/topic/' + id + '">' + (app().learned[id] ? "✅ " : "📘 ") + esc(t.at(1)) + "</a>"; }).join("") + "</div>";
        else h += '<div class="muted">Not in the app yet.</div>';
        h += "</div></div>";
      });
      h += "</details>";
    });
    return h + '<div class="card muted">● green = learned · ● amber = in the app, not learned yet · ● red = missing</div>';
  };

  /* ============================================================ COMMUNITY ROADMAP (live) */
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
  function cleanText(s) { var out = "", skip = 0; String(s).split("").forEach(function (ch) { if (ch === "<") skip = 1; if (!skip && "*_`".indexOf(ch) < 0) out += ch; if (ch === ">") skip = 0; }); return out.replace(/\s+/g, " ").trim(); }
  var MAPWORDS = [["statist", "st"], ["excel", "xl"], ["sql", "sql"], ["database", "sql"], ["python", "py"], ["pandas", "py"], ["power bi", "pbi"], ["powerbi", "pbi"], ["tableau", "tab"], ["visual", "viz"], ["business intelligence", "viz"], ["soft skill", "found"], ["resume", "car"], ["cv", "car"], ["interview", "car"], ["career", "car"], ["job", "car"], ["portfolio", "car"], ["project", "car"], ["machine learning", "ai"], ["ai", "ai"], ["data engineering", "de"], ["etl", "de"], ["story", "story"], ["communication", "story"]];
  function mapArea(title) { var t = " " + title.toLowerCase() + " ", hit = MAPWORDS.filter(function (m) { return t.indexOf(m.at(0)) >= 0; }).at(0); return hit ? hit.at(1) : null; }
  V.roadmap = function () {
    var s = SOURCES.roadmap, repoUrl = "https://github.com/" + s.owner + "/" + s.repo;
    return header("Community roadmap", "#/r5") + '<div class="card muted">Fetched live from <a href="' + repoUrl + '" target="_blank" rel="noopener">' + s.owner + "/" + s.repo + '</a> on GitHub (' + s.licence + ' licence, about 1,100 stars). Each section is matched to the area in this app that teaches it. Tap ＋ to save a resource to your study list.</div><div class="row"><button class="btn small ghost" id="rmref">↻ Refresh now</button></div><div id="rmbox"><div class="muted">Loading…</div></div>';
  };
  V.roadmap.after = function (force) {
    var s = SOURCES.roadmap, url = "https://raw.githubusercontent.com/" + s.owner + "/" + s.repo + "/" + s.branch + "/" + s.file;
    if (force === "force") delete R.cache.roadmap;
    $("#rmref").onclick = function () { delete R.cache.roadmap; save(); V.roadmap.after(); };
    cached("roadmap", 24 * 7, function () { return getText(url).then(parseMarkdown); }).then(function (res) {
      var secs = res.data, h = stamp(res);
      if (!secs.length) { $("#rmbox").innerHTML = h + '<div class="err">The roadmap file format changed - open it on GitHub instead.</div>'; return; }
      secs.forEach(function (sec, i) {
        if (sec.level > 3) return;
        var area = mapArea(sec.title);
        h += '<details class="card"' + (i < 2 ? " open" : "") + '><summary>' + esc(sec.title) + (area ? ' <span class="tag">In app: ' + esc(areaName(area)) + "</span>" : "") + "</summary>";
        sec.text.forEach(function (p) { h += '<p class="muted">' + esc(p.length > 260 ? p.slice(0, 260) + "…" : p) + "</p>"; });
        if (area) h += '<a class="btn small ghost" href="#/area/' + area + '">Open ' + esc(areaName(area)) + " lessons</a>";
        sec.links.slice(0, 25).forEach(function (l) { h += '<div class="r5link"><a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.t) + '</a><button type="button" class="btn small ghost r5add" data-t="' + esc(l.t) + '" data-u="' + esc(l.url) + '" data-s="Roadmap: ' + esc(sec.title) + '">' + (inList(l.url) ? "✓" : "＋") + "</button></div>"; });
        h += "</details>";
      });
      $("#rmbox").innerHTML = h; bindAdd();
    }).catch(function (e) { $("#rmbox").innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
  };
  function bindAdd() {
    all(".r5add").forEach(function (b) { b.onclick = function () { if (addList({ t: b.getAttribute("data-t"), url: b.getAttribute("data-u"), src: b.getAttribute("data-s") })) { b.textContent = "✓"; toast("Saved to My study list"); } else toast("Already in your list"); }; });
  }

  /* ============================================================ LIVE PROJECTS */
  var projFilter = "all";
  V.projects = function (f) {
    projFilter = SOURCES.projects.some(function (p) { return p.at(0) === f; }) ? f : "all";
    var h = header("Real projects", "#/r5") + '<div class="card muted">Live search of public GitHub repositories updated in the last 90 days, most-starred first. Use them for ideas: rebuild one with BrightMart data or a public dataset, then publish your own version with a README.</div>';
    h += '<div class="tabs r5tabs">' + SOURCES.projects.map(function (p) { return '<a class="' + (p.at(0) === projFilter ? "on" : "") + '" href="#/r5/projects/' + p.at(0) + '">' + esc(p.at(1)) + "</a>"; }).join("") + '</div><div id="pjbox"><div class="muted">Searching GitHub…</div></div>';
    return h;
  };
  V.projects.after = function () {
    var p = SOURCES.projects.filter(function (x) { return x.at(0) === projFilter; }).at(0), since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
    var q = encodeURIComponent(p.at(2) + " in:name,description,readme pushed:>" + since);
    cached("proj-" + projFilter, 6, function () { return getJSON("https://api.github.com/search/repositories?q=" + q + "&sort=stars&order=desc&per_page=20").then(function (j) { return (j.items || []).map(function (r) { return { n: r.full_name, d: r.description || "", s: r.stargazers_count, u: r.html_url, p: r.pushed_at, l: r.language || "", t: (r.topics || []).slice(0, 5) }; }); }); })
      .then(function (res) {
        var h = stamp(res);
        if (!res.data.length) h += '<div class="card muted">No results right now - try another filter.</div>';
        res.data.forEach(function (r) {
          var u = safeUrl(r.u);
          h += '<div class="card r5repo"><div class="pline"><a href="' + esc(u) + '" target="_blank" rel="noopener"><b>' + esc(r.n) + '</b></a><span class="muted">⭐ ' + r.s.toLocaleString() + "</span></div>" + (r.d ? "<p>" + esc(r.d.length > 180 ? r.d.slice(0, 180) + "…" : r.d) + "</p>" : "") + '<div class="muted">' + (r.l ? esc(r.l) + " · " : "") + "updated " + ago(r.p) + (r.t.length ? " · " + r.t.map(esc).join(", ") : "") + '</div><button type="button" class="btn small ghost r5add" data-t="Project: ' + esc(r.n) + '" data-u="' + esc(u) + '" data-s="GitHub projects">' + (inList(u) ? "✓ Saved" : "＋ Save idea") + "</button></div>";
        });
        $("#pjbox").innerHTML = h + '<div class="muted">Results come from GitHub search and are not reviewed - check the code and licence before reusing anything.</div>'; bindAdd();
      }).catch(function (e) { $("#pjbox").innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
  };

  /* ============================================================ TOOL NEWS */
  V.news = function () { return header("Tool updates", "#/r5") + '<div class="card muted">Latest official releases of popular analyst tools, read live from their GitHub pages. Power BI, Tableau and Excel publish updates on their own blogs - see Trusted links.</div><div id="nwbox"><div class="muted">Loading…</div></div>'; };
  V.news.after = function () {
    cached("news", 24, function () {
      return Promise.all(SOURCES.releases.map(function (r) {
        return getJSON("https://api.github.com/repos/" + r.at(0) + "/" + r.at(1) + "/releases/latest").then(function (j) { return { name: r.at(2), tag: j.tag_name, date: j.published_at, url: j.html_url, body: String(j.body || "").slice(0, 400) }; }, function (e) { return { name: r.at(2), err: e.message }; });
      }));
    }).then(function (res) {
      var h = stamp(res);
      res.data.forEach(function (x) {
        if (x.err) { h += '<div class="card"><b>' + esc(x.name) + '</b><div class="muted">' + esc(x.err) + "</div></div>"; return; }
        h += '<div class="card"><div class="pline"><b>' + esc(x.name) + " " + esc(x.tag) + '</b><span class="muted">' + ago(x.date) + '</span></div><p class="muted r5body">' + esc(cleanText(x.body.split("#").join(" "))) + '</p><a href="' + esc(safeUrl(x.url)) + '" target="_blank" rel="noopener">Release notes ›</a></div>';
      });
      $("#nwbox").innerHTML = h;
    }).catch(function (e) { $("#nwbox").innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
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
    ["Official docs", [["SQLite SQL reference", "https://www.sqlite.org/lang.html"], ["pandas user guide", "https://pandas.pydata.org/docs/user_guide/index.html"], ["Excel functions (Microsoft Support)", "https://support.microsoft.com/office/excel-functions-alphabetical-b3944572-255d-4efb-bb96-c6d90033e188"], ["DAX function reference (Microsoft Learn)", "https://learn.microsoft.com/dax/dax-function-reference"], ["Power BI documentation", "https://learn.microsoft.com/power-bi/"], ["Tableau help", "https://help.tableau.com/"]]],
    ["Practice and datasets", [["Kaggle datasets", "https://www.kaggle.com/datasets"], ["Open Government Data India", "https://data.gov.in/"], ["World Bank open data", "https://data.worldbank.org/"], ["GitHub topic: data-analysis-project", "https://github.com/topics/data-analysis-project"]]]
  ];
  V.links = function () {
    var h = header("Trusted links", "#/r5") + '<div class="card muted">Open in your browser. roadmap.sh content is linked, not copied, because its licence allows personal use only.</div>';
    LINKS.forEach(function (g) { h += '<div class="card"><h3>' + esc(g.at(0)) + "</h3>" + g.at(1).map(function (l) { return '<div class="r5link"><a href="' + esc(l.at(1)) + '" target="_blank" rel="noopener">' + esc(l.at(0)) + '</a><button type="button" class="btn small ghost r5add" data-t="' + esc(l.at(0)) + '" data-u="' + esc(l.at(1)) + '" data-s="Trusted links">' + (inList(l.at(1)) ? "✓" : "＋") + "</button></div>"; }).join("") + "</div>"; });
    return h;
  };
  V.links.after = function () { bindAdd(); };

  /* ============================================================ ROUTER, HOME CARD, STYLES */
  function current() { var h = location.hash || ""; if (h.indexOf("#/r5") !== 0) return null; var p = h.split("?").shift().replace(/^#\/r5\/?/, "").split("/"); return { name: p.shift() || "hub", a: p.shift() }; }
  function render(keep) {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.hub, y = window.scrollY;
    main.innerHTML = v.call(null, c.a);
    if (v.after) v.after.call(null, c.a);
    all("nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === "learn"); });
    window.scrollTo(0, keep ? y : 0);
  }
  function homeCard() {
    var h = location.hash || "#/home";
    if (h !== "#/home" && h !== "#/" && h !== "#") return;
    if (main.querySelector(".r5home") || !main.querySelector(".hero")) return;
    var cov = coverage(), covered = cov.filter(function (c) { return c.covered; }).length;
    var box = document.createElement("div"); box.className = "card r5home";
    box.innerHTML = '<div class="row spread nomar"><b>🌐 Explore & update</b><a href="#/r5">Open ›</a></div><div class="grid3">' +
      '<a class="tile" href="#/r5/coverage">✅<span>' + covered + "/" + cov.length + ' skills</span></a><a class="tile" href="#/r5/roadmap">🗺️<span>Roadmap</span></a><a class="tile" href="#/r5/projects">🛠️<span>Live projects</span></a></div>';
    var anchor = main.querySelector(".r4home") || main.querySelector(".r3home") || main.querySelector(".cont") || main.querySelector(".hero");
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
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
  new MutationObserver(function () { if (!current()) homeCard(); }).observe(main, { childList: true });
  if (current()) render(); else homeCard();
})();
