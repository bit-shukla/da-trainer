/* round4.js - Data Analyst Trainer add-on: Data Studio (SQL Studio, Python Notebook, Formula Studio,
   DAX Measure Lab with 14 checked labs) and intensive Learning Tracks.
   Load AFTER app.js (and round3.js if you have it). Keeps its own progress in "dat-r4-v1". */
(function () {
  "use strict";
  var KEY4 = "dat-r4-v1", APPKEY = "dat-progress-v1";
  var SQLJS = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";
  var PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.2/full/";
  var main = document.getElementById("main");
  if (!main || typeof Engine === "undefined") return;

  /* ================================================================ CONTENT */
  var SNIPPETS = [
    ["Top N per group", "-- Top 2 products by revenue in each category\nWITH r AS (\n  SELECT category, product_name, SUM(revenue) AS rev,\n         ROW_NUMBER() OVER (PARTITION BY category ORDER BY SUM(revenue) DESC) AS rn\n  FROM sales WHERE status = 'Completed'\n  GROUP BY category, product_name)\nSELECT category, product_name, ROUND(rev) AS revenue\nFROM r WHERE rn <= 2;"],
    ["Running total", "-- Running total of completed revenue by month (2025)\nWITH m AS (\n  SELECT strftime('%Y-%m', order_date) AS month, SUM(revenue) AS rev\n  FROM sales WHERE status = 'Completed' AND order_date LIKE '2025%'\n  GROUP BY month)\nSELECT month, ROUND(rev) AS revenue,\n       ROUND(SUM(rev) OVER (ORDER BY month)) AS running_total\nFROM m ORDER BY month;"],
    ["Month-on-month growth", "-- Month-on-month change in orders\nWITH m AS (\n  SELECT strftime('%Y-%m', order_date) AS month, COUNT(*) AS orders\n  FROM orders GROUP BY month)\nSELECT month, orders,\n       orders - LAG(orders) OVER (ORDER BY month) AS change,\n       ROUND(100.0 * (orders - LAG(orders) OVER (ORDER BY month)) / LAG(orders) OVER (ORDER BY month), 1) AS pct\nFROM m ORDER BY month;"],
    ["Year-over-year by category", "SELECT category,\n       ROUND(SUM(CASE WHEN order_date LIKE '2024%' THEN revenue END)) AS rev_2024,\n       ROUND(SUM(CASE WHEN order_date LIKE '2025%' THEN revenue END)) AS rev_2025\nFROM sales WHERE status = 'Completed'\nGROUP BY category ORDER BY rev_2025 DESC;"],
    ["% of total", "SELECT region, ROUND(SUM(revenue)) AS revenue,\n       ROUND(100.0 * SUM(revenue) / SUM(SUM(revenue)) OVER (), 1) AS pct_of_total\nFROM sales WHERE status = 'Completed'\nGROUP BY region ORDER BY revenue DESC;"],
    ["Find duplicates", "-- Customer names that appear more than 5 times\nSELECT customer_name, COUNT(*) AS n\nFROM customers\nGROUP BY customer_name\nHAVING COUNT(*) > 5\nORDER BY n DESC;"],
    ["Keep latest row per key", "-- Each customer's most recent order\nWITH r AS (\n  SELECT o.*, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC, order_id DESC) AS rn\n  FROM orders o)\nSELECT customer_id, order_id, order_date, status\nFROM r WHERE rn = 1 LIMIT 20;"],
    ["Anti-join (missing rows)", "-- Customers who never placed an order\nSELECT c.customer_id, c.customer_name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.order_id IS NULL;"],
    ["Funnel / status mix", "SELECT status, COUNT(*) AS orders,\n       ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct\nFROM orders GROUP BY status ORDER BY orders DESC;"],
    ["Cohort retention", "-- Customers by first-order year and whether they ordered in 2025\nWITH f AS (SELECT customer_id, MIN(order_date) AS first_order FROM orders GROUP BY customer_id),\ny AS (SELECT DISTINCT customer_id FROM orders WHERE order_date LIKE '2025%')\nSELECT strftime('%Y', f.first_order) AS cohort, COUNT(*) AS customers,\n       SUM(y.customer_id IS NOT NULL) AS active_2025\nFROM f LEFT JOIN y ON y.customer_id = f.customer_id\nGROUP BY cohort;"],
    ["Median order value", "-- Median completed order value (no MEDIAN function in SQLite)\nWITH v AS (SELECT order_id, SUM(revenue) AS val FROM sales WHERE status = 'Completed' GROUP BY order_id),\nr AS (SELECT val, ROW_NUMBER() OVER (ORDER BY val) AS rn, COUNT(*) OVER () AS n FROM v)\nSELECT ROUND(AVG(val), 2) AS median_order_value FROM r\nWHERE rn IN ((n + 1) / 2, (n + 2) / 2);"],
    ["A/B test summary", "SELECT grp, COUNT(*) AS users, SUM(converted) AS buyers,\n       ROUND(100.0 * AVG(converted), 2) AS conv_pct\nFROM ab_test GROUP BY grp;"]
  ];

  /* name|syntax|what it does - all supported by the Formula Studio engine */
  var FUNCS = ("SUM|SUM(range)|Adds numbers;AVERAGE|AVERAGE(range)|Mean of numbers;MEDIAN|MEDIAN(range)|Middle value;MIN|MIN(range)|Smallest number;MAX|MAX(range)|Largest number;" +
    "COUNT|COUNT(range)|Counts numbers;COUNTA|COUNTA(range)|Counts non-empty cells;COUNTBLANK|COUNTBLANK(range)|Counts empty cells;ROUND|ROUND(number, digits)|Rounds to digits;" +
    "ROUNDUP|ROUNDUP(number, digits)|Rounds away from zero;ROUNDDOWN|ROUNDDOWN(number, digits)|Rounds towards zero;INT|INT(number)|Rounds down to a whole number;ABS|ABS(number)|Absolute value;" +
    "MOD|MOD(number, divisor)|Remainder;POWER|POWER(number, power)|Raises to a power;SQRT|SQRT(number)|Square root;IF|IF(test, if_true, if_false)|One of two values;" +
    "IFS|IFS(test1, value1, test2, value2, ...)|First true condition wins;AND|AND(test1, test2, ...)|TRUE if all are true;OR|OR(test1, test2, ...)|TRUE if any is true;NOT|NOT(test)|Reverses TRUE/FALSE;" +
    "IFERROR|IFERROR(value, value_if_error)|Replaces errors;IFNA|IFNA(value, value_if_na)|Replaces #N/A;ISNUMBER|ISNUMBER(value)|Is it a number?;ISTEXT|ISTEXT(value)|Is it text?;ISBLANK|ISBLANK(cell)|Is it empty?;" +
    "COUNTIF|COUNTIF(range, criteria)|Counts rows meeting one condition;COUNTIFS|COUNTIFS(range1, crit1, range2, crit2)|Counts rows meeting several conditions;" +
    "SUMIF|SUMIF(range, criteria, sum_range)|Adds values meeting one condition;SUMIFS|SUMIFS(sum_range, range1, crit1, ...)|Adds values meeting several conditions;" +
    "AVERAGEIF|AVERAGEIF(range, criteria, avg_range)|Average with a condition;AVERAGEIFS|AVERAGEIFS(avg_range, range1, crit1, ...)|Average with several conditions;" +
    "MAXIFS|MAXIFS(max_range, range1, crit1)|Largest value meeting conditions;MINIFS|MINIFS(min_range, range1, crit1)|Smallest value meeting conditions;" +
    "SUMPRODUCT|SUMPRODUCT(range1, range2)|Multiplies then adds;LARGE|LARGE(range, k)|k-th largest;SMALL|SMALL(range, k)|k-th smallest;RANK.EQ|RANK.EQ(value, range)|Position in a list;" +
    "MATCH|MATCH(value, range, 0)|Position of a value;INDEX|INDEX(range, row, col)|Value at a position;VLOOKUP|VLOOKUP(value, table, col, FALSE)|Looks right from the first column;" +
    "XLOOKUP|XLOOKUP(value, lookup_range, return_range, not_found)|Modern lookup;LEFT|LEFT(text, n)|First n characters;RIGHT|RIGHT(text, n)|Last n characters;MID|MID(text, start, n)|Characters from the middle;" +
    "LEN|LEN(text)|Length of text;UPPER|UPPER(text)|Upper case;LOWER|LOWER(text)|Lower case;PROPER|PROPER(text)|Capitalise words;TRIM|TRIM(text)|Removes extra spaces;" +
    "SUBSTITUTE|SUBSTITUTE(text, old, new)|Replaces text;FIND|FIND(find, text)|Position (case-sensitive);SEARCH|SEARCH(find, text)|Position (not case-sensitive);" +
    "CONCAT|CONCAT(text1, text2, ...)|Joins text;TEXTJOIN|TEXTJOIN(delimiter, TRUE, range)|Joins with a separator;VALUE|VALUE(text)|Text to number;UNIQUE|UNIQUE(range)|Distinct values;" +
    "ROWS|ROWS(range)|Number of rows;COLUMNS|COLUMNS(range)|Number of columns").split(";").map(function (s) { return s.split("|"); });

  var NOTEBOOKS = [
    { t: "Explore BrightMart (EDA)", cells: [
      ["md", "# Exploratory data analysis\nRun each cell with ▶ (or Ctrl+Enter). The **last line** of a cell is shown automatically, like Jupyter."],
      ["code", "sales.shape"],
      ["code", "sales.head()"],
      ["code", "sales.dtypes"],
      ["code", "# Completed revenue by category, largest first\ndone.groupby('category')['revenue'].sum().round(0).sort_values(ascending=False)"],
      ["code", "# Monthly trend\nmonthly = done.set_index('order_date')['revenue'].resample('MS').sum().round(0)\nmonthly.tail(6)"],
      ["code", "import matplotlib.pyplot as plt\nax = monthly.plot(title='Monthly completed revenue', figsize=(6, 3))\nax.set_ylabel('$')\nplt.tight_layout()"],
      ["md", "**Your turn:** add a cell below and find revenue by *region* and *channel* with `pivot_table`."]
    ] },
    { t: "Clean messy data", cells: [
      ["md", "# Cleaning a messy export\nReal exports have spaces, mixed case, text numbers, blanks and duplicates."],
      ["code", "raw = pd.DataFrame({\n    'order_id': ['O1', 'O2', 'O2', 'O3', 'O4', 'O5'],\n    'region': ['  north', 'SOUTH ', 'SOUTH ', 'East', None, 'west'],\n    'price': ['$1,299.00', '450', '450', 'abc', '120.5', '$80'],\n    'qty': [1, 2, 2, None, 3, 1]})\nraw"],
      ["code", "# 1. Remove exact duplicate rows\nclean = raw.drop_duplicates().copy()\nlen(raw), len(clean)"],
      ["code", "# 2. Standardise text\nclean['region'] = clean['region'].str.strip().str.title().fillna('Unknown')\nclean['region'].value_counts()"],
      ["code", "# 3. Text to numbers (bad values become NaN)\nclean['price'] = pd.to_numeric(clean['price'].str.replace('$', '', regex=False).str.replace(',', '', regex=False), errors='coerce')\nclean"],
      ["code", "# 4. Report what is still missing\nclean.isna().sum()"],
      ["md", "**Decide, then document:** drop rows with no price? Fill missing qty with 1? Write your choice in a note."]
    ] },
    { t: "A/B test from scratch", cells: [
      ["md", "# Did the new checkout (B) convert better?"],
      ["code", "rates = ab_test.groupby('grp')['converted'].agg(['count', 'sum', 'mean'])\nrates"],
      ["code", "n_a, n_b = rates['count']\nx_a, x_b = rates['sum']\np_a, p_b = x_a / n_a, x_b / n_b\np_pool = (x_a + x_b) / (n_a + n_b)\nse = math.sqrt(p_pool * (1 - p_pool) * (1 / n_a + 1 / n_b))\nz = (p_b - p_a) / se\np_value = 2 * (1 - 0.5 * (1 + math.erf(abs(z) / math.sqrt(2))))\nprint(f'A {p_a:.2%}  B {p_b:.2%}  lift {p_b - p_a:+.2%}  z={z:.2f}  p={p_value:.4f}')"],
      ["code", "# 95% confidence interval for the difference\nse_diff = math.sqrt(p_a * (1 - p_a) / n_a + p_b * (1 - p_b) / n_b)\nd = p_b - p_a\n(round(d - 1.96 * se_diff, 4), round(d + 1.96 * se_diff, 4))"],
      ["md", "**Write the recommendation:** is it significant (p < 0.05)? Is the lift worth it? What guardrails would you check?"]
    ] },
    { t: "Customer cohorts", cells: [
      ["md", "# Cohort retention\nGroup customers by the quarter of their first order and see how many order again later."],
      ["code", "o = orders.copy()\no['q'] = o['order_date'].dt.to_period('Q')\nfirst = o.groupby('customer_id')['q'].min().rename('cohort')\no = o.join(first, on='customer_id')\no['age'] = (o['q'] - o['cohort']).apply(lambda x: x.n)\no.head()"],
      ["code", "cohort = o.groupby(['cohort', 'age'])['customer_id'].nunique().unstack(fill_value=0)\ncohort"],
      ["code", "# Retention % = active customers / cohort size\nretention = cohort.div(cohort.iloc[:, 0], axis=0).round(2)\nretention.iloc[:, :6]"],
      ["md", "**Question:** how many new customers arrived in 2025 cohorts? What does that say about acquisition?"]
    ] },
    { t: "RFM segmentation", cells: [
      ["md", "# RFM: Recency, Frequency, Monetary"],
      ["code", "ref = done['order_date'].max()\nrfm = done.groupby('customer_id').agg(\n    recency=('order_date', lambda d: (ref - d.max()).days),\n    frequency=('order_id', 'nunique'),\n    monetary=('revenue', 'sum'))\nrfm.describe().round(1)"],
      ["code", "# Score 1-4 (4 = best). Low recency is good, so reverse its labels\nrfm['R'] = pd.qcut(rfm['recency'], 4, labels=[4, 3, 2, 1]).astype(int)\nrfm['F'] = pd.qcut(rfm['frequency'].rank(method='first'), 4, labels=[1, 2, 3, 4]).astype(int)\nrfm['M'] = pd.qcut(rfm['monetary'], 4, labels=[1, 2, 3, 4]).astype(int)\nrfm.head()"],
      ["code", "def segment(r):\n    if r.R >= 3 and r.F >= 3 and r.M >= 3: return 'Champion'\n    if r.R <= 2 and r.M >= 3: return 'At risk (valuable)'\n    if r.R >= 3: return 'Active'\n    return 'Dormant'\nrfm['segment'] = rfm.apply(segment, axis=1)\nrfm['segment'].value_counts()"],
      ["md", "**Action:** which segment gets a win-back offer? Which gets a loyalty reward?"]
    ] }
  ];

  /* [id, title, task, rows dimension, model measures, hint] */
  var DAXLABS = [
    ["d1", "Total revenue", "Create a measure Total Revenue that adds up sales[revenue] (all statuses). Rows: region.", "region", "Total Revenue = SUM ( sales[revenue] )", "SUM ( table[column] )"],
    ["d2", "Count orders", "Create a measure Orders = the number of distinct order IDs. Rows: channel.", "channel", "Orders = DISTINCTCOUNT ( sales[order_id] )", "DISTINCTCOUNT counts unique values; COUNTROWS would count order lines."],
    ["d3", "Completed revenue", "Revenue from completed orders only, using CALCULATE. Rows: category.", "category", "Completed Revenue = CALCULATE ( SUM ( sales[revenue] ), sales[status] = \"Completed\" )", "CALCULATE ( expression, sales[status] = \"Completed\" )"],
    ["d4", "Returned lines", "Count the order lines that were Returned. Rows: channel.", "channel", "Returned Lines = CALCULATE ( COUNTROWS ( sales ), sales[status] = \"Returned\" )", "COUNTROWS ( sales ) inside CALCULATE with a status filter."],
    ["d5", "Profit margin", "Margin = profit / revenue for completed orders, using DIVIDE. Rows: category.", "category", "Margin = CALCULATE ( DIVIDE ( SUM ( sales[profit] ), SUM ( sales[revenue] ) ), sales[status] = \"Completed\" )", "Divide the SUMs - never add up row-level ratios."],
    ["d6", "Average order value", "AOV for completed orders = revenue / distinct orders. Tip: define two helper measures first, then a third. Rows: segment.", "segment", "Rev = CALCULATE ( SUM ( sales[revenue] ), sales[status] = \"Completed\" )\nOrd = CALCULATE ( DISTINCTCOUNT ( sales[order_id] ), sales[status] = \"Completed\" )\nAOV = DIVIDE ( [Rev], [Ord] )", "The LAST measure in your box is the one that is checked."],
    ["d7", "Online revenue", "Completed revenue from the Online channel only. Rows: region.", "region", "Online Revenue = CALCULATE ( SUM ( sales[revenue] ), sales[status] = \"Completed\", sales[channel] = \"Online\" )", "CALCULATE accepts several filters separated by commas."],
    ["d8", "% of total", "Each region's share of total completed revenue (0-1). Rows: region.", "region", "Rev = CALCULATE ( SUM ( sales[revenue] ), sales[status] = \"Completed\" )\nShare = DIVIDE ( [Rev], CALCULATE ( [Rev], REMOVEFILTERS ( sales[region] ) ) )", "REMOVEFILTERS ( sales[region] ) removes the row's region filter for the denominator."],
    ["d9", "Grand total on every row", "Completed revenue ignoring ALL filters, so each row shows the same total. Rows: category.", "category", "All Rev = CALCULATE ( SUM ( sales[revenue] ), ALL ( sales ), sales[status] = \"Completed\" )", "ALL ( sales ) clears every filter, then add the status filter back."],
    ["d10", "Gross list sales (SUMX)", "List value before discounts = quantity x unit_price, row by row, for completed orders. Rows: category.", "category", "List Sales = CALCULATE ( SUMX ( sales, sales[quantity] * sales[unit_price] ), sales[status] = \"Completed\" )", "SUMX ( sales, row expression )"],
    ["d11", "Discount given away", "Money lost to discounts = quantity x unit_price x discount, completed orders. Rows: year.", "year", "Discount Cost = CALCULATE ( SUMX ( sales, sales[quantity] * sales[unit_price] * sales[discount] ), sales[status] = \"Completed\" )", "Multiply three columns inside SUMX."],
    ["d12", "Revenue last year", "Completed revenue for the same period last year. Rows: year.", "year", "Rev = CALCULATE ( SUM ( sales[revenue] ), sales[status] = \"Completed\" )\nRev LY = CALCULATE ( [Rev], SAMEPERIODLASTYEAR ( 'Date'[Date] ) )", "SAMEPERIODLASTYEAR ( 'Date'[Date] ) shifts the date filter back one year."],
    ["d13", "Year-over-year growth", "YoY % of completed revenue (0-1, blank when there is no last year). Rows: year.", "year", "Rev = CALCULATE ( SUM ( sales[revenue] ), sales[status] = \"Completed\" )\nRev LY = CALCULATE ( [Rev], SAMEPERIODLASTYEAR ( 'Date'[Date] ) )\nYoY = DIVIDE ( [Rev] - [Rev LY], [Rev LY] )", "Build Rev and Rev LY first, then YoY = DIVIDE ( [Rev] - [Rev LY], [Rev LY] )."],
    ["d14", "Big order lines (FILTER)", "Count completed order lines with revenue above 3000, using FILTER. Rows: region.", "region", "Big Lines = CALCULATE ( COUNTROWS ( sales ), FILTER ( sales, sales[revenue] > 3000 ), sales[status] = \"Completed\" )", "FILTER ( sales, sales[revenue] > 3000 ) inside CALCULATE."]
  ];

  var TRACKS = [
    { id: "sql", icon: "🗄️", t: "SQL: zero to interview", areas: ["sql"], extra: "Then: Timed SQL challenge and the SQL Studio snippets." },
    { id: "py", icon: "🐍", t: "Python & pandas", areas: ["py"], extra: "Then: work through every Notebook template." },
    { id: "xl", icon: "📊", t: "Excel & Sheets", areas: ["xl"], extra: "Then: the Excel speed round and Formula Studio." },
    { id: "st", icon: "📈", t: "Statistics & experiments", areas: ["st"], extra: "Then: the A/B test notebook and case study." },
    { id: "bi", icon: "⚡", t: "BI: visualisation, Power BI, Tableau", areas: ["viz", "pbi", "tab"], dax: true, extra: "Then: BI puzzles in Level up." },
    { id: "biz", icon: "💼", t: "Foundations, business & career", areas: ["found", "story", "de", "ai", "car"], extra: "Then: case studies and guided projects." }
  ];

  /* ================================================================ STATE + HELPERS */
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var R = load(KEY4);
  R.sql = R.sql || { tabs: [{ n: "Query 1", q: "SELECT region, ROUND(SUM(revenue)) AS revenue\nFROM sales\nWHERE status = 'Completed'\nGROUP BY region\nORDER BY revenue DESC;" }], cur: 0, hist: [] };
  R.nb = R.nb || { cells: NOTEBOOKS.at(0).cells.map(function (c) { return { t: c.at(0), src: c.at(1) }; }) };
  R.xl = R.xl || { hist: [] };
  R.dax = R.dax || { text: "Total Revenue = SUM ( sales[revenue] )\nCompleted Revenue = CALCULATE ( [Total Revenue], sales[status] = \"Completed\" )", dim: "region", slicer: "none" };
  R.labs = R.labs || {};
  function save() { localStorage.setItem(KEY4, JSON.stringify(R)); }
  function app() { var s = load(APPKEY); ["learned", "ex", "quiz", "tries"].forEach(function (k) { s[k] = s[k] || {}; }); return s; }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function header(title, back) { return '<div class="top">' + (back ? '<a class="back" href="' + back + '">‹</a>' : "") + "<h1>" + esc(title) + "</h1></div>"; }
  function bar(p) { return '<div class="bar"><span style="width:' + Math.round(Math.max(0, Math.min(1, p)) * 100) + '%"></span></div>'; }
  function toast(msg) { var t = document.getElementById("toast"); if (!t) return; t.textContent = msg; t.className = "show"; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ""; }, 2400); }
  function confetti() {
    var box = document.createElement("div"), cols = ["#0E9F8E", "#F28C28", "#3B82F6", "#E11D48", "#FACC15", "#A855F7"];
    box.className = "confetti";
    for (var i = 0; i < 46; i++) { var p = document.createElement("i"); p.style.left = Math.random() * 100 + "%"; p.style.background = cols.at(i % cols.length); p.style.animationDelay = Math.random() * 0.4 + "s"; p.style.setProperty("--r", Math.round(Math.random() * 720) + "deg"); box.appendChild(p); }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2400);
  }
  function nfmt(v) {
    if (typeof v !== "number") return v;
    if (Math.abs(v) < 10 && v % 1 !== 0) return String(Math.round(v * 10000) / 10000);
    var r = Math.round(v * 100) / 100;
    return Math.abs(r) >= 10000 ? r.toLocaleString("en-US", { maximumFractionDigits: 2 }) : String(r);
  }
  function compact(v) { var a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(2) + "M" : a >= 1e4 ? (v / 1e3).toFixed(1) + "K" : String(Math.round(v * 100) / 100); }

  /* ---------- syntax highlighting (no regular expressions with brackets) ---------- */
  var KWS = {
    sql: "SELECT FROM WHERE AND OR NOT IN IS NULL AS ON JOIN LEFT RIGHT INNER OUTER CROSS GROUP BY ORDER HAVING LIMIT OFFSET DISTINCT CASE WHEN THEN ELSE END WITH UNION ALL EXISTS BETWEEN LIKE DESC ASC OVER PARTITION ROWS PRECEDING CURRENT ROW CREATE TABLE VIEW INSERT INTO VALUES UPDATE SET DELETE DROP EXPLAIN QUERY PLAN",
    python: "def return if elif else for while in not and or import from as try except finally pass True False None lambda with class is",
    dax: "VAR RETURN TRUE FALSE IN"
  };
  var KWSET = {}; Object.keys(KWS).forEach(function (k) { var o = {}; KWS[k].split(" ").forEach(function (w) { o[w] = 1; }); KWSET[k] = o; });
  function isL(c) { return (c >= "A" && c <= "Z") || (c >= "a" && c <= "z") || c === "_"; }
  function isD(c) { return c >= "0" && c <= "9"; }
  function hl(code, lang) {
    code = String(code || ""); var out = "", i = 0, n = code.length, kw = KWSET[lang] || {};
    function span(c, t) { out += '<span class="' + c + '">' + esc(t) + "</span>"; }
    while (i < n) {
      var ch = code.charAt(i), j = i + 1;
      if (ch === "'" || ch === '"') { while (j < n && code.charAt(j) !== ch) j++; j = Math.min(n, j + 1); span(lang === "dax" && ch === "'" ? "hf" : "hs", code.slice(i, j)); i = j; continue; }
      if ((lang === "sql" && ch === "-" && code.charAt(i + 1) === "-") || (lang === "python" && ch === "#") || (lang === "dax" && ch === "/" && code.charAt(i + 1) === "/")) { while (j < n && code.charAt(j) !== "\n") j++; span("hc", code.slice(i, j)); i = j; continue; }
      if (lang === "dax" && ch === "[") { while (j < n && code.charAt(j) !== "]") j++; j = Math.min(n, j + 1); span("hn", code.slice(i, j)); i = j; continue; }
      if (isD(ch)) { while (j < n && (isD(code.charAt(j)) || code.charAt(j) === ".")) j++; span("hn", code.slice(i, j)); i = j; continue; }
      if (isL(ch)) {
        while (j < n && (isL(code.charAt(j)) || isD(code.charAt(j)) || code.charAt(j) === ".")) j++;
        var w = code.slice(i, j), key = lang === "python" ? w : w.toUpperCase(), k2 = j;
        while (k2 < n && code.charAt(k2) === " ") k2++;
        if (kw.hasOwnProperty(key)) span("hk", w); else if (code.charAt(k2) === "(") span("hf", w); else out += esc(w);
        i = j; continue;
      }
      out += esc(ch); i++;
    }
    return out;
  }

  /* ---------- editor helpers + keyboard bar for every editor ---------- */
  var lastEd = null;
  document.addEventListener("focusin", function (ev) { if (ev.target && ev.target.classList && ev.target.classList.contains("r4ed")) lastEd = ev.target; });
  document.addEventListener("mousedown", function (ev) { if (ev.target.closest && ev.target.closest(".kbd4 button, .r4cell, .r4fn, .r4ins")) ev.preventDefault(); });
  function insertAt(ta, t) {
    if (!ta) return;
    var cur = t.indexOf("§"); t = t.replace("§", "");
    var v = ta.value, f = document.activeElement === ta, s0 = f ? ta.selectionStart : v.length, s1 = f ? ta.selectionEnd : v.length;
    if (s0 === 0 && s1 === 0 && v.charAt(0) === "=" && t.charAt(0) !== "=") { s0 = 1; s1 = 1; }
    ta.value = v.slice(0, s0) + t + v.slice(s1);
    var pos = s0 + (cur >= 0 ? cur : t.length); ta.focus(); ta.setSelectionRange(pos, pos);
    ta.dispatchEvent(new Event("input"));
  }
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest ? ev.target.closest(".kbd4 button") : null;
    if (b) insertAt(lastEd && document.body.contains(lastEd) ? lastEd : document.querySelector(".r4ed"), b.getAttribute("data-ins"));
  });
  var KB = {
    sql: ["SELECT ", "FROM ", "WHERE ", "GROUP BY ", "ORDER BY ", "JOIN ", " ON ", " AS ", "COUNT(*)", "SUM(§)", "AVG(§)", "ROUND(§, 2)", " DESC", "LIMIT ", "'§'", "(§)", ",", ";", " = ", "\n"],
    py: ["print(§)", "sales", "done", "orders", "['§']", "(§)", ".groupby('§')", ".agg(§)", ".sum()", ".mean()", ".round(2)", ".sort_values(§)", ".head()", " == ", " & ", "'§'", ":", ",", "    ", "\n"],
    dax: [" = ", "SUM ( § )", "CALCULATE ( § )", "DIVIDE ( § )", "COUNTROWS ( sales )", "DISTINCTCOUNT ( § )", "SUMX ( sales, § )", "sales[§]", "[§]", "\"§\"", ", ", "( § )", "REMOVEFILTERS ( § )", "ALL ( sales )", "FILTER ( sales, § )", "SAMEPERIODLASTYEAR ( 'Date'[Date] )", "\n"]
  };
  function kb(kind) { return '<div class="kbd4">' + KB[kind].map(function (t) { var l = t === "\n" ? "↵" : t === "    " ? "⇥" : t.replace("§", "").trim() || t; return '<button type="button" data-ins="' + esc(t) + '">' + esc(l) + "</button>"; }).join("") + "</div>"; }
  function onCtrlEnter(el, fn) { el.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey || e.shiftKey) && e.key === "Enter") { e.preventDefault(); fn(); } }); }

  /* ---------- SQL engine: own copy of the BrightMart database (sales materialised for speed) ---------- */
  var dbP = null;
  function loadScript(src) { return new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { bad(new Error("Could not download " + src.split("/").pop() + " - check your internet connection.")); }; document.head.appendChild(s); }); }
  function getDB() {
    if (!dbP) dbP = (window.initSqlJs ? Promise.resolve() : loadScript(SQLJS + "sql-wasm.js")).then(function () {
      return initSqlJs({ locateFile: function (f) { return SQLJS + f; } });
    }).then(function (SQL) {
      var db = new SQL.Database(); Engine.fillDB(db, Engine.makeData());
      db.run("CREATE TABLE sales_m AS SELECT * FROM sales; DROP VIEW sales; ALTER TABLE sales_m RENAME TO sales;");
      db.run("CREATE INDEX ix_s_status ON sales(status); CREATE INDEX ix_s_date ON sales(order_date); CREATE INDEX ix_s_region ON sales(region); CREATE INDEX ix_s_cat ON sales(category);");
      return db;
    });
    dbP.catch(function () { dbP = null; });
    return dbP;
  }
  function runSQL(db, q) { var res = db.exec(q); return res.length ? res.at(-1) : { columns: [], values: [] }; }

  /* ---------- results table with sorting, CSV and chart ---------- */
  var RES = {}, resN = 0;
  function resultHTML(res, ms, opts) {
    opts = opts || {};
    if (!res.columns.length) return '<div class="muted">Statement ran. No rows returned.' + (ms != null ? " (" + ms + " ms)" : "") + "</div>";
    resN++; RES[resN] = { cols: res.columns, rows: res.values.slice(), sort: -1, dir: 1 };
    return '<div class="r4res" data-r="' + resN + '">' + resTable(resN) + '<div class="row spread"><span class="muted">' + res.values.length + " row(s)" + (ms != null ? " · " + ms + " ms" : "") + '</span><span><button type="button" class="btn small ghost r4csv">⬇ CSV</button> <button type="button" class="btn small ghost r4chart">📈 Chart</button></span></div><div class="r4chartbox"></div></div>';
  }
  function resTable(id) {
    var d = RES[id], h = '<div class="tblwrap"><table><tr>' + d.cols.map(function (c, i) { return '<th class="r4th" data-c="' + i + '">' + esc(c) + (d.sort === i ? (d.dir > 0 ? " ▲" : " ▼") : "") + "</th>"; }).join("") + "</tr>";
    d.rows.slice(0, 200).forEach(function (r) { h += "<tr>" + r.map(function (v) { return v === null ? '<td><span class="muted">NULL</span></td>' : typeof v === "number" ? '<td class="nc">' + esc(nfmt(v)) + "</td>" : "<td>" + esc(v) + "</td>"; }).join("") + "</tr>"; });
    return h + "</table></div>" + (d.rows.length > 200 ? '<div class="muted">Showing the first 200 rows.</div>' : "");
  }
  function chartSVG(cols, rows) {
    var num = -1, lab = -1;
    cols.forEach(function (c, i) { var allNum = rows.every(function (r) { return typeof r.at(i) === "number" || r.at(i) === null; }); if (allNum && num < 0 && i > 0) num = i; if (!allNum && lab < 0) lab = i; });
    if (lab < 0) lab = 0;
    if (num < 0 || num === lab || rows.length < 2) return '<div class="muted">A chart needs a label column, a number column and at least 2 rows.</div>';
    var data = rows.slice(0, 36).map(function (r) { return { l: String(r.at(lab)), v: +r.at(num) || 0 }; });
    var time = data.length > 2 && data.every(function (d) { return d.l.length >= 4 && d.l.length <= 10 && isD(d.l.charAt(0)) && isD(d.l.charAt(3)); });
    var vals = data.map(function (d) { return d.v; }), max = Math.max.apply(null, vals), min = Math.min(0, Math.min.apply(null, vals)), W = 340, s;
    if (time) {
      var H = 180, L = 46, ph = H - 40, pw = W - L - 12;
      var xs = data.map(function (d, i) { return L + i * pw / (data.length - 1); }), ys = data.map(function (d) { return 12 + ph - (d.v - min) / ((max - min) || 1) * ph; });
      var pts = xs.map(function (x, i) { return x.toFixed(1) + "," + ys.at(i).toFixed(1); }).join(" ");
      s = '<svg viewBox="0 0 ' + W + " " + H + '" class="chart"><line x1="' + L + '" x2="' + (W - 8) + '" y1="' + (12 + ph) + '" y2="' + (12 + ph) + '" class="grid"/><text x="' + (L - 4) + '" y="16" class="ax" text-anchor="end">' + esc(compact(max)) + '</text><text x="' + (L - 4) + '" y="' + (14 + ph) + '" class="ax" text-anchor="end">' + esc(compact(min)) + '</text><polyline points="' + pts + '" class="ln"/>';
      var step = Math.ceil(data.length / 6);
      data.forEach(function (d, i) { if (i % step === 0 || i === data.length - 1) s += '<text x="' + xs.at(i).toFixed(1) + '" y="' + (H - 8) + '" class="ax" text-anchor="middle">' + esc(d.l) + "</text>"; });
      s += "</svg>";
    } else {
      var bh = 22, LW = 112, bw = W - LW - 52, mx = Math.max.apply(null, vals.map(Math.abs)) || 1;
      s = '<svg viewBox="0 0 ' + W + " " + (data.length * bh + 8) + '" class="chart">';
      data.forEach(function (d, i) { var y = 4 + i * bh, w = Math.max(1, Math.abs(d.v) / mx * bw); s += '<text x="' + (LW - 6) + '" y="' + (y + 15) + '" class="lb" text-anchor="end">' + esc(d.l.length > 16 ? d.l.slice(0, 15) + "…" : d.l) + '</text><rect x="' + LW + '" y="' + (y + 4) + '" width="' + w.toFixed(1) + '" height="' + (bh - 8) + '" rx="3" class="' + (d.v === max ? "bar1" : "bar2") + '"/><text x="' + (LW + w + 4).toFixed(1) + '" y="' + (y + 15) + '" class="lb">' + esc(compact(d.v)) + "</text>"; });
      s += "</svg>";
    }
    return '<div class="chartbox"><div class="ctitle">' + esc(cols.at(num) + " by " + cols.at(lab)) + "</div>" + s + "</div>";
  }
  document.addEventListener("click", function (ev) {
    if (!ev.target.closest) return;
    var box = ev.target.closest(".r4res"); if (!box) return;
    var id = box.getAttribute("data-r"), d = RES[id]; if (!d) return;
    var th = ev.target.closest(".r4th");
    if (th) {
      var c = +th.getAttribute("data-c"); d.dir = d.sort === c ? -d.dir : 1; d.sort = c;
      d.rows.sort(function (a, b) { var x = a.at(c), y = b.at(c); if (x === y) return 0; if (x === null) return 1; if (y === null) return -1; return (x > y ? 1 : -1) * d.dir; });
      box.querySelector(".tblwrap").outerHTML = resTable(id); return;
    }
    if (ev.target.closest(".r4csv")) {
      var csv = [d.cols].concat(d.rows).map(function (r) { return r.map(function (v) { v = v === null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.split('"').join('""') + '"' : v; }).join(","); }).join("\n");
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "brightmart_query.csv"; document.body.appendChild(a); a.click(); a.remove();
      toast("CSV downloaded"); return;
    }
    if (ev.target.closest(".r4chart")) { var cb = box.querySelector(".r4chartbox"); cb.innerHTML = cb.innerHTML ? "" : chartSVG(d.cols, d.rows); }
  });

  /* ---------- SQL formatter ---------- */
  var BREAK = { FROM: 1, WHERE: 1, GROUP: 1, ORDER: 1, HAVING: 1, LIMIT: 1, LEFT: 1, INNER: 1, CROSS: 1, UNION: 1 };
  function fmtSQL(q) {
    var hasComment = q.indexOf("--") >= 0, out = "", i = 0, n = q.length, prevW = "";
    while (i < n) {
      var ch = q.charAt(i), j = i + 1;
      if (ch === "'" || ch === '"') { while (j < n && q.charAt(j) !== ch) j++; j = Math.min(n, j + 1); out += q.slice(i, j); i = j; prevW = ""; continue; }
      if (ch === "-" && q.charAt(i + 1) === "-") { while (j < n && q.charAt(j) !== "\n") j++; out += q.slice(i, j); i = j; continue; }
      if (!hasComment && (ch === " " || ch === "\n" || ch === "\t" || ch === "\r")) { while (j < n && " \n\t\r".indexOf(q.charAt(j)) >= 0) j++; if (out && out.slice(-1) !== "\n") out += " "; i = j; continue; }
      if (isL(ch)) {
        while (j < n && (isL(q.charAt(j)) || isD(q.charAt(j)) || q.charAt(j) === ".")) j++;
        var w = q.slice(i, j), up = w.toUpperCase();
        if (KWSET.sql.hasOwnProperty(up)) w = up;
        if (!hasComment && (BREAK[up] || (up === "JOIN" && !BREAK[prevW]))) out = out.replace(/ +$/, "") + (out ? "\n" : "");
        out += w; prevW = up; i = j; continue;
      }
      out += ch; i++;
    }
    return out.trim();
  }

  /* ================================================================ PYTHON NOTEBOOK KERNEL */
  var PY_NB = [
    "import io, contextlib, json, sqlite3, ast, base64, os, sys, math",
    "os.environ['MPLBACKEND'] = 'Agg'",
    "import numpy as np, pandas as pd",
    "pd.set_option('display.width', 70); pd.set_option('display.max_columns', 10); pd.set_option('display.max_rows', 40)",
    "_r4con = sqlite3.connect('/home/pyodide/r4.db')",
    "_NB = {}",
    "def _nb_reset():",
    "    _NB.clear()",
    "    _NB.update({'pd': pd, 'np': np, 'math': math, 'con': _r4con})",
    "    s = pd.read_sql('select * from sales', _r4con, parse_dates=['order_date'])",
    "    _NB['sales'] = s",
    "    _NB['done'] = s.loc[s.status == 'Completed'].copy()",
    "    _NB['orders'] = pd.read_sql('select * from orders', _r4con, parse_dates=['order_date'])",
    "    _NB['customers'] = pd.read_sql('select * from customers', _r4con)",
    "    _NB['products'] = pd.read_sql('select * from products', _r4con)",
    "    _NB['ab_test'] = pd.read_sql('select * from ab_test', _r4con)",
    "    return 'ok'",
    "_nb_reset()",
    "def _nb_show(v):",
    "    if isinstance(v, pd.DataFrame):",
    "        return v.head(40).to_string() + ('\\n... (%d rows x %d columns)' % v.shape if len(v) > 40 else '')",
    "    if isinstance(v, pd.Series):",
    "        return v.head(40).to_string() + ('\\n... (%d values)' % len(v) if len(v) > 40 else '')",
    "    return repr(v)",
    "def _nb_run(code):",
    "    buf = io.StringIO(); err = None; disp = None; img = None",
    "    try:",
    "        tree = ast.parse(code, '<cell>', 'exec')",
    "        last = None",
    "        if tree.body and isinstance(tree.body[-1], ast.Expr):",
    "            last = ast.fix_missing_locations(ast.Expression(tree.body.pop().value))",
    "        with contextlib.redirect_stdout(buf):",
    "            exec(compile(tree, '<cell>', 'exec'), _NB)",
    "            if last is not None:",
    "                val = eval(compile(last, '<cell>', 'eval'), _NB)",
    "                if val is not None and not type(val).__name__.startswith('Axes'): disp = _nb_show(val)",
    "    except Exception as e:",
    "        err = type(e).__name__ + ': ' + str(e)",
    "    plt = sys.modules.get('matplotlib.pyplot')",
    "    if plt is not None and plt.get_fignums():",
    "        try:",
    "            b = io.BytesIO(); plt.gcf().savefig(b, format='png', dpi=80, bbox_inches='tight'); img = base64.b64encode(b.getvalue()).decode()",
    "        except Exception as e:",
    "            err = (err or '') + ' (chart error: ' + str(e) + ')'",
    "        plt.close('all')",
    "    return json.dumps({'out': buf.getvalue()[-8000:], 'disp': disp, 'err': err, 'img': img})",
    "def _nb_vars():",
    "    out = []",
    "    for k, v in _NB.items():",
    "        if k.startswith('_') or k in ('pd', 'np', 'math', 'con') or type(v).__name__ in ('module', 'function', 'builtin_function_or_method', 'type'): continue",
    "        if isinstance(v, pd.DataFrame): info = '%d rows x %d cols' % v.shape",
    "        elif isinstance(v, pd.Series): info = '%d values' % len(v)",
    "        elif isinstance(v, (list, tuple, dict, set)): info = '%d items' % len(v)",
    "        else: info = repr(v)[:40]",
    "        out.append([k, type(v).__name__, info])",
    "    return json.dumps(out)"
  ].join("\n");
  var pyP = null, mplLoaded = false;
  function getPy(status) {
    if (!pyP) pyP = getDB().then(function (db) {
      return (window.loadPyodide ? Promise.resolve() : loadScript(PYODIDE + "pyodide.js")).then(function () {
        status && status("Starting Python (first time downloads about 25 MB)…");
        return loadPyodide({ indexURL: PYODIDE });
      }).then(function (py) {
        status && status("Loading pandas…");
        return py.loadPackage(["pandas", "sqlite3"]).then(function () { py.FS.writeFile("/home/pyodide/r4.db", db.export()); py.runPython(PY_NB); return py; });
      });
    });
    pyP.catch(function () { pyP = null; });
    return pyP;
  }
  function pyFn(py, name, arg) { var f = py.globals.get(name); return arg === undefined ? f() : f(arg); }
  function ensureMpl(py, code, status) {
    if (mplLoaded || code.indexOf("plt") < 0 && code.indexOf("matplotlib") < 0 && code.indexOf(".plot(") < 0) return Promise.resolve();
    status && status("Loading charts (matplotlib) - first time only…");
    return py.loadPackage(["matplotlib"]).then(function () { mplLoaded = true; });
  }

  /* ================================================================ DAX ENGINE (subset, translated to SQL) */
  var SALES_COLS = "order_id order_date customer_id segment region city channel status product_id product_name category quantity unit_price discount revenue cost profit".split(" ");
  var DAX_FUNCS = "SUM, AVERAGE, MIN, MAX, COUNT, DISTINCTCOUNT, COUNTROWS, SUMX, AVERAGEX, MINX, MAXX, DIVIDE, CALCULATE, ALL, REMOVEFILTERS, FILTER, KEEPFILTERS, SAMEPERIODLASTYEAR, IF, ROUND, ABS, COALESCE, BLANK";
  function DaxError(m) { var e = new Error(m); e.dax = true; return e; }
  function daxTokens(s) {
    var t = [], i = 0, n = s.length;
    while (i < n) {
      var ch = s.charAt(i);
      if (" \t\r\n".indexOf(ch) >= 0) { i++; continue; }
      if ((ch === "/" && s.charAt(i + 1) === "/") || (ch === "-" && s.charAt(i + 1) === "-")) { while (i < n && s.charAt(i) !== "\n") i++; continue; }
      if (ch === '"') {
        var j = i + 1, v = "";
        while (j < n) { var c = s.charAt(j); if (c === '"') { if (s.charAt(j + 1) === '"') { v += '"'; j += 2; continue; } break; } v += c; j++; }
        if (j >= n) throw DaxError("A text value is missing its closing \" quote.");
        t.push({ k: "str", v: v, s: i, e: j + 1 }); i = j + 1; continue;
      }
      if (ch === "'") { var q = s.indexOf("'", i + 1); if (q < 0) throw DaxError("A table name is missing its closing ' quote."); t.push({ k: "id", v: s.slice(i + 1, q), s: i, e: q + 1 }); i = q + 1; continue; }
      if (ch === "[") {
        var b = s.indexOf("]", i + 1); if (b < 0) throw DaxError("A [ bracket is not closed.");
        var name = s.slice(i + 1, b).trim(), prev = t.length ? t.at(-1) : null;
        if (prev && prev.k === "id" && prev.e === i) { t.pop(); t.push({ k: "col", tbl: prev.v, v: name, s: prev.s, e: b + 1 }); }
        else t.push({ k: "mref", v: name, s: i, e: b + 1 });
        i = b + 1; continue;
      }
      if (isD(ch) || (ch === "." && isD(s.charAt(i + 1)))) { var j2 = i; while (j2 < n && (isD(s.charAt(j2)) || s.charAt(j2) === ".")) j2++; t.push({ k: "num", v: parseFloat(s.slice(i, j2)), s: i, e: j2 }); i = j2; continue; }
      if (isL(ch)) { var j3 = i; while (j3 < n && (isL(s.charAt(j3)) || isD(s.charAt(j3)) || s.charAt(j3) === ".")) j3++; t.push({ k: "id", v: s.slice(i, j3), s: i, e: j3 }); i = j3; continue; }
      var two = s.substr(i, 2);
      if (two === "<=" || two === ">=" || two === "<>" || two === "&&" || two === "||" || two === "==") { t.push({ k: "op", v: two === "==" ? "=" : two, s: i, e: i + 2 }); i += 2; continue; }
      if ("()+-*/=<>,&".indexOf(ch) >= 0) { t.push({ k: "op", v: ch, s: i, e: i + 1 }); i++; continue; }
      throw DaxError("Unexpected character '" + ch + "'.");
    }
    return t;
  }
  var CMPOPS = { "=": 1, "<>": 1, "<": 1, ">": 1, "<=": 1, ">=": 1 };
  function daxParse(src) {
    var t = daxTokens(src), p = 0;
    function peek() { return t.at(p); }
    function isOp(v) { var x = t.at(p); return !!x && x.k === "op" && x.v === v; }
    function near(x) { return x ? " near '" + src.slice(x.s, x.e) + "'" : " at the end"; }
    function eat(v) { var x = t.at(p); if (!x || (v && !(x.k === "op" && x.v === v))) throw DaxError("Expected " + (v ? "'" + v + "'" : "more") + near(x) + "."); p++; return x; }
    function orE() { var a = andE(); while (isOp("||")) { eat(); a = { k: "bin", o: "OR", a: a, b: andE() }; } return a; }
    function andE() { var a = cmp(); while (isOp("&&")) { eat(); a = { k: "bin", o: "AND", a: a, b: cmp() }; } return a; }
    function cmp() { var a = add(), x = peek(); while (x && x.k === "op" && CMPOPS.hasOwnProperty(x.v)) { eat(); a = { k: "cmp", o: x.v, a: a, b: add() }; x = peek(); } return a; }
    function add() { var a = mul(); while (isOp("+") || isOp("-") || isOp("&")) { var o = eat().v; a = { k: "bin", o: o, a: a, b: mul() }; } return a; }
    function mul() { var a = un(); while (isOp("*") || isOp("/")) { var o = eat().v; a = { k: "bin", o: o, a: a, b: un() }; } return a; }
    function un() { if (isOp("-")) { eat(); return { k: "neg", a: un() }; } if (isOp("+")) { eat(); return un(); } return prim(); }
    function prim() {
      var x = peek(); if (!x) throw DaxError("The measure ends too early - check brackets.");
      if (x.k === "num" || x.k === "str" || x.k === "col" || x.k === "mref") { p++; return x; }
      if (x.k === "op" && x.v === "(") { eat("("); var e = orE(); eat(")"); return e; }
      if (x.k === "id") {
        p++;
        if (isOp("(")) { eat("("); var args = []; if (!isOp(")")) { args.push(orE()); while (isOp(",")) { eat(); args.push(orE()); } } eat(")"); return { k: "call", f: x.v.toUpperCase(), args: args }; }
        var u = x.v.toUpperCase(); if (u === "TRUE" || u === "FALSE") return { k: "bool", v: u === "TRUE" };
        return { k: "table", v: x.v };
      }
      throw DaxError("Unexpected '" + src.slice(x.s, x.e) + "'.");
    }
    var tree = orE();
    if (p < t.length) throw DaxError("Unexpected '" + src.slice(t.at(p).s, t.at(p).e) + "' - check commas and brackets.");
    return tree;
  }
  function daxMeasures(text) {
    var list = [], cur = null, names = {};
    String(text).split("\n").forEach(function (ln) {
      var idx = ln.indexOf("="), head = idx > 0 ? ln.slice(0, idx) : "", ht = head.trim();
      var ok = idx > 0 && ln.charAt(0) !== " " && ln.charAt(0) !== "\t" && ht && "<>!".indexOf(ln.charAt(idx - 1)) < 0 && ln.charAt(idx + 1) !== "=" && ht.indexOf("//") !== 0;
      if (ok) for (var i = 0; i < head.length; i++) if ("()\",'[]".indexOf(head.charAt(i)) >= 0) ok = false;
      if (ok) { if (names.hasOwnProperty(ht.toLowerCase())) throw DaxError("Two measures are called '" + ht + "'. Give each a different name."); names[ht.toLowerCase()] = 1; cur = { name: ht, src: ln.slice(idx + 1) }; list.push(cur); }
      else if (cur) cur.src += "\n" + ln;
      else if (ln.trim() && ln.trim().indexOf("//") !== 0) throw DaxError("Start each measure with a name, e.g.  Total Revenue = SUM ( sales[revenue] )");
    });
    if (!list.length) throw DaxError("Write at least one measure, e.g.  Total Revenue = SUM ( sales[revenue] )");
    return list;
  }
  var DATE_FULL = ["2024-01-01", "2025-12-31"];
  function sqlStr(v) { return "'" + String(v).split("'").join("''") + "'"; }
  function colName(nd) {
    var tb = String(nd.tbl || "").toLowerCase(), c = String(nd.v).toLowerCase();
    if (tb === "date" && c === "date") return "order_date";
    if (tb !== "sales") throw DaxError("Only the sales table is available here (found '" + nd.tbl + "'). Example: sales[revenue].");
    if (SALES_COLS.indexOf(c) < 0) throw DaxError("Column " + nd.v + " does not exist in sales. Columns: " + SALES_COLS.join(", ") + ".");
    return c;
  }
  function cloneCtx(c) { var o = { conds: {}, n: c.n || 0 }; Object.keys(c.conds).forEach(function (k) { var v = c.conds[k]; o.conds[k] = { sql: v.sql, range: v.range ? v.range.slice() : null }; }); return o; }
  function whereSQL(ctx) {
    var parts = Object.keys(ctx.conds).map(function (k) { var v = ctx.conds[k]; return v.range ? "order_date BETWEEN " + sqlStr(v.range.at(0)) + " AND " + sqlStr(v.range.at(1)) : "(" + v.sql + ")"; });
    return parts.length ? " WHERE " + parts.join(" AND ") : "";
  }
  function rowSQL(nd) {
    switch (nd.k) {
      case "num": return String(nd.v);
      case "str": return sqlStr(nd.v);
      case "bool": return nd.v ? "1" : "0";
      case "col": return colName(nd);
      case "neg": return "(-" + rowSQL(nd.a) + ")";
      case "bin": return nd.o === "&" ? "(" + rowSQL(nd.a) + " || " + rowSQL(nd.b) + ")" : nd.o === "/" ? "(1.0 * " + rowSQL(nd.a) + " / NULLIF(" + rowSQL(nd.b) + ", 0))" : "(" + rowSQL(nd.a) + " " + nd.o + " " + rowSQL(nd.b) + ")";
      case "cmp": return "(" + rowSQL(nd.a) + " " + nd.o + " " + rowSQL(nd.b) + ")";
      case "call":
        var a = nd.args.map(function (x) { return rowSQL(x); });
        if (nd.f === "IF") return "(CASE WHEN " + a.at(0) + " THEN " + (a.at(1) || "NULL") + " ELSE " + (a.at(2) || "NULL") + " END)";
        if (nd.f === "ROUND") return "ROUND(" + a.at(0) + ", " + (a.at(1) || "0") + ")";
        if (nd.f === "ABS") return "ABS(" + a.at(0) + ")";
        if (nd.f === "NOT") return "(NOT " + a.at(0) + ")";
        if (nd.f === "YEAR") return "CAST(strftime('%Y', " + a.at(0) + ") AS INTEGER)";
        if (nd.f === "MONTH") return "CAST(strftime('%m', " + a.at(0) + ") AS INTEGER)";
        if (nd.f === "BLANK") return "NULL";
        throw DaxError(nd.f + " cannot be used inside a row expression (SUMX / FILTER) in this lab.");
      case "mref": throw DaxError("Measure [" + nd.v + "] cannot be used inside a row expression (SUMX / FILTER) in this lab.");
      case "table": throw DaxError("'" + nd.v + "' looks like a table. Use a column such as sales[revenue].");
    }
    throw DaxError("Unsupported expression.");
  }
  function agg(fn, inner, ctx) { return "(SELECT " + fn + "(" + inner + ") FROM sales" + whereSQL(ctx) + ")"; }
  function colOf(nd, f) { if (!nd || nd.k !== "col") throw DaxError(f + " needs a column, e.g. " + f + " ( sales[revenue] )."); return colName(nd); }
  function tableArg(x, f) { if (!x || x.k !== "table" || x.v.toLowerCase() !== "sales") throw DaxError(f + " needs the table name first, e.g. " + f + " ( sales" + (f.slice(-1) === "X" || f === "FILTER" ? ", ..." : "") + " )."); }
  function colsIn(nd, acc) {
    if (!nd || typeof nd !== "object") return acc;
    if (nd.k === "col") acc.push(colName(nd));
    if (nd.a) colsIn(nd.a, acc); if (nd.b) colsIn(nd.b, acc);
    (nd.args || []).forEach(function (x) { colsIn(x, acc); });
    return acc;
  }
  function applyFilter(fa, ctx) {
    if (fa.k === "call") {
      var f = fa.f, x = fa.args.at(0);
      if (f === "ALL" || f === "REMOVEFILTERS") {
        if (!x || x.k === "table") { ctx.conds = {}; return; }
        fa.args.forEach(function (c) { delete ctx.conds[colOf(c, f)]; }); return;
      }
      if (f === "SAMEPERIODLASTYEAR") {
        var d = ctx.conds.order_date;
        if (d && !d.range) throw DaxError("SAMEPERIODLASTYEAR cannot shift a custom date filter - use Year or Month in Rows.");
        var r = d ? d.range : DATE_FULL.slice();
        ctx.conds.order_date = { range: r.map(function (s) { return (parseInt(s.slice(0, 4), 10) - 1) + s.slice(4); }) };
        return;
      }
      if (f === "FILTER") { tableArg(x, f); if (!fa.args.at(1)) throw DaxError("FILTER needs a condition: FILTER ( sales, sales[revenue] > 1000 )."); ctx.n = (ctx.n || 0) + 1; ctx.conds["_f" + ctx.n] = { sql: rowSQL(fa.args.at(1)) }; return; }
      if (f === "KEEPFILTERS") { if (!x) throw DaxError("KEEPFILTERS needs a condition."); ctx.n = (ctx.n || 0) + 1; ctx.conds["_k" + ctx.n] = { sql: rowSQL(x) }; return; }
    }
    if (fa.k === "cmp" || (fa.k === "bin" && (fa.o === "AND" || fa.o === "OR")) || (fa.k === "call" && fa.f === "NOT")) {
      var cols = colsIn(fa, []);
      if (!cols.length) throw DaxError("A CALCULATE filter must use a column, e.g. sales[status] = \"Completed\".");
      ctx.n = (ctx.n || 0) + 1;
      var key = cols.every(function (c) { return c === cols.at(0); }) ? cols.at(0) : "_b" + ctx.n;
      ctx.conds[key] = { sql: rowSQL(fa) }; return;
    }
    throw DaxError("This CALCULATE filter is not supported. Use e.g. sales[status] = \"Completed\", ALL ( sales[region] ), FILTER ( sales, ... ) or SAMEPERIODLASTYEAR ( 'Date'[Date] ).");
  }
  function mSQL(nd, ctx, env, depth) {
    if (depth > 25) throw DaxError("Measures refer to each other in a loop.");
    switch (nd.k) {
      case "num": case "str": case "bool": return rowSQL(nd);
      case "neg": return "(-" + mSQL(nd.a, ctx, env, depth) + ")";
      case "bin":
        var A = mSQL(nd.a, ctx, env, depth), B = mSQL(nd.b, ctx, env, depth);
        if (nd.o === "/") return "(1.0 * " + A + " / NULLIF(" + B + ", 0))";
        if (nd.o === "+" || nd.o === "-") return "(COALESCE(" + A + ", 0) " + nd.o + " COALESCE(" + B + ", 0))";
        if (nd.o === "&") return "(" + A + " || " + B + ")";
        return "(" + A + " " + nd.o + " " + B + ")";
      case "cmp": return "(" + mSQL(nd.a, ctx, env, depth) + " " + nd.o + " " + mSQL(nd.b, ctx, env, depth) + ")";
      case "mref":
        var m = env.byName[nd.v.toLowerCase()];
        if (!m) throw DaxError("Unknown measure [" + nd.v + "]. Define it on its own line first, e.g. " + nd.v + " = SUM ( sales[revenue] ).");
        return mSQL(m.tree, ctx, env, depth + 1);
      case "col": throw DaxError("A column needs an aggregation inside a measure, e.g. SUM ( sales[" + nd.v + "] ).");
      case "table": throw DaxError("'" + nd.v + "' is a table name. Did you mean COUNTROWS ( " + nd.v + " )?");
      case "call": return callSQL(nd, ctx, env, depth);
    }
    throw DaxError("Unsupported expression.");
  }
  function callSQL(nd, ctx, env, depth) {
    var f = nd.f, a = nd.args;
    function M(x) { return mSQL(x, ctx, env, depth); }
    switch (f) {
      case "SUM": case "AVERAGE": case "MIN": case "MAX": return agg(f === "AVERAGE" ? "AVG" : f, colOf(a.at(0), f), ctx);
      case "COUNT": return agg("COUNT", colOf(a.at(0), f), ctx);
      case "DISTINCTCOUNT": return agg("COUNT", "DISTINCT " + colOf(a.at(0), f), ctx);
      case "COUNTROWS": tableArg(a.at(0), f); return agg("COUNT", "*", ctx);
      case "SUMX": case "AVERAGEX": case "MINX": case "MAXX":
        tableArg(a.at(0), f); if (!a.at(1)) throw DaxError(f + " needs two arguments: " + f + " ( sales, expression ).");
        return agg({ SUMX: "SUM", AVERAGEX: "AVG", MINX: "MIN", MAXX: "MAX" }[f], rowSQL(a.at(1)), ctx);
      case "DIVIDE":
        if (a.length < 2) throw DaxError("DIVIDE needs two arguments: DIVIDE ( numerator, denominator ).");
        var num = M(a.at(0)), den = M(a.at(1));
        return "(CASE WHEN " + den + " IS NULL OR " + den + " = 0 THEN " + (a.at(2) ? M(a.at(2)) : "NULL") + " ELSE 1.0 * " + num + " / " + den + " END)";
      case "CALCULATE":
        if (!a.length) throw DaxError("CALCULATE needs an expression.");
        var c2 = cloneCtx(ctx); a.slice(1).forEach(function (fa) { applyFilter(fa, c2); });
        return mSQL(a.at(0), c2, env, depth + 1);
      case "IF": return "(CASE WHEN " + M(a.at(0)) + " THEN " + (a.at(1) ? M(a.at(1)) : "NULL") + " ELSE " + (a.at(2) ? M(a.at(2)) : "NULL") + " END)";
      case "ROUND": return "ROUND(" + M(a.at(0)) + ", " + (a.at(1) ? M(a.at(1)) : "0") + ")";
      case "ABS": return "ABS(" + M(a.at(0)) + ")";
      case "COALESCE": return "COALESCE(" + a.map(function (x) { return M(x); }).join(", ") + ")";
      case "BLANK": return "NULL";
      case "ALL": case "REMOVEFILTERS": case "FILTER": case "SAMEPERIODLASTYEAR": case "KEEPFILTERS":
        throw DaxError(f + " is a filter - use it inside CALCULATE, e.g. CALCULATE ( [Revenue], " + f + " ( ... ) ).");
    }
    throw DaxError("Function " + f + " is not supported in this lab. Supported: " + DAX_FUNCS + ".");
  }
  var DIMS = [["none", "No rows (card)"], ["region", "Region"], ["category", "Category"], ["channel", "Channel"], ["segment", "Segment"], ["status", "Status"], ["year", "Year"], ["month", "Month"]];
  var SLICERS = [["none", "No slicer"], ["completed", "status = Completed"], ["y2025", "Year = 2025"], ["online", "channel = Online"]];
  function baseCtx(slicer) {
    var c = { conds: {}, n: 0 };
    if (slicer === "completed") c.conds.status = { sql: "status = 'Completed'" };
    if (slicer === "y2025") c.conds.order_date = { range: ["2025-01-01", "2025-12-31"] };
    if (slicer === "online") c.conds.channel = { sql: "channel = 'Online'" };
    return c;
  }
  function dimValues(db, dim) {
    var e = dim === "year" ? "strftime('%Y', order_date)" : dim === "month" ? "strftime('%Y-%m', order_date)" : dim;
    return runSQL(db, "SELECT DISTINCT " + e + " FROM sales ORDER BY 1").values.map(function (r) { return r.at(0); });
  }
  function dimCond(dim, v, ctx) {
    if (dim === "year" || dim === "month") {
      var r = dim === "year" ? [v + "-01-01", v + "-12-31"] : [v + "-01", v + "-31"], cur = ctx.conds.order_date;
      if (cur && cur.range) r = [cur.range.at(0) > r.at(0) ? cur.range.at(0) : r.at(0), cur.range.at(1) < r.at(1) ? cur.range.at(1) : r.at(1)];
      ctx.conds.order_date = { range: r }; return;
    }
    var old = ctx.conds[dim], c = dim + " = " + sqlStr(v);
    ctx.conds[dim] = { sql: old ? "(" + old.sql + ") AND " + c : c };
  }
  function daxEvaluate(db, text, dim, slicer) {
    var ms = daxMeasures(text), env = { byName: {} };
    ms.forEach(function (m) { try { m.tree = daxParse(m.src); } catch (e) { throw DaxError("In measure '" + m.name + "': " + e.message); } env.byName[m.name.toLowerCase()] = m; });
    function evalRow(label, ctx) {
      var ex = ms.map(function (m) { try { return mSQL(m.tree, ctx, env, 0); } catch (e) { throw DaxError("In measure '" + m.name + "': " + e.message); } });
      var q = "SELECT " + ex.join(", "), r;
      try { r = runSQL(db, q); } catch (e) { throw DaxError("Could not calculate: " + e.message); }
      return { label: label, vals: r.values.at(0), sql: "SELECT " + ex.join(",\n       ") };
    }
    var rows = [];
    if (dim && dim !== "none") dimValues(db, dim).forEach(function (v) { var c = baseCtx(slicer); dimCond(dim, v, c); var r = evalRow(v, c); if (r.vals.some(function (x) { return x !== null; })) rows.push(r); });
    var tot = evalRow(dim && dim !== "none" ? "Total" : "Value", baseCtx(slicer)); tot.total = true; rows.push(tot);
    return { names: ms.map(function (m) { return m.name; }), rows: rows };
  }
  function daxTable(res, dim) {
    var lab = (DIMS.filter(function (d) { return d.at(0) === dim; }).at(0) || ["", ""]).at(1);
    var h = '<div class="tblwrap"><table><tr><th>' + esc(dim === "none" ? "" : lab) + "</th>" + res.names.map(function (n) { return "<th>" + esc(n) + "</th>"; }).join("") + "</tr>";
    res.rows.forEach(function (r) { h += "<tr" + (r.total ? ' class="r4tot"' : "") + "><td>" + esc(r.label) + "</td>" + r.vals.map(function (v) { return v === null ? '<td class="nc muted">(blank)</td>' : '<td class="nc">' + esc(nfmt(v)) + "</td>"; }).join("") + "</tr>"; });
    return h + "</table></div>";
  }

  /* ================================================================ VIEWS */
  var V = {};
  function tile(href, icon, title, sub) { return '<a class="card r4tile" href="' + href + '"><span class="big">' + icon + "</span><b>" + esc(title) + '</b><span class="muted">' + esc(sub) + "</span></a>"; }
  V.hub = function () {
    var done = DAXLABS.filter(function (l) { return R.labs[l.at(0)]; }).length;
    var h = header("Data Studio", "#/home") + '<div class="card muted">Real tools that run on the BrightMart data inside your phone. Practise like you would at work.</div><div class="grid2">';
    h += tile("#/r4/sql", "🗄️", "SQL Studio", "Schema, tabs, history, snippets, CSV");
    h += tile("#/r4/nb", "📓", "Python Notebook", "Jupyter-style cells and charts");
    h += tile("#/r4/xl", "📊", "Formula Studio", "Tap cells, 56 functions");
    h += tile("#/r4/dax", "⚡", "DAX Measure Lab", "Write measures, see the visual");
    h += tile("#/r4/labs", "🧪", "DAX labs", done + " / " + DAXLABS.length + " solved");
    h += tile("#/r4/tracks", "🎓", "Learning tracks", "Step-by-step intensive paths");
    return h + "</div>" + tracksSummary();
  };

  /* ---------- SQL Studio ---------- */
  V.sql = function () {
    var S = R.sql, cur = S.tabs.at(S.cur) || S.tabs.at(0);
    var h = header("SQL Studio", "#/r4");
    h += '<div class="r4tabs">' + S.tabs.map(function (t, i) { return '<button type="button" class="r4tab' + (i === S.cur ? " on" : "") + '" data-t="' + i + '">' + esc(t.n) + "</button>"; }).join("") + (S.tabs.length < 5 ? '<button type="button" class="r4tab add" id="tadd">＋</button>' : "") + "</div>";
    h += '<details class="card" id="schema"><summary>📚 Schema browser</summary><div id="schemabox" class="muted">Loading…</div></details>';
    h += kb("sql") + '<textarea id="code" class="code r4ed" rows="9" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(cur.q) + "</textarea>";
    h += '<div class="row"><button class="btn" id="srun">▶ Run</button><button class="btn ghost" id="ssel">Run selection</button><button class="btn ghost" id="sfmt">✨ Format</button><button class="btn ghost" id="sexp">🔍 Plan</button>' + (S.tabs.length > 1 ? '<button class="btn ghost" id="sclose">✕ Tab</button>' : "") + '</div><div class="muted">Ctrl+Enter runs. Several statements: the last result is shown.</div><div id="out"></div>';
    h += '<details class="card"><summary>🧩 Snippets (' + SNIPPETS.length + ")</summary>" + SNIPPETS.map(function (s, i) { return '<button type="button" class="btn small ghost r4snip" data-s="' + i + '">' + esc(s.at(0)) + "</button>"; }).join(" ") + "</details>";
    h += '<details class="card"><summary>🕘 History (' + S.hist.length + ")</summary>" + (S.hist.length ? S.hist.map(function (q, i) { return '<div class="r4hist" data-h="' + i + '"><pre class="pre hlc">' + hl(q.q.length > 300 ? q.q.slice(0, 300) + "…" : q.q, "sql") + '</pre><span class="muted">' + esc(q.at) + " · " + esc(q.r) + "</span></div>"; }).join("") : '<p class="muted">Queries you run appear here.</p>') + "</details>";
    return h;
  };
  V.sql.after = function () {
    var S = R.sql, ta = $("#code"), out = $("#out");
    ta.addEventListener("input", function () { S.tabs.at(S.cur).q = ta.value; save(); });
    function run(q) {
      q = (q || "").trim(); if (!q) return;
      out.innerHTML = '<div class="muted">Running…</div>';
      getDB().then(function (db) {
        var t0 = performance.now(), res;
        try { res = runSQL(db, q); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; addHist(q, "error"); return; }
        var ms = Math.round(performance.now() - t0);
        out.innerHTML = resultHTML(res, ms); addHist(q, res.values.length + " rows");
      }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
    }
    function addHist(q, r) { S.hist = S.hist.filter(function (x) { return x.q !== q; }); S.hist.unshift({ q: q, r: r, at: new Date().toTimeString().slice(0, 5) }); S.hist = S.hist.slice(0, 25); save(); }
    $("#srun").onclick = function () { run(ta.value); };
    $("#ssel").onclick = function () { var s = ta.value.slice(ta.selectionStart, ta.selectionEnd); if (!s.trim()) { toast("Select part of the query first"); return; } run(s); };
    $("#sfmt").onclick = function () { ta.value = fmtSQL(ta.value); S.tabs.at(S.cur).q = ta.value; save(); };
    $("#sexp").onclick = function () { run("EXPLAIN QUERY PLAN " + ta.value.trim().split(";").filter(function (x) { return x.trim(); }).at(-1)); };
    onCtrlEnter(ta, function () { run(ta.value); });
    var cl = $("#sclose"); if (cl) cl.onclick = function () { S.tabs.splice(S.cur, 1); S.cur = Math.max(0, S.cur - 1); save(); render(); };
    var ad = $("#tadd"); if (ad) ad.onclick = function () { S.tabs.push({ n: "Query " + (S.tabs.length + 1), q: "SELECT * FROM orders LIMIT 10;" }); S.cur = S.tabs.length - 1; save(); render(); };
    all(".r4tab[data-t]").forEach(function (b) { b.onclick = function () { S.cur = +b.getAttribute("data-t"); save(); render(); }; });
    all(".r4snip").forEach(function (b) { b.onclick = function () { ta.value = SNIPPETS.at(+b.getAttribute("data-s")).at(1); S.tabs.at(S.cur).q = ta.value; save(); window.scrollTo(0, 0); run(ta.value); }; });
    all(".r4hist").forEach(function (d) { d.onclick = function () { ta.value = S.hist.at(+d.getAttribute("data-h")).q; S.tabs.at(S.cur).q = ta.value; save(); window.scrollTo(0, 0); }; });
    $("#schema").addEventListener("toggle", function () {
      if (!this.open || this.dataset.done) return; this.dataset.done = 1;
      getDB().then(function (db) {
        var names = runSQL(db, "SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite%' ORDER BY name").values;
        $("#schemabox").innerHTML = names.map(function (n) {
          var cols = runSQL(db, "PRAGMA table_info(" + n.at(0) + ")").values, cnt = runSQL(db, "SELECT COUNT(*) FROM " + n.at(0)).values.at(0).at(0);
          return '<div class="r4tbl"><b class="r4ins" data-i="' + esc(n.at(0)) + '">' + esc(n.at(0)) + '</b> <span class="muted">' + cnt.toLocaleString("en-US") + ' rows</span> <button type="button" class="btn small ghost r4prev" data-p="' + esc(n.at(0)) + '">Preview</button><div class="r4cols">' + cols.map(function (c) { return '<span class="r4ins r4col" data-i="' + esc(c.at(1)) + '">' + esc(c.at(1)) + ' <i>' + esc((c.at(2) || "").toLowerCase()) + "</i></span>"; }).join("") + "</div></div>";
        }).join("") + '<p class="muted">Tap a table or column name to insert it.</p>';
        all(".r4ins").forEach(function (x) { x.onclick = function () { insertAt(ta, x.getAttribute("data-i") + " "); }; });
        all(".r4prev").forEach(function (x) { x.onclick = function () { run("SELECT * FROM " + x.getAttribute("data-p") + " LIMIT 20;"); }; });
      }).catch(function (e) { $("#schemabox").innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
    });
  };

  /* ---------- Python Notebook ---------- */
  var nbCount = 0;
  function mdHTML(src) {
    return src.split("\n").map(function (ln) {
      var x = esc(ln).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\*([^*]+)\*/g, "<i>$1</i>").replace(/`([^`]+)`/g, "<code>$1</code>");
      if (ln.indexOf("# ") === 0) return "<h2>" + x.slice(2) + "</h2>";
      if (ln.indexOf("## ") === 0) return "<h3>" + x.slice(3) + "</h3>";
      return x ? "<p>" + x + "</p>" : "";
    }).join("");
  }
  V.nb = function () {
    var h = header("Python Notebook", "#/r4");
    h += '<div class="row"><button class="btn" id="nball">▶▶ Run all</button><button class="btn ghost" id="nbvars">🔎 Variables</button><button class="btn ghost" id="nbreset">↺ Restart</button></div>';
    h += '<select id="nbtpl"><option value="">📂 Load a notebook template…</option>' + NOTEBOOKS.map(function (n, i) { return '<option value="' + i + '">' + esc(n.t) + "</option>"; }).join("") + '</select><div id="nbstatus" class="muted">Ready: pd, np, math, sales, done (completed), orders, customers, products, ab_test.</div><div id="vars"></div>' + kb("py");
    R.nb.cells.forEach(function (c, i) {
      h += '<div class="card nbcell' + (c.t === "md" ? " md" : "") + '" data-i="' + i + '">';
      if (c.t === "md") h += '<div class="nbmd" data-i="' + i + '">' + mdHTML(c.src) + '</div><textarea class="code r4ed nbsrc hide" data-i="' + i + '" rows="3">' + esc(c.src) + "</textarea>";
      else h += '<div class="nbhead"><span class="nbn" id="nbn' + i + '">[ ]</span></div><textarea class="code r4ed nbsrc" data-i="' + i + '" rows="' + Math.min(12, c.src.split("\n").length + 1) + '" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(c.src) + "</textarea>";
      h += '<div class="nbtools">' + (c.t === "code" ? '<button type="button" class="btn small nbrun" data-i="' + i + '">▶</button>' : '<button type="button" class="btn small ghost nbedit" data-i="' + i + '">✏️</button>') + '<button type="button" class="btn small ghost nbup" data-i="' + i + '">↑</button><button type="button" class="btn small ghost nbdown" data-i="' + i + '">↓</button><button type="button" class="btn small ghost nbdel" data-i="' + i + '">✕</button></div><div class="nbout" id="nbo' + i + '"></div></div>';
    });
    h += '<div class="row"><button class="btn ghost" id="addcode">＋ Code cell</button><button class="btn ghost" id="addmd">＋ Note</button></div>';
    return h;
  };
  V.nb.after = function () {
    var st = $("#nbstatus");
    function status(m) { st.textContent = m; }
    function runCell(i) {
      var c = R.nb.cells.at(i), o = $("#nbo" + i), num = $("#nbn" + i); if (!c || c.t !== "code") return Promise.resolve();
      if (num) num.textContent = "[*]"; o.innerHTML = '<div class="muted">Running…</div>';
      return getPy(status).then(function (py) { return ensureMpl(py, c.src, status).then(function () { return py; }); }).then(function (py) {
        status("Ready: pd, np, math, sales, done, orders, customers, products, ab_test.");
        var r = JSON.parse(pyFn(py, "_nb_run", c.src)); nbCount++; if (num) num.textContent = "[" + nbCount + "]";
        var h = "";
        if (r.out) h += '<pre class="pre out">' + esc(r.out) + "</pre>";
        if (r.disp) h += '<pre class="pre out nbdisp">' + esc(r.disp) + "</pre>";
        if (r.img) h += '<img class="nbimg" alt="chart" src="data:image/png;base64,' + r.img + '">';
        if (r.err) h += '<div class="err">' + esc(r.err) + "</div>";
        o.innerHTML = h || '<span class="muted">✓ done</span>';
      }).catch(function (e) { if (num) num.textContent = "[!]"; o.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
    }
    all(".nbsrc").forEach(function (ta) {
      var i = +ta.getAttribute("data-i");
      ta.addEventListener("input", function () { R.nb.cells.at(i).src = ta.value; save(); });
      onCtrlEnter(ta, function () { runCell(i); });
    });
    all(".nbrun").forEach(function (b) { b.onclick = function () { runCell(+b.getAttribute("data-i")); }; });
    all(".nbedit").forEach(function (b) { b.onclick = function () { var i = b.getAttribute("data-i"), ta = document.querySelector('.nbsrc[data-i="' + i + '"]'), md = document.querySelector('.nbmd[data-i="' + i + '"]'); if (ta.classList.contains("hide")) { ta.classList.remove("hide"); md.classList.add("hide"); ta.focus(); } else { md.innerHTML = mdHTML(ta.value); ta.classList.add("hide"); md.classList.remove("hide"); } }; });
    function move(i, d) { var c = R.nb.cells, j = i + d; if (j < 0 || j >= c.length) return; var x = c.at(i); c.splice(i, 1); c.splice(j, 0, x); save(); render(true); }
    all(".nbup").forEach(function (b) { b.onclick = function () { move(+b.getAttribute("data-i"), -1); }; });
    all(".nbdown").forEach(function (b) { b.onclick = function () { move(+b.getAttribute("data-i"), 1); }; });
    all(".nbdel").forEach(function (b) { b.onclick = function () { if (!confirm("Delete this cell?")) return; R.nb.cells.splice(+b.getAttribute("data-i"), 1); save(); render(true); }; });
    $("#addcode").onclick = function () { R.nb.cells.push({ t: "code", src: "" }); save(); render(true); var l = all(".nbsrc").at(-1); if (l) l.focus(); };
    $("#addmd").onclick = function () { R.nb.cells.push({ t: "md", src: "Write a note…" }); save(); render(true); };
    $("#nball").onclick = function () { var p = Promise.resolve(); R.nb.cells.forEach(function (c, i) { p = p.then(function () { return runCell(i); }); }); };
    $("#nbreset").onclick = function () { status("Restarting…"); getPy(status).then(function (py) { pyFn(py, "_nb_reset"); nbCount = 0; render(true); toast("Kernel restarted - variables cleared"); }).catch(function (e) { status(e.message); }); };
    $("#nbvars").onclick = function () { var box = $("#vars"); if (box.innerHTML) { box.innerHTML = ""; return; } getPy(status).then(function (py) { var v = JSON.parse(pyFn(py, "_nb_vars")); box.innerHTML = '<div class="tblwrap"><table><tr><th>Name</th><th>Type</th><th>Info</th></tr>' + v.map(function (r) { return "<tr><td>" + esc(r.at(0)) + "</td><td>" + esc(r.at(1)) + "</td><td>" + esc(r.at(2)) + "</td></tr>"; }).join("") + "</table></div>"; }).catch(function (e) { box.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); };
    $("#nbtpl").onchange = function () { var i = this.value; if (i === "") return; if (!confirm("Replace the current notebook with '" + NOTEBOOKS.at(+i).t + "'?")) { this.value = ""; return; } R.nb.cells = NOTEBOOKS.at(+i).cells.map(function (c) { return { t: c.at(0), src: c.at(1) }; }); save(); render(); };
  };

  /* ---------- Formula Studio ---------- */
  var rangeMode = false, anchor = null;
  V.xl = function () {
    var h = header("Formula Studio", "#/r4") + '<div class="card muted">Tap a cell to insert its reference. Turn on <b>Range</b>, then tap the first and last cell to insert a range like B2:B6.</div>';
    h += '<div class="tblwrap"><table class="sheet r4sheet"><tr><th></th>' + "ABCDEF".split("").map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr>";
    var rows = [Engine.SHEET_HEAD].concat(Engine.SHEET);
    rows.forEach(function (r, ri) { h += "<tr><th>" + (ri + 1) + "</th>" + r.map(function (v, ci) { var ref = "ABCDEF".charAt(ci) + (ri + 1); return '<td class="r4cell" data-ref="' + ref + '">' + (ri === 0 ? "<b>" + esc(v) + "</b>" : esc(v)) + "</td>"; }).join("") + "</tr>"; });
    h += '</table></div><div class="row"><button type="button" class="btn small ' + (rangeMode ? "" : "ghost") + '" id="rmode">⬚ Range ' + (rangeMode ? "ON" : "off") + '</button><span class="muted" id="rhint"></span></div>';
    h += '<div class="r4fbar"><span class="fx">fx</span><input id="code" class="code formula r4ed" value="=" autocapitalize="off" autocomplete="off" spellcheck="false" /></div><div class="row"><button class="btn" id="xrun">▶ Calculate</button><button class="btn ghost" id="xclr">Clear</button></div><div id="out"></div>';
    h += '<details class="card"><summary>ƒ Function library (' + FUNCS.length + ')</summary><input id="fsearch" class="search" placeholder="Search functions…"><div id="flist">' + fnList("") + "</div></details>";
    h += '<details class="card"><summary>🕘 History (' + R.xl.hist.length + ")</summary>" + (R.xl.hist.length ? R.xl.hist.map(function (x, i) { return '<div class="r4hist xh" data-h="' + i + '"><code>' + esc(x.f) + "</code> → <b>" + esc(x.r) + "</b></div>"; }).join("") : '<p class="muted">Formulas you calculate appear here.</p>') + "</details>";
    return h;
  };
  function fnList(q) {
    q = q.toLowerCase();
    return FUNCS.filter(function (f) { return !q || (f.at(0) + " " + f.at(2)).toLowerCase().indexOf(q) >= 0; }).map(function (f) { return '<div class="r4fn" data-f="' + esc(f.at(0)) + '"><b>' + esc(f.at(0)) + "</b> <code>" + esc(f.at(1)) + '</code><div class="muted">' + esc(f.at(2)) + "</div></div>"; }).join("") || '<p class="muted">No match.</p>';
  }
  V.xl.after = function () {
    var inp = $("#code"), out = $("#out");
    function calc() {
      var f = inp.value.trim(); if (!f || f === "=") return;
      var r = Engine.evalFormula(f), txt = r.error ? r.error : Engine.show(r.value);
      out.innerHTML = r.error ? '<div class="err">' + esc(r.error) + "</div>" : '<div class="result">= ' + esc(txt) + "</div>";
      R.xl.hist = R.xl.hist.filter(function (x) { return x.f !== f; }); R.xl.hist.unshift({ f: f, r: txt }); R.xl.hist = R.xl.hist.slice(0, 20); save();
    }
    $("#xrun").onclick = calc;
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); calc(); } });
    $("#xclr").onclick = function () { inp.value = "="; inp.focus(); out.innerHTML = ""; };
    $("#rmode").onclick = function () { rangeMode = !rangeMode; anchor = null; this.textContent = "⬚ Range " + (rangeMode ? "ON" : "off"); this.classList.toggle("ghost", !rangeMode); $("#rhint").textContent = rangeMode ? "Tap the first cell of the range" : ""; all(".r4cell.sel").forEach(function (x) { x.classList.remove("sel"); }); };
    all(".r4cell").forEach(function (td) {
      td.onclick = function () {
        var ref = td.getAttribute("data-ref");
        all(".r4cell.sel").forEach(function (x) { x.classList.remove("sel"); });
        if (!rangeMode) { insertAt(inp, ref); td.classList.add("sel"); return; }
        if (!anchor) { anchor = ref; td.classList.add("sel"); $("#rhint").textContent = "Now tap the last cell of the range"; return; }
        insertAt(inp, anchor + ":" + ref); anchor = null; td.classList.add("sel"); $("#rhint").textContent = "Range inserted - tap the first cell for another";
      };
    });
    $("#fsearch").addEventListener("input", function () { $("#flist").innerHTML = fnList(this.value); bindFns(); });
    function bindFns() { all(".r4fn").forEach(function (d) { d.onclick = function () { var v = inp.value; insertAt(inp, (v.trim() === "" ? "=" : "") + d.getAttribute("data-f") + "(§)"); window.scrollTo(0, 0); }; }); }
    bindFns();
    all(".xh").forEach(function (d) { d.onclick = function () { inp.value = R.xl.hist.at(+d.getAttribute("data-h")).f; calc(); window.scrollTo(0, 0); }; });
  };

  /* ---------- DAX Measure Lab ---------- */
  function sel(id, opts, val) { return '<select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o.at(0) + '"' + (o.at(0) === val ? " selected" : "") + ">" + esc(o.at(1)) + "</option>"; }).join("") + "</select>"; }
  V.dax = function () {
    var D = R.dax, h = header("DAX Measure Lab", "#/r4");
    h += '<div class="card muted">Write measures like in Power BI (one per line: <code>Name = expression</code>). Pick the rows of your table visual and an optional slicer, then Evaluate. Table: <code>sales</code> (one row per order line).</div>';
    h += kb("dax") + '<textarea id="dax" class="code r4ed" rows="7" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(D.text) + "</textarea>";
    h += '<div class="grid2"><label class="muted">Rows' + sel("ddim", DIMS, D.dim) + '</label><label class="muted">Slicer' + sel("dsl", SLICERS, D.slicer) + "</label></div>";
    h += '<div class="row"><button class="btn" id="deval">▶ Evaluate</button><button class="btn ghost" id="dsql">🔍 Show SQL</button><a class="btn ghost" href="#/r4/labs">🧪 Labs</a></div><div id="out"></div><div id="sqlbox"></div>';
    h += '<details class="card"><summary>📖 Columns and functions</summary><p><b>Columns:</b> ' + SALES_COLS.map(function (c) { return "<code>sales[" + c + "]</code>"; }).join(" ") + '</p><p><b>Functions:</b> ' + esc(DAX_FUNCS) + '</p><p class="muted">Dates: use <code>SAMEPERIODLASTYEAR ( \'Date\'[Date] )</code> with Year or Month rows. Like Power BI, rows where every measure is blank are hidden.</p></details>';
    h += '<details class="card"><summary>💡 Examples</summary>' + DAXLABS.map(function (l, i) { return '<button type="button" class="btn small ghost dex" data-x="' + i + '">' + esc(l.at(1)) + "</button>"; }).join(" ") + "</details>";
    return h;
  };
  V.dax.after = function () {
    var ta = $("#dax"), out = $("#out"), last = null;
    function persist() { R.dax.text = ta.value; R.dax.dim = $("#ddim").value; R.dax.slicer = $("#dsl").value; save(); }
    ta.addEventListener("input", persist); $("#ddim").onchange = function () { persist(); go(); }; $("#dsl").onchange = function () { persist(); go(); };
    function go() {
      out.innerHTML = '<div class="muted">Calculating…</div>'; $("#sqlbox").innerHTML = "";
      getDB().then(function (db) {
        try { last = daxEvaluate(db, ta.value, $("#ddim").value, $("#dsl").value); out.innerHTML = daxTable(last, $("#ddim").value); }
        catch (e) { last = null; out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }
      }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
    }
    $("#deval").onclick = go; onCtrlEnter(ta, go);
    $("#dsql").onclick = function () { var box = $("#sqlbox"); if (box.innerHTML) { box.innerHTML = ""; return; } if (!last) { toast("Evaluate first"); return; } box.innerHTML = '<div class="card"><div class="muted">SQL generated for the ' + esc(last.rows.at(-1).label) + ' row - this is what the DAX engine does behind the scenes:</div><pre class="pre hlc">' + hl(last.rows.at(-1).sql, "sql") + "</pre></div>"; };
    all(".dex").forEach(function (b) { b.onclick = function () { var l = DAXLABS.at(+b.getAttribute("data-x")); ta.value = l.at(4); $("#ddim").value = l.at(3); persist(); window.scrollTo(0, 0); go(); }; });
  };

  /* ---------- DAX labs (checked) ---------- */
  V.labs = function () {
    var done = DAXLABS.filter(function (l) { return R.labs[l.at(0)]; }).length;
    var h = header("DAX labs", "#/r4") + '<div class="card muted">Each lab is checked by running your measure on the real data and comparing every row with the model answer. ' + done + " of " + DAXLABS.length + " solved.</div>" + bar(done / DAXLABS.length);
    DAXLABS.forEach(function (l, i) { h += '<a class="card trow" href="#/r4/lab/' + i + '"><span class="num' + (R.labs[l.at(0)] ? " done" : "") + '">' + (R.labs[l.at(0)] ? "✓" : i + 1) + '</span><div><b>' + esc(l.at(1)) + '</b><div class="muted">' + esc(l.at(2)) + "</div></div></a>"; });
    return h;
  };
  V.lab = function (i) {
    var l = DAXLABS.at(+i); if (!l) return header("Not found", "#/r4/labs");
    var key = "lab-" + l.at(0), draft = localStorage.getItem("r4draft-" + key);
    var h = header("DAX lab " + (+i + 1) + " of " + DAXLABS.length, "#/r4/labs");
    h += '<div class="card"><p><b>' + esc(l.at(1)) + "</b></p><p>" + esc(l.at(2)) + '</p><div class="muted">Rows of the visual: <b>' + esc(l.at(3)) + "</b>" + (R.labs[l.at(0)] ? " · ✅ solved" : "") + "</div></div>";
    h += kb("dax") + '<textarea id="dax" class="code r4ed" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(draft || "Measure = ") + "</textarea>";
    h += '<div class="row"><button class="btn" id="lrun">▶ Evaluate</button><button class="btn ok" id="lchk">✓ Check</button><button class="btn ghost" id="lhint">💡 Hint</button></div><div id="out"></div><div id="hintbox"></div>';
    h += '<div class="row spread">' + (+i > 0 ? '<a class="btn small ghost" href="#/r4/lab/' + (+i - 1) + '">‹ Previous</a>' : "<span></span>") + (+i < DAXLABS.length - 1 ? '<a class="btn small ghost" href="#/r4/lab/' + (+i + 1) + '">Next ›</a>' : "") + "</div>";
    return h;
  };
  V.lab.after = function (i) {
    var l = DAXLABS.at(+i); if (!l) return;
    var ta = $("#dax"), out = $("#out"), lvl = 0;
    ta.addEventListener("input", function () { localStorage.setItem("r4draft-lab-" + l.at(0), ta.value); });
    function evalMine(db) { return daxEvaluate(db, ta.value, l.at(3), "none"); }
    $("#lrun").onclick = function () { getDB().then(function (db) { try { out.innerHTML = daxTable(evalMine(db), l.at(3)); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; } }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); };
    onCtrlEnter(ta, function () { $("#lchk").click(); });
    $("#lchk").onclick = function () {
      out.innerHTML = '<div class="muted">Checking…</div>';
      getDB().then(function (db) {
        var mine, exp;
        try { mine = evalMine(db); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; return; }
        exp = daxEvaluate(db, l.at(4), l.at(3), "none");
        function col(res) { var m = {}; res.rows.forEach(function (r) { var v = r.vals.at(-1); m[r.label] = v === null ? null : Math.round(v * 10000) / 10000; }); return m; }
        var a = col(mine), b = col(exp), bad = null;
        Object.keys(b).concat(Object.keys(a)).forEach(function (k) { if (bad === null && a[k] !== b[k] && !(a[k] == null && b[k] == null)) bad = k; });
        if (bad === null) {
          var first = !R.labs[l.at(0)]; R.labs[l.at(0)] = 1; save();
          out.innerHTML = '<div class="good">Correct! Every row matches the model answer.</div>' + daxTable(mine, l.at(3)); if (first) confetti();
        } else {
          out.innerHTML = '<div class="err">Not yet. Row "' + esc(bad) + '": your last measure gives ' + esc(a[bad] == null ? "(blank)" : nfmt(a[bad])) + ", expected " + esc(b[bad] == null ? "(blank)" : nfmt(b[bad])) + ". Check filters (e.g. status = \"Completed\") and which rows are included.</div>" + daxTable(mine, l.at(3));
        }
      }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
    };
    $("#lhint").onclick = function () {
      lvl = lvl >= 2 ? 0 : lvl + 1;
      $("#hintbox").innerHTML = lvl === 0 ? "" : '<div class="card tip"><p><b>Hint:</b> ' + esc(l.at(5)) + "</p>" + (lvl === 2 ? '<p><b>Model answer:</b></p><pre class="pre hlc">' + hl(l.at(4), "dax") + "</pre>" : "") + "</div>";
      this.textContent = lvl === 0 ? "💡 Hint" : lvl === 1 ? "Show answer" : "Hide";
    };
  };

  /* ---------- Learning tracks ---------- */
  function topicArea(id) { var a = id.split(".").shift(); return a === "pd" ? "py" : a; }
  function trackItems(tr) {
    var items = [], S = app();
    var ex = [];
    SQL_EX.forEach(function (r) { ex.push(["sql", r.at(0), r.at(1), r.at(2)]); });
    PY_EX.forEach(function (r) { ex.push(["py", r.at(0), r.at(1), r.at(2)]); });
    XL_EX.forEach(function (r) { ex.push(["xl", r.at(0), r.at(1), r.at(2)]); });
    TOPICS.forEach(function (t) {
      if (tr.areas.indexOf(topicArea(t.at(0))) < 0) return;
      items.push({ kind: "lesson", label: t.at(1), href: "#/topic/" + t.at(0), done: !!S.learned[t.at(0)] });
      ex.filter(function (e) { return e.at(2) === t.at(0); }).forEach(function (e) { items.push({ kind: e.at(0), label: e.at(3), href: "#/ex/" + e.at(0) + "/" + e.at(1), done: !!S.ex[e.at(0) + ":" + e.at(1)] }); });
    });
    if (tr.dax) DAXLABS.forEach(function (l, i) { items.push({ kind: "dax", label: "DAX lab: " + l.at(1), href: "#/r4/lab/" + i, done: !!R.labs[l.at(0)] }); });
    return items;
  }
  function tracksSummary() {
    var h = '<div class="card"><h3>🎓 Learning tracks</h3>';
    TRACKS.forEach(function (tr) { var it = trackItems(tr), d = it.filter(function (x) { return x.done; }).length; h += '<a class="prow" href="#/r4/track/' + tr.id + '"><span class="pline"><span>' + tr.icon + " " + esc(tr.t) + '</span><span class="muted">' + d + "/" + it.length + "</span></span>" + bar(it.length ? d / it.length : 0) + "</a>"; });
    return h + "</div>";
  }
  V.tracks = function () { return header("Learning tracks", "#/r4") + '<div class="card muted">Intensive, ordered paths: each lesson is followed by its exercises. Finish every step in order - it is the fastest way to become job-ready.</div>' + tracksSummary(); };
  var KIND = { lesson: "📘 Lesson", sql: "🗄️ SQL", py: "🐍 Python", xl: "📊 Excel", dax: "⚡ DAX" };
  V.track = function (id) {
    var tr = TRACKS.filter(function (t) { return t.id === id; }).at(0); if (!tr) return header("Not found", "#/r4/tracks");
    var it = trackItems(tr), d = it.filter(function (x) { return x.done; }).length, next = it.filter(function (x) { return !x.done; }).at(0);
    var h = header(tr.icon + " " + tr.t, "#/r4/tracks");
    h += '<div class="card hero"><h2>' + d + " of " + it.length + " steps done</h2>" + bar(it.length ? d / it.length : 1) + (next ? '<a class="btn" href="' + next.href + '">▶ Next up: ' + esc(next.label.length > 40 ? next.label.slice(0, 40) + "…" : next.label) + "</a>" : "<p>🎉 Track complete! " + esc(tr.extra) + "</p>") + "</div>";
    it.forEach(function (x, i) { h += '<a class="r4step' + (x.done ? " done" : "") + (x === next ? " next" : "") + '" href="' + x.href + '"><span class="num' + (x.done ? " done" : "") + '">' + (x.done ? "✓" : i + 1) + '</span><span><span class="tag">' + KIND[x.kind] + "</span> " + esc(x.label) + "</span></a>"; });
    return h + '<p class="muted">' + esc(tr.extra) + "</p>";
  };

  /* ================================================================ ROUTER + HOME CARD + STYLES */
  function current() { var h = location.hash || ""; if (h.indexOf("#/r4") !== 0) return null; var p = h.split("?").shift().replace(/^#\/r4\/?/, "").split("/"); return { name: p.shift() || "hub", a: p.shift(), b: p.shift() }; }
  function render(keepScroll) {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.hub, y = window.scrollY;
    main.innerHTML = v.call(null, c.a, c.b);
    if (v.after) v.after.call(null, c.a, c.b);
    all("nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === "practice"); });
    window.scrollTo(0, keepScroll ? y : 0);
  }
  function homeCard() {
    var h = location.hash || "#/home";
    if (h !== "#/home" && h !== "#/" && h !== "#") return;
    if (main.querySelector(".r4home") || !main.querySelector(".hero")) return;
    var box = document.createElement("div"); box.className = "card r4home";
    box.innerHTML = '<div class="row spread nomar"><b>🧪 Data Studio</b><a href="#/r4">Open ›</a></div><div class="grid3">' +
      '<a class="tile" href="#/r4/sql">🗄️<span>SQL Studio</span></a><a class="tile" href="#/r4/nb">📓<span>Notebook</span></a><a class="tile" href="#/r4/xl">📊<span>Formulas</span></a>' +
      '<a class="tile" href="#/r4/dax">⚡<span>DAX Lab</span></a><a class="tile" href="#/r4/labs">🧪<span>DAX labs</span></a><a class="tile" href="#/r4/tracks">🎓<span>Tracks</span></a></div>';
    var anchorEl = main.querySelector(".r3home") || main.querySelector(".cont") || main.querySelector(".hero");
    anchorEl.parentNode.insertBefore(box, anchorEl.nextSibling);
  }
  var css = document.createElement("style");
  css.textContent = ".r4tile{display:flex;flex-direction:column;gap:2px;margin:0}.r4tile .big{font-size:1.6rem}" +
    ".kbd4{display:flex;gap:6px;overflow-x:auto;padding:6px 0 2px;margin-top:6px;scrollbar-width:none}.kbd4::-webkit-scrollbar{display:none}.kbd4 button{flex:0 0 auto;font:600 .8rem ui-monospace,Menlo,Consolas,monospace;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--text);min-height:38px}.kbd4 button:active{background:var(--brand);color:#fff}" +
    ".r4tabs{display:flex;gap:6px;overflow-x:auto;margin:8px 0}.r4tab{flex:0 0 auto;border:1px solid var(--line);background:var(--card);color:var(--muted);border-radius:9px;padding:7px 12px;font-weight:600}.r4tab.on{background:var(--brand);color:#fff;border-color:var(--brand)}" +
    ".r4tbl{padding:6px 0;border-bottom:1px solid var(--line)}.r4cols{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.r4col{font:.78rem ui-monospace,Menlo,monospace;background:var(--code);border:1px solid var(--line);border-radius:6px;padding:2px 6px;cursor:pointer}.r4col i{color:var(--muted);font-style:normal}.r4ins{cursor:pointer}" +
    ".r4th{cursor:pointer;user-select:none}.r4hist{border-bottom:1px solid var(--line);padding:6px 0;cursor:pointer}.r4tot td{font-weight:700;border-top:2px solid var(--brand)}" +
    ".nbcell{padding:10px}.nbcell.md{background:transparent;border-style:dashed}.nbhead{display:flex;justify-content:space-between}.nbn{font:.8rem ui-monospace,Menlo,monospace;color:var(--muted)}.nbtools{display:flex;gap:6px;margin-top:4px}.nbtools .btn{min-height:34px;padding:4px 10px}.nbout .pre{margin-top:6px}.nbdisp{border-left:3px solid var(--brand)}.nbimg{max-width:100%;background:#fff;border-radius:8px;margin-top:6px}.nbmd h2{font-size:1.05rem}" +
    ".r4sheet .r4cell{cursor:pointer}.r4sheet .r4cell.sel{outline:2px solid var(--brand2);outline-offset:-2px}.r4fbar{display:flex;align-items:center;gap:6px}.r4fbar .fx{font:italic 700 1rem Georgia,serif;color:var(--muted)}.r4fbar .code{margin:8px 0}" +
    ".r4fn{padding:7px 0;border-bottom:1px solid var(--line);cursor:pointer}.r4fn code{font-size:.78rem}" +
    ".r4step{display:flex;gap:10px;align-items:center;padding:9px 4px;border-bottom:1px solid var(--line);color:var(--text)}.r4step.next{background:rgba(242,140,40,.1);border-radius:8px}.r4step.done{opacity:.7}" +
    "label.muted select{margin-top:2px}.nbsrc.hide,.nbmd.hide{display:none}";
  document.head.appendChild(css);
  window.addEventListener("hashchange", function () { render(); });
  new MutationObserver(function () { if (!current()) homeCard(); }).observe(main, { childList: true });
  if (current()) render(); else homeCard();
})();
