/* round3.js - Data Analyst Trainer add-on: timed challenges, case studies, guided projects,
   Power BI and Tableau puzzles, skills radar, weak-topic detector and badges.
   Load AFTER app.js. It never changes app.js data - it keeps its own progress in "dat-r3-v1". */
(function () {
  "use strict";
  var R3KEY = "dat-r3-v1", APPKEY = "dat-progress-v1";
  var SQLJS = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";
  var main = document.getElementById("main");
  if (!main || typeof Engine === "undefined") return;

  /* ================================================================ DATA */
  var CASES = [
    { id: "c1", area: "story", title: "September revenue dropped - why?", level: "Diagnostic",
      prompt: "The Head of Sales messages you: \"September 2025 revenue is down on last September. I need to know why before tomorrow's meeting.\" You have 15 minutes and the BrightMart database.",
      steps: [
        ["1. Clarify", "Agree the metric and comparison before touching data: completed revenue (not returned or cancelled), September 2025 vs September 2024 (same month, so seasonality is removed). Ask: is the data for September complete? Has anything changed in how sales are recorded?", ""],
        ["2. Size the problem", "Is the drop real and how big is it?", "SELECT strftime('%Y', order_date) AS yr, ROUND(SUM(revenue)) AS revenue\nFROM sales\nWHERE status = 'Completed' AND strftime('%m', order_date) = '09'\nGROUP BY yr;"],
        ["3. Decompose", "Revenue = number of orders x average order value (AOV). Which part moved?", "SELECT strftime('%Y', order_date) AS yr,\n       COUNT(DISTINCT order_id) AS orders,\n       ROUND(SUM(revenue) / COUNT(DISTINCT order_id), 2) AS aov\nFROM sales\nWHERE status = 'Completed' AND strftime('%m', order_date) = '09'\nGROUP BY yr;"],
        ["4. Segment", "Where is the drop concentrated? Compare regions (repeat with segment, category, channel).", "SELECT region,\n       ROUND(SUM(CASE WHEN order_date LIKE '2024%' THEN revenue END)) AS sep_2024,\n       ROUND(SUM(CASE WHEN order_date LIKE '2025%' THEN revenue END)) AS sep_2025\nFROM sales\nWHERE status = 'Completed' AND strftime('%m', order_date) = '09'\nGROUP BY region ORDER BY region;"],
        ["5. Check operations", "Did returns or cancellations change?", "SELECT strftime('%Y', order_date) AS yr, COUNT(*) AS orders,\n       ROUND(100.0 * AVG(status = 'Returned'), 1) AS return_pct,\n       ROUND(100.0 * AVG(status = 'Cancelled'), 1) AS cancel_pct\nFROM orders\nWHERE strftime('%m', order_date) = '09'\nGROUP BY yr;"]
      ],
      answer: "September completed revenue fell about 5.7% (from about $313K to $295K). It is NOT a demand problem: completed orders rose about 11% (176 to 195). The drop comes from average order value, down about 15% ($1,779 to $1,514). It is concentrated in the South region (about -40%) and the Corporate segment (about -42%), while North and Small Business grew. Returns also rose from 6.5% to 8.1% of orders. Next steps: ask the South and Corporate account teams whether large customers reduced basket size or moved to a competitor, review return reasons, and watch October." },
    { id: "c2", area: "st", title: "Should we ship the new checkout?", level: "Experiment",
      prompt: "Product ran an A/B test: half the users saw the old checkout (A), half the new one (B). The product manager asks: \"Can we roll out B to everyone?\" Table: ab_test(user_id, grp, converted).",
      steps: [
        ["1. Clarify", "Primary metric: conversion rate. Ask: was the split random? Was the test length fixed in advance? Any guardrail metrics (refunds, page speed, average order value)?", ""],
        ["2. Check the split", "Sample sizes should be close to 50/50 - a big imbalance (sample ratio mismatch) means a broken test.", "SELECT grp, COUNT(*) AS users FROM ab_test GROUP BY grp;"],
        ["3. Measure", "Conversion rate per group.", "SELECT grp, COUNT(*) AS users, SUM(converted) AS buyers,\n       ROUND(100.0 * AVG(converted), 2) AS conv_pct\nFROM ab_test GROUP BY grp;"],
        ["4. Is it significant?", "Two-proportion z-test by hand: pooled p = 1079 / 10000 = 0.1079. Standard error = sqrt(p x (1 - p) x (1/4991 + 1/5009)) = about 0.0062. Difference = 11.72% - 9.86% = 1.86 points. z = 0.0186 / 0.0062 = about 3.0, so p-value is about 0.003 - well below 0.05.", ""],
        ["5. Practical impact", "Relative lift = 1.86 / 9.86 = about +19%. At 10,000 visitors a month that is roughly 186 extra buyers a month.", ""]
      ],
      answer: "Yes - recommend rolling out B. The split is balanced (4,991 vs 5,009). Conversion rose from 9.86% to 11.72% (+1.86 points, about +19% relative); the difference is statistically significant (z about 3.0, p about 0.003). Before full rollout, confirm guardrails (refunds, order value, page speed) did not get worse, and keep monitoring conversion for 2-4 weeks after launch." },
    { id: "c3", area: "story", title: "Should we push more sales online?", level: "Strategy",
      prompt: "The CEO asks: \"Should we move marketing budget from stores to online?\" Use orders and sales.",
      steps: [
        ["1. Clarify", "What is the goal - revenue, profit or customer growth? Any constraints (store leases, staff)?", ""],
        ["2. Compare channels", "Revenue, orders and average order value per channel.", "SELECT channel, ROUND(SUM(revenue)) AS revenue,\n       COUNT(DISTINCT order_id) AS orders,\n       ROUND(SUM(revenue) / COUNT(DISTINCT order_id), 2) AS aov\nFROM sales WHERE status = 'Completed'\nGROUP BY channel;"],
        ["3. Quality of sales", "Return rate per channel.", "SELECT channel, ROUND(100.0 * AVG(status = 'Returned'), 1) AS return_pct\nFROM orders GROUP BY channel;"],
        ["4. Profitability", "Margin per channel.", "SELECT channel, ROUND(100 * SUM(profit) / SUM(revenue), 1) AS margin_pct\nFROM sales WHERE status = 'Completed'\nGROUP BY channel;"]
      ],
      answer: "Online is already the larger channel (about 63% of completed revenue) and performs slightly better: higher average order value (about $1,631 vs $1,561) and fewer returns (6.5% vs 7.6%), with the same margin (about 38%). Recommendation: shift budget gradually, not all at once - run a controlled test (e.g. one region gets extra online spend) and measure incremental revenue and profit before a full shift. Stores still bring about 37% of revenue, so closing them is not supported by this data." },
    { id: "c4", area: "story", title: "Design KPIs for the returns team", level: "Metric design",
      prompt: "A new Returns Manager joins and asks: \"Which numbers should I track every week?\"",
      steps: [
        ["1. Goal", "Start from the business goal: reduce the cost of returns without hurting customer satisfaction.", ""],
        ["2. North-star metric", "Return rate = returned orders / all orders (by week). Track it by channel and category.", "SELECT strftime('%Y-%m', order_date) AS month,\n       ROUND(100.0 * AVG(status = 'Returned'), 1) AS return_pct\nFROM orders GROUP BY month ORDER BY month LIMIT 12;"],
        ["3. Driver metrics", "Return rate by category and channel; top returned products; return reasons (needs a new data field); days from order to return.", ""],
        ["4. Guardrails", "Customer satisfaction (CSAT) on returns, refund processing time, repeat purchase rate of customers who returned something.", ""]
      ],
      answer: "One headline KPI: weekly return rate (about 7% overall today), with a target. Supporting drivers: return rate by channel (store about 7.6% vs online 6.5%) and category, top 10 returned products, return reason mix and refund time. Guardrails: returns CSAT and repeat purchase rate. Recommend adding a 'return reason' field - without it the team can see THAT returns happen but not WHY." },
    { id: "c5", area: "story", title: "Who gets the loyalty offer?", level: "Segmentation",
      prompt: "Marketing has budget for 200 loyalty vouchers. Who should get them?",
      steps: [
        ["1. Clarify", "Goal: keep valuable customers who are slipping away (win-back) or reward the best (retention)? Assume win-back.", ""],
        ["2. At-risk customers", "Customers whose last completed order was before 1 July 2025 (no purchase in the last 6 months of data).", "SELECT COUNT(*) AS at_risk FROM (\n  SELECT customer_id, MAX(order_date) AS last_order\n  FROM orders WHERE status = 'Completed'\n  GROUP BY customer_id)\nWHERE last_order < '2025-07-01';"],
        ["3. Rank by value", "Among them, who spent the most (monetary value)?", "WITH last AS (\n  SELECT customer_id, MAX(order_date) AS last_order FROM orders\n  WHERE status = 'Completed' GROUP BY customer_id),\nval AS (\n  SELECT customer_id, ROUND(SUM(revenue)) AS spend, COUNT(DISTINCT order_id) AS orders\n  FROM sales WHERE status = 'Completed' GROUP BY customer_id)\nSELECT v.customer_id, v.spend, v.orders, l.last_order\nFROM val v JOIN last l ON l.customer_id = v.customer_id\nWHERE l.last_order < '2025-07-01'\nORDER BY v.spend DESC LIMIT 10;"]
      ],
      answer: "There are 191 at-risk customers (no completed order since 1 July 2025) - fewer than the 200 vouchers, so all can be included; rank them by past spend so the most valuable get the biggest offer. Measure success with a holdout group (keep 10-20% without a voucher) and compare their return-to-purchase rate." },
    { id: "c6", area: "story", title: "Is a 10% Furniture discount a good idea?", level: "Pricing",
      prompt: "The Furniture buyer wants a permanent 10% discount to 'drive volume'. Is it worth it?",
      steps: [
        ["1. Current margin", "Furniture margin today.", "SELECT ROUND(100 * SUM(profit) / SUM(revenue), 1) AS margin_pct\nFROM sales WHERE status = 'Completed' AND category = 'Furniture';"],
        ["2. Do discounts lift volume?", "Compare average quantity per order line at each discount level (all categories).", "SELECT discount, ROUND(AVG(quantity), 2) AS avg_qty,\n       ROUND(100 * SUM(profit) / SUM(revenue), 1) AS margin_pct\nFROM sales WHERE status = 'Completed'\nGROUP BY discount ORDER BY discount;"],
        ["3. Break-even", "If profit per unit is about 32% of price today, a 10% price cut leaves about 22% of the original price - so you need about 45% more units just to make the same profit (0.32 / 0.22 = 1.45).", ""]
      ],
      answer: "Not recommended. Furniture margin is about 32%; a permanent 10% cut would need roughly +45% volume just to break even. BrightMart's own data shows discounts do NOT lift quantity (about 3.0 units per line with no discount vs about 2.95 at 20%), while margin falls from about 42% to 27% at the 20% level. Better: test a time-limited, targeted promotion and measure incremental volume against a control group." }
  ];

  var PROJECTS = [
    { id: "p1", title: "Executive sales review: 2024 vs 2025", icon: "📈",
      intro: "Leadership wants a one-page review of 2025 vs 2024. Use the sales view and only completed orders (status = 'Completed').",
      steps: [
        ["Completed revenue per year (year, revenue rounded to whole dollars), oldest first.", "SELECT strftime('%Y', order_date) AS yr, ROUND(SUM(revenue)) FROM sales WHERE status = 'Completed' GROUP BY yr ORDER BY yr;", 1, "Revenue grew from about $4.00M to $4.50M - roughly +12.4%. That is your headline."],
        ["Revenue per category for each year as columns (category, rev_2024, rev_2025), rounded, highest 2025 revenue first.", "SELECT category, ROUND(SUM(CASE WHEN order_date LIKE '2024%' THEN revenue END)), ROUND(SUM(CASE WHEN order_date LIKE '2025%' THEN revenue END)) AS r25 FROM sales WHERE status = 'Completed' GROUP BY category ORDER BY r25 DESC;", 1, "Every category grew. Electronics is about 62% of 2025 revenue - the business depends heavily on it."],
        ["Growth % per category 2025 vs 2024 (category, growth_pct with 1 decimal), highest growth first.", "WITH y AS (SELECT category, SUM(CASE WHEN order_date LIKE '2024%' THEN revenue END) AS a, SUM(CASE WHEN order_date LIKE '2025%' THEN revenue END) AS b FROM sales WHERE status = 'Completed' GROUP BY category) SELECT category, ROUND(100.0 * (b - a) / a, 1) AS g FROM y ORDER BY g DESC;", 1, "The smallest categories grew fastest (Clothing about +24%), but Electronics still added the most dollars. Growth rate and growth size tell different stories - show both."],
        ["Share of completed revenue by region (region, pct with 1 decimal), highest first.", "SELECT region, ROUND(100.0 * SUM(revenue) / (SELECT SUM(revenue) FROM sales WHERE status = 'Completed'), 1) AS pct FROM sales WHERE status = 'Completed' GROUP BY region ORDER BY pct DESC;", 1, "North is the largest region (about 31.5%); West the smallest (about 17.8%)."],
        ["Top 3 months by completed revenue (month as YYYY-MM, revenue rounded), highest first.", "SELECT strftime('%Y-%m', order_date) AS m, ROUND(SUM(revenue)) AS r FROM sales WHERE status = 'Completed' GROUP BY m ORDER BY r DESC LIMIT 3;", 1, "November and December dominate - together they are about 28% of all revenue over the two years. Stock and staffing plans must be ready by October."],
        ["Write your recommendation (3 bullet points: finding, so what, now what).", "", 0, "Model answer: (1) Revenue grew 12.4% to $4.5M, led by Electronics (62% of revenue). (2) This concentration plus a heavy Nov-Dec peak (28% of revenue) means a Q4 Electronics stock-out is the biggest risk. (3) Secure Q4 Electronics stock by September and keep investing in the fast-growing smaller categories to reduce dependence."]
      ] },
    { id: "p2", title: "Customer retention and value", icon: "👥",
      intro: "Marketing wants to understand customer loyalty. Use orders and the sales view.",
      steps: [
        ["Number of customers by the year of their first order (first_year, customers).", "WITH f AS (SELECT customer_id, MIN(order_date) AS d FROM orders GROUP BY customer_id) SELECT strftime('%Y', d), COUNT(*) FROM f GROUP BY 1;", 0, "Almost all customers made their first purchase in 2024; only about 60 were new in 2025. So 2025 growth came mainly from existing customers buying more - new-customer acquisition is weak."],
        ["Percentage of ordering customers with more than one order (one number, 1 decimal).", "WITH c AS (SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id) SELECT ROUND(100.0 * SUM(n > 1) / COUNT(*), 1) FROM c;", 0, "Repeat purchase is very high (about 98%) - customers who buy once usually come back."],
        ["Share of completed revenue from the top 10% of customers by spend (%, 1 decimal).", "WITH c AS (SELECT customer_id, SUM(revenue) AS r FROM sales WHERE status = 'Completed' GROUP BY customer_id), t AS (SELECT r FROM c ORDER BY r DESC LIMIT (SELECT COUNT(*) / 10 FROM c)) SELECT ROUND(100 * (SELECT SUM(r) FROM t) / (SELECT SUM(r) FROM c), 1);", 0, "The top 10% bring only about 22% of revenue - the customer base is broad, not dependent on a few big accounts."],
        ["Average days between consecutive orders of the same customer (1 decimal).", "WITH g AS (SELECT julianday(order_date) - julianday(LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)) AS d FROM orders) SELECT ROUND(AVG(d), 1) FROM g WHERE d IS NOT NULL;", 0, "Customers buy roughly every 3 months (about 99 days). A reminder email around day 90 fits this natural cycle."],
        ["Number of customers who ordered in 2024 but not in 2025.", "SELECT COUNT(*) FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND o.order_date LIKE '2024%') AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND o.order_date LIKE '2025%');", 0, "About 39 customers were lost between years - a low churn rate (about 4%)."],
        ["Write your recommendation.", "", 0, "Model answer: Loyalty is strong (98% repeat, 4% churn) but acquisition is weak (few new customers in 2025). Shift marketing effort from retention to acquisition, and use a ~90-day reminder cycle plus a win-back offer for customers inactive for 6+ months."]
      ] },
    { id: "p3", title: "Returns and discount health check", icon: "🏷️",
      intro: "Finance suspects discounts and returns are eating profit. Investigate with orders and the sales view.",
      steps: [
        ["Return rate % per channel (channel, return_pct with 1 decimal).", "SELECT channel, ROUND(100.0 * AVG(status = 'Returned'), 1) FROM orders GROUP BY channel;", 0, "Store orders are returned more often (about 7.6%) than online orders (about 6.5%)."],
        ["Share of order lines returned per category (category, pct with 1 decimal), highest first. Use the sales view with all statuses.", "SELECT category, ROUND(100.0 * AVG(status = 'Returned'), 1) AS r FROM sales GROUP BY category ORDER BY r DESC;", 1, "Return rates are similar across categories (about 6.5% to 7.8%) - no single category is the problem."],
        ["Margin % per discount level for completed sales (discount, margin_pct with 1 decimal), lowest discount first.", "SELECT discount, ROUND(100 * SUM(profit) / SUM(revenue), 1) FROM sales WHERE status = 'Completed' GROUP BY discount ORDER BY discount;", 1, "Margin falls steeply with discount: about 42% at no discount, about 27% at 20%."],
        ["Average quantity per order line per discount level (discount, avg_qty with 2 decimals), lowest discount first.", "SELECT discount, ROUND(AVG(quantity), 2) FROM sales WHERE status = 'Completed' GROUP BY discount ORDER BY discount;", 1, "Quantity hardly changes (about 3.0 vs 2.95). Discounts are NOT making people buy more - they only reduce margin."],
        ["Total revenue given away through discounts on completed sales (rounded).", "SELECT ROUND(SUM(quantity * unit_price * discount)) FROM sales WHERE status = 'Completed';", 0, "This is the money discounts cost BrightMart over two years - a strong number for your recommendation slide."],
        ["Write your recommendation.", "", 0, "Model answer: Discounts cut margin (42% to 27% at 20% off) without lifting volume, costing the amount you calculated. Recommend removing blanket 20% discounts, keeping smaller targeted promotions, and A/B testing any new discount against a control group. Returns are stable across categories; focus the returns effort on store processes, where rates are higher."]
      ] }
  ];

  /* [id, tool, question, code, options, answer index, explanation] */
  var BIQ = [
    ["b1", "pbi", "Which measure correctly returns profit margin in every visual?", "A: Margin = DIVIDE ( SUM ( sales[profit] ), SUM ( sales[revenue] ) )\nB: Margin = AVERAGE ( sales[profit] / sales[revenue] )\nC: Margin column = sales[profit] / sales[revenue]  (summed in visuals)", ["A", "B", "C", "All the same"], 0, "Ratios must be calculated as sum of profit / sum of revenue. Averaging or summing row ratios gives wrong totals."],
    ["b2", "pbi", "This measure shows the same value in every row of a category table. Why?", "Total All = CALCULATE ( SUM ( sales[revenue] ), ALL ( sales ) )", ["ALL removes every filter on the sales table", "SUM is wrong", "CALCULATE is not allowed", "It needs a slicer"], 0, "ALL(sales) removes all filters, so each row shows the grand total - useful as a denominator for % of total."],
    ["b3", "pbi", "Which gives revenue for the same period last year?", "", ["CALCULATE ( [Revenue], SAMEPERIODLASTYEAR ( 'Date'[Date] ) )", "[Revenue] - 365", "PREVIOUSDAY ( [Revenue] )", "SUM ( sales[revenue] ) * 0.9"], 0, "Time intelligence functions shift the date filter; they need a marked Date table."],
    ["b4", "pbi", "Your slicer on Region does not filter the sales visuals. Most likely cause?", "", ["No relationship between the Region table and sales", "Too many visuals", "Wrong colour theme", "The report is not published"], 0, "Filters travel through relationships. Without one, a slicer from another table has no effect."],
    ["b5", "pbi", "Should 'Profit Margin' be a calculated column or a measure?", "", ["Measure", "Calculated column", "Either - no difference", "A table"], 0, "Measures recalculate for each filter context; a stored row-level ratio cannot be added up correctly."],
    ["b6", "pbi", "What does this return in a table by category?", "Share = DIVIDE ( [Revenue], CALCULATE ( [Revenue], REMOVEFILTERS ( sales[category] ) ) )", ["Each category's % of total revenue", "Revenue growth", "Always 100%", "An error"], 0, "The denominator ignores the category filter, giving the total across categories."],
    ["b7", "pbi", "Which relationship is the default best practice in a star schema?", "", ["One-to-many, single direction, from dimension to fact", "Many-to-many, both directions", "One-to-one everywhere", "No relationships, use merges"], 0, "Single-direction one-to-many from dimensions to facts keeps filtering predictable and fast."],
    ["b8", "pbi", "Why use DIVIDE instead of the / operator?", "", ["It returns blank (or a chosen value) instead of an error when dividing by zero", "It is faster for all numbers", "It rounds automatically", "It works only in columns"], 0, ""],
    ["b9", "pbi", "Which row-level security rule shows each manager only their own region?", "", ["[manager_email] = USERPRINCIPALNAME()", "[region] = \"All\"", "SUM ( [region] )", "FILTER ( ALL ( sales ) )"], 0, "Dynamic RLS compares a column to the signed-in user's email."],
    ["b10", "pbi", "Where should you clean text and fix data types?", "", ["Power Query", "DAX measures", "The Format pane", "Bookmarks"], 0, "Clean data in Power Query so every refresh repeats the steps automatically."],
    ["b11", "pbi", "SUMX ( sales, sales[quantity] * sales[unit_price] ) is an example of…", "", ["An iterator - it calculates row by row then sums", "A filter function", "A relationship", "A calculated table"], 0, ""],
    ["b12", "pbi", "A report is slow. Which tool shows which visual takes longest?", "", ["Performance Analyzer", "Q&A", "Bookmarks pane", "Selection pane"], 0, ""],
    ["b13", "tab", "Which calculation gives the correct profit ratio in Tableau?", "A: SUM([profit]) / SUM([revenue])\nB: [profit] / [revenue]   (then aggregated as SUM)\nC: AVG([profit] / [revenue])", ["A", "B", "C", "All the same"], 0, "Aggregate first, then divide - otherwise you add up or average row-level ratios."],
    ["b14", "tab", "What does this return for each row in the view?", "{ FIXED [customer_id] : MIN([order_date]) }", ["Each customer's first order date", "The earliest date in the whole data", "Today's date", "An error"], 0, "A FIXED LOD calculates at the customer level regardless of the view."],
    ["b15", "tab", "A green pill on Columns creates…", "", ["A continuous axis", "Discrete headers", "A filter", "A colour legend"], 0, "Green = continuous (axis); blue = discrete (headers)."],
    ["b16", "tab", "Your dimension filter does not change a FIXED LOD result. How do you make it apply?", "", ["Add the filter to context", "Use a bigger font", "Change the mark type", "Duplicate the sheet"], 0, "Context filters run before FIXED LODs in Tableau's order of operations."],
    ["b17", "tab", "Which shows the running total of revenue by month?", "", ["Quick table calculation: Running Total on SUM(revenue)", "{ FIXED : SUM([revenue]) }", "A parameter", "A set"], 0, ""],
    ["b18", "tab", "Why are relationships (noodles) usually better than physical joins?", "", ["They join at the right level of detail and avoid duplicating rows", "They are always faster to type", "They remove the need for dimensions", "They encrypt data"], 0, ""],
    ["b19", "tab", "Best way to let users switch between Revenue and Profit in one chart?", "", ["A parameter with a CASE calculated field", "Two dashboards", "A filter on profit", "Changing colours"], 0, ""],
    ["b20", "tab", "Workbooks saved to Tableau Public are…", "", ["Visible to anyone", "Private to you", "Deleted after a week", "Only on your PC"], 0, "Never publish company or personal data to Tableau Public."],
    ["b21", "tab", "What does { EXCLUDE [region] : AVG([revenue]) } show in a region view?", "", ["The average across all regions on every row", "Each region's own average", "Only the North value", "Nothing"], 0, "EXCLUDE removes region from the level of detail, giving the overall average for comparison."],
    ["b22", "tab", "Which chart type is best for 'revenue by region and category' as a grid?", "", ["Highlight table (heatmap)", "Pie chart", "Line chart", "Bullet chart"], 0, ""],
    ["b23", "pbi", "Which visual helps users find what drives a metric up or down?", "", ["Key influencers / Decomposition tree", "Card", "Slicer", "Shape"], 0, ""],
    ["b24", "pbi", "You need YTD revenue. Which DAX works with a marked Date table?", "", ["TOTALYTD ( [Revenue], 'Date'[Date] )", "SUM ( YEAR ( sales[order_date] ) )", "[Revenue] / 12", "DATEADD ( [Revenue], 1, YEAR )"], 0, ""]
  ];

  var BADGES = [
    ["first", "👣", "First steps", "Solve your first exercise"], ["ten", "🔟", "Ten down", "Solve 10 exercises"], ["fifty", "🎯", "Half century", "Solve 50 exercises"], ["hundred", "💯", "Centurion", "Solve 100 exercises"],
    ["sql", "🗄️", "SQL specialist", "Solve 30 SQL exercises"], ["py", "🐍", "Pandas pro", "Solve 15 Python exercises"], ["xl", "📊", "Spreadsheet whiz", "Solve 20 Excel exercises"],
    ["s3", "🔥", "On fire", "3-day streak"], ["s7", "📅", "Week warrior", "7-day streak"], ["s30", "🏆", "Unstoppable", "30-day streak"],
    ["ace", "⭐", "Quiz ace", "Score 100% in any quiz"], ["round", "🌐", "All-rounder", "80%+ in quizzes of 5 areas"], ["book", "📚", "Bookworm", "Learn 50 lessons"],
    ["speed", "⏱️", "Speed demon", "4+ correct in a timed SQL challenge"], ["xlspeed", "⚡", "Formula flash", "6+ correct in the Excel speed round"],
    ["case", "🧩", "Case cracker", "Complete 3 case studies"], ["build", "🛠️", "Builder", "Complete a guided project"], ["bi", "📐", "BI brain", "Answer 15 different BI puzzles correctly"],
    ["clean", "🧹", "Clean slate", "10+ solved and no open mistakes"], ["half", "🚩", "Halfway there", "Complete 45 plan days"], ["done90", "🎓", "Job ready", "Complete all 90 plan days"]
  ];

  /* ================================================================ STATE + HELPERS */
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var R = load(R3KEY);
  ["cases", "proj", "bi", "timed", "badges", "notes"].forEach(function (k) { R[k] = R[k] || {}; });
  function save() { localStorage.setItem(R3KEY, JSON.stringify(R)); }
  function app() { var s = load(APPKEY); ["learned", "ex", "days", "cards", "quiz", "tries", "log"].forEach(function (k) { s[k] = s[k] || {}; }); s.streak = s.streak || { n: 0 }; return s; }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function $(s) { return document.querySelector(s); }
  function header(title, back) { return '<div class="top">' + (back ? '<a class="back" href="' + back + '">‹</a>' : "") + "<h1>" + esc(title) + "</h1></div>"; }
  function bar(p) { return '<div class="bar"><span style="width:' + Math.round(Math.max(0, Math.min(1, p)) * 100) + '%"></span></div>'; }
  function toast(msg) { var t = document.getElementById("toast"); if (!t) return; t.textContent = msg; t.className = "show"; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ""; }, 2600); }
  function confetti() {
    var box = document.createElement("div"), cols = ["#0E9F8E", "#F28C28", "#3B82F6", "#E11D48", "#FACC15", "#A855F7"];
    box.className = "confetti";
    for (var i = 0; i < 46; i++) { var p = document.createElement("i"); p.style.left = Math.random() * 100 + "%"; p.style.background = cols.at(i % cols.length); p.style.animationDelay = Math.random() * 0.4 + "s"; p.style.setProperty("--r", Math.round(Math.random() * 720) + "deg"); box.appendChild(p); }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2400);
  }
  var KW = {}; "SELECT FROM WHERE AND OR NOT IN IS NULL AS ON JOIN LEFT INNER GROUP BY ORDER HAVING LIMIT DISTINCT CASE WHEN THEN ELSE END WITH UNION ALL EXISTS BETWEEN LIKE DESC ASC OVER PARTITION".split(" ").forEach(function (w) { KW[w] = 1; });
  function isWordStart(ch) { return (ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z") || ch === "_"; }
  function isWordChar(ch) { return isWordStart(ch) || (ch >= "0" && ch <= "9") || ch === "."; }
  function hl(code) {
    var out = "", i = 0, n = code.length;
    function span(c, t) { out += '<span class="' + c + '">' + esc(t) + "</span>"; }
    while (i < n) {
      var ch = code.charAt(i), j = i + 1;
      if (ch === "'") { while (j < n && code.charAt(j) !== "'") j++; j = Math.min(n, j + 1); span("hs", code.slice(i, j)); i = j; continue; }
      if (ch === "-" && code.charAt(i + 1) === "-") { while (j < n && code.charAt(j) !== "\n") j++; span("hc", code.slice(i, j)); i = j; continue; }
      if (ch >= "0" && ch <= "9") { while (j < n && ((code.charAt(j) >= "0" && code.charAt(j) <= "9") || code.charAt(j) === ".")) j++; span("hn", code.slice(i, j)); i = j; continue; }
      if (isWordStart(ch)) { while (j < n && isWordChar(code.charAt(j))) j++; var w = code.slice(i, j); if (KW.hasOwnProperty(w.toUpperCase())) span("hk", w); else if (code.charAt(j) === "(") span("hf", w); else out += esc(w); i = j; continue; }
      out += esc(ch); i++;
    }
    return out;
  }
  function nfmt(v) { if (typeof v !== "number") return v; var r = Math.round(v * 100) / 100; return Math.abs(r) >= 10000 ? r.toLocaleString("en-US", { maximumFractionDigits: 2 }) : String(r); }
  function tableHTML(res) {
    if (!res.columns.length) return '<div class="muted">Statement ran. No rows returned.</div>';
    var h = '<div class="tblwrap"><table><tr>' + res.columns.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
    res.values.slice(0, 30).forEach(function (r) { h += "<tr>" + r.map(function (v) { return v === null ? '<td><span class="muted">NULL</span></td>' : typeof v === "number" ? '<td class="nc">' + esc(nfmt(v)) + "</td>" : "<td>" + esc(v) + "</td>"; }).join("") + "</tr>"; });
    return h + '</table></div><div class="muted">' + res.values.length + " row(s)</div>";
  }
  function editor(value, rows) { return '<textarea id="code" class="code" rows="' + (rows || 6) + '" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(value || "") + "</textarea>"; }
  function sqlKbd() { return '<div class="kbd">' + ["SELECT ", "FROM ", "WHERE ", "GROUP BY ", "ORDER BY ", "JOIN ", " ON ", " AS ", "COUNT(*)", "SUM(§)", "AVG(§)", "ROUND(§, 1)", " DESC", "LIMIT ", "'§'", "(§)", ",", " = "].map(function (t) { return '<button type="button" data-ins="' + esc(t) + '">' + esc(t.replace("§", "").trim() || t) + "</button>"; }).join("") + "</div>"; }

  /* ---------- SQL engine (same practice data as the app) ---------- */
  var dbP = null;
  function loadScript(src) { return new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { bad(new Error("Could not download the SQL engine - check your internet connection.")); }; document.head.appendChild(s); }); }
  function getDB() {
    if (!dbP) dbP = (window.initSqlJs ? Promise.resolve() : loadScript(SQLJS + "sql-wasm.js")).then(function () {
      return initSqlJs({ locateFile: function (f) { return SQLJS + f; } });
    }).then(function (SQL) { var db = new SQL.Database(); Engine.fillDB(db, Engine.makeData()); return db; });
    dbP.catch(function () { dbP = null; });
    return dbP;
  }
  function runSQL(db, q) { var res = db.exec(q); return res.length ? res.at(-1) : { columns: [], values: [] }; }
  function normRows(r, ordered) {
    var rows = r.values.map(function (row) { return JSON.stringify(row.map(function (v) { return typeof v === "number" ? Math.round(v * 100) / 100 : v; })); });
    return (ordered ? rows : rows.slice().sort()).join("\n") + "|" + r.columns.length;
  }
  function sqlWhy(mine, exp, ordered) {
    if (mine.columns.length !== exp.columns.length) return "You returned " + mine.columns.length + " column(s); expected " + exp.columns.length + ".";
    if (mine.values.length !== exp.values.length) return "You returned " + mine.values.length + " row(s); expected " + exp.values.length + ".";
    if (ordered && normRows(mine, false) === normRows(exp, false)) return "Right rows, wrong order - check ORDER BY.";
    return "Same shape but different values - check filters (status = 'Completed'), rounding and grouping.";
  }

  /* ================================================================ SKILLS, WEAK TOPICS, BADGES */
  function topicArea(id) { var a = id.split(".").shift(); return a === "pd" ? "py" : a; }
  function exAll() {
    var out = [];
    SQL_EX.forEach(function (r) { out.push({ k: "sql:" + r[0], topic: r[1], q: r[2], kind: "sql", id: r[0] }); });
    PY_EX.forEach(function (r) { out.push({ k: "py:" + r[0], topic: r[1], q: r[2], kind: "py", id: r[0] }); });
    XL_EX.forEach(function (r) { out.push({ k: "xl:" + r[0], topic: r[1], q: r[2], kind: "xl", id: r[0] }); });
    return out;
  }
  function skills() {
    var S = app(), ex = exAll(), res = [];
    AREAS.forEach(function (a) {
      var id = a[0], tops = TOPICS.filter(function (t) { return topicArea(t[0]) === id; });
      var L = tops.length ? tops.filter(function (t) { return S.learned[t[0]]; }).length / tops.length : null;
      var exs = ex.filter(function (e) { return topicArea(e.topic) === id; });
      var X = exs.length ? exs.filter(function (e) { return S.ex[e.k]; }).length / exs.length : null;
      var Q = S.quiz[id] != null ? S.quiz[id] / 100 : null;
      var parts = [[L, 0.3], [X, 0.4], [Q, 0.3]].filter(function (p) { return p[0] !== null; });
      var wsum = parts.reduce(function (s, p) { return s + p[1]; }, 0);
      var score = wsum ? parts.reduce(function (s, p) { return s + p[0] * p[1]; }, 0) / wsum : 0;
      var open = exs.filter(function (e) { return S.tries[e.k] && !S.ex[e.k]; });
      var active = (L || 0) > 0 || (X || 0) > 0 || Q !== null || open.length > 0;
      res.push({ id: id, name: a[1], icon: a[2], score: score, L: L, X: X, Q: Q, open: open, active: active, nEx: exs.length });
    });
    return res;
  }
  function weakList() {
    var sk = skills(), act = sk.filter(function (s) { return s.active; });
    var w = act.filter(function (s) { return s.score < 0.6 || s.open.length; }).sort(function (a, b) { return (a.score - b.score) || (b.open.length - a.open.length); });
    return { weak: w.slice(0, 4), notStarted: sk.filter(function (s) { return !s.active; }), all: sk };
  }
  function badgeState() {
    var S = app(), solved = Object.keys(S.ex), by = { sql: 0, py: 0, xl: 0 };
    solved.forEach(function (k) { var p = k.split(":").shift(); if (by.hasOwnProperty(p)) by[p]++; });
    var quizVals = Object.keys(S.quiz).map(function (k) { return S.quiz[k]; });
    var open = Object.keys(S.tries).filter(function (k) { return !S.ex[k]; }).length;
    var streak = Math.max(S.streak.n || 0, R.maxStreak || 0); if ((S.streak.n || 0) > (R.maxStreak || 0)) { R.maxStreak = S.streak.n; save(); }
    var days = Object.keys(S.days).length, cases = Object.keys(R.cases).filter(function (k) { return R.cases[k].done; }).length;
    var proj = PROJECTS.filter(function (p) { return R.proj[p.id] && R.proj[p.id].done; }).length;
    var biOk = Object.keys(R.bi).filter(function (k) { return R.bi[k]; }).length;
    var t = R.timed;
    return {
      first: solved.length >= 1, ten: solved.length >= 10, fifty: solved.length >= 50, hundred: solved.length >= 100,
      sql: by.sql >= 30, py: by.py >= 15, xl: by.xl >= 20, s3: streak >= 3, s7: streak >= 7, s30: streak >= 30,
      ace: quizVals.some(function (v) { return v >= 100; }), round: quizVals.filter(function (v) { return v >= 80; }).length >= 5,
      book: Object.keys(S.learned).length >= 50, speed: !!(t.sql && t.sql.best >= 4), xlspeed: !!(t.xl && t.xl.best >= 6),
      "case": cases >= 3, build: proj >= 1, bi: biOk >= 15, clean: solved.length >= 10 && open === 0, half: days >= 45, done90: days >= 90
    };
  }
  function checkBadges() {
    var st = badgeState(), fresh = [];
    BADGES.forEach(function (b) { if (st[b[0]] && !R.badges[b[0]]) { R.badges[b[0]] = new Date().toISOString().slice(0, 10); fresh.push(b); } });
    if (fresh.length) { save(); toast("🏅 New badge: " + fresh.map(function (b) { return b[2]; }).join(", ")); confetti(); }
    return st;
  }
  function radar(sk) {
    var N = sk.length, cx = 170, cy = 150, rad = 100, svg = '<svg viewBox="0 0 340 300" class="radar">';
    function pt(i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / N; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    [0.25, 0.5, 0.75, 1].forEach(function (f) { svg += '<polygon class="rgrid" points="' + sk.map(function (s, i) { return pt(i, rad * f).join(","); }).join(" ") + '"/>'; });
    sk.forEach(function (s, i) {
      var e = pt(i, rad), l = pt(i, rad + 22), x = l.shift(), y = l.shift();
      svg += '<line class="rgrid" x1="' + cx + '" y1="' + cy + '" x2="' + e.shift() + '" y2="' + e.shift() + '"/>';
      svg += '<text x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="middle" class="rl">' + s.icon + '</text>';
    });
    svg += '<polygon class="rarea" points="' + sk.map(function (s, i) { return pt(i, rad * Math.max(0.03, s.score)).map(function (v) { return v.toFixed(1); }).join(","); }).join(" ") + '"/>';
    return svg + "</svg>";
  }

  /* ================================================================ VIEWS */
  var V = {};
  V.hub = function () {
    var st = checkBadges(), got = BADGES.filter(function (b) { return st[b[0]]; }).length, w = weakList();
    var h = header("Level up", "#/home");
    h += '<div class="grid2">';
    [["#/r3/timed/sql", "⏱️", "Timed SQL", "5 questions, 10 min", R.timed.sql ? "Best " + R.timed.sql.best + "/5" : ""],
     ["#/r3/timed/xl", "⚡", "Excel speed round", "8 formulas, 5 min", R.timed.xl ? "Best " + R.timed.xl.best + "/8" : ""],
     ["#/r3/cases", "🧩", "Case studies", CASES.length + " interview cases", Object.keys(R.cases).filter(function (k) { return R.cases[k].done; }).length + " done"],
     ["#/r3/projects", "🛠️", "Guided projects", PROJECTS.length + " real analyses", PROJECTS.filter(function (p) { return R.proj[p.id] && R.proj[p.id].done; }).length + " done"],
     ["#/r3/bi", "📐", "Power BI & Tableau", BIQ.length + " puzzles", Object.keys(R.bi).filter(function (k) { return R.bi[k]; }).length + " solved"],
     ["#/r3/skills", "🏅", "Skills & badges", got + " / " + BADGES.length + " badges", w.weak.length ? w.weak.length + " weak spot(s)" : ""]
    ].forEach(function (t) { h += '<a class="card r3tile" href="' + t[0] + '"><span class="big">' + t[1] + "</span><b>" + t[2] + '</b><span class="muted">' + t[3] + "</span>" + (t[4] ? '<span class="r3pill">' + esc(t[4]) + "</span>" : "") + "</a>"; });
    h += "</div>" + weakCard(w);
    return h;
  };
  function weakCard(w) {
    var h = '<div class="card"><h3>🎯 What to work on next</h3>';
    if (!w.weak.length && !w.notStarted.length) return h + '<p class="muted">No weak spots - great work! Try a timed challenge.</p></div>';
    w.weak.forEach(function (s) {
      var tip = s.open.length ? "Retry " + s.open.length + " unsolved exercise(s)" : s.Q === null ? "Take the " + s.name + " quiz" : s.Q < 0.8 ? "Retake the quiz (best " + Math.round(s.Q * 100) + "%)" : "Review the lessons";
      var link = s.open.length ? "#/mistakes" : s.Q === null || s.Q < 0.8 ? "#/quiz/" + s.id : "#/area/" + s.id;
      h += '<a class="prow" href="' + link + '"><span class="pline"><span>' + s.icon + " " + esc(s.name) + '</span><span class="muted">' + Math.round(s.score * 100) + '%</span></span>' + bar(s.score) + '<span class="muted">→ ' + esc(tip) + "</span></a>";
    });
    if (w.notStarted.length) h += '<p class="muted">Not started yet: ' + w.notStarted.map(function (s) { return '<a href="#/area/' + s.id + '">' + s.icon + " " + esc(s.name) + "</a>"; }).join(", ") + "</p>";
    return h + "</div>";
  }

  V.skills = function () {
    var st = checkBadges(), w = weakList(), sk = w.all;
    var h = header("Skills & badges", "#/r3");
    h += '<div class="card"><h3>Skill map</h3>' + radar(sk) + '<div class="r3legend">' + sk.map(function (s) { return "<span>" + s.icon + " " + esc(s.name) + " <b>" + Math.round(s.score * 100) + "%</b></span>"; }).join("") + '</div><p class="muted">Score = lessons learned (30%) + exercises solved (40%) + best quiz (30%), using only the parts that exist for each area.</p></div>';
    h += weakCard(w);
    var got = BADGES.filter(function (b) { return st[b[0]]; }).length;
    h += '<div class="card"><h3>Badges (' + got + " / " + BADGES.length + ')</h3><div class="badges">';
    BADGES.forEach(function (b) { var on = st[b[0]]; h += '<div class="badge' + (on ? " on" : "") + '"><span class="bi">' + (on ? b[1] : "🔒") + "</span><b>" + esc(b[2]) + '</b><span class="muted">' + esc(b[3]) + (on && R.badges[b[0]] ? " · " + R.badges[b[0]] : "") + "</span></div>"; });
    return h + "</div></div>";
  };

  /* ---------- timed challenges ---------- */
  var TS = null, timerId = null;
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  V.timed = function (kind) {
    kind = kind === "xl" ? "xl" : "sql";
    var cfg = kind === "sql" ? { n: 5, secs: 600, name: "Timed SQL challenge" } : { n: 8, secs: 300, name: "Excel speed round" };
    if (!TS || TS.kind !== kind) {
      var best = R.timed[kind];
      return header(cfg.name, "#/r3") + '<div class="card hero center"><div class="big">' + (kind === "sql" ? "⏱️" : "⚡") + "</div><h2>" + cfg.n + " random questions · " + cfg.secs / 60 + ' minutes</h2><p>No hints. Submit each answer to move on; skipped questions count as wrong. Like a real technical screen.</p>' + (best ? "<p>Your best: <b>" + best.best + " / " + cfg.n + "</b> in " + fmtTime(best.time) + "</p>" : "") + '<button class="btn" id="tstart">Start</button></div>';
    }
    if (TS.done) {
      var h = header("Result", "#/r3") + '<div class="card hero center"><h2>' + TS.score + " / " + TS.qs.length + "</h2><p>Time used: " + fmtTime(TS.used) + "</p>" + (TS.newBest ? "<p>🎉 New personal best!</p>" : "") + '<button class="btn" id="tagain">Try again</button></div>';
      TS.qs.forEach(function (q, i) { var a = TS.ans.at(i) || {}; h += '<details class="card"><summary>' + (a.ok ? "✅ " : "❌ ") + esc(q.q) + '</summary><p class="muted">Your answer:</p><pre class="pre">' + esc(a.code || "(skipped)") + '</pre><p class="muted">Model answer:</p><pre class="pre hlc">' + (kind === "sql" ? hl(q.sol) : esc(q.sol)) + "</pre></details>"; });
      return h;
    }
    var q = TS.qs.at(TS.i);
    var h2 = header(cfg.name, "#/r3") + '<div class="row spread"><b>Question ' + (TS.i + 1) + " of " + TS.qs.length + '</b><span class="timer" id="timer">' + fmtTime(TS.left) + "</span></div>" + bar(TS.i / TS.qs.length);
    h2 += '<div class="card"><p><b>' + esc(q.q) + "</b></p></div>";
    if (kind === "sql") h2 += '<details class="card"><summary>Tables</summary><pre class="pre">customers(customer_id, customer_name, segment, region, city, signup_date)\nproducts(product_id, product_name, category, unit_price, unit_cost)\norders(order_id, customer_id, order_date, channel, status)\norder_items(order_id, product_id, quantity, discount)\nab_test(user_id, grp, converted)\nsales (view with revenue, cost, profit, region, category…)</pre></details>' + sqlKbd() + editor("SELECT ", 6);
    else h2 += sheet() + '<input id="code" class="code formula" value="=" autocapitalize="off" autocomplete="off" spellcheck="false" />';
    h2 += '<div class="row"><button class="btn" id="trun">▶ Run</button><button class="btn ok" id="tsub">Submit</button><button class="btn ghost" id="tskip">Skip</button></div><div id="out"></div>';
    return h2;
  };
  function fmtTime(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function sheet() {
    var h = '<div class="tblwrap"><table class="sheet"><tr><th></th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th><th>F</th></tr><tr><th>1</th>' + Engine.SHEET_HEAD.map(function (c) { return "<td><b>" + c + "</b></td>"; }).join("") + "</tr>";
    Engine.SHEET.forEach(function (r, i) { h += "<tr><th>" + (i + 2) + "</th>" + r.map(function (v) { return "<td>" + esc(v) + "</td>"; }).join("") + "</tr>"; });
    return h + "</table></div>";
  }
  function finishTimed() {
    stopTimer(); TS.done = true; TS.used = TS.total - TS.left;
    var best = R.timed[TS.kind];
    if (!best || TS.score > best.best || (TS.score === best.best && TS.used < best.time)) { R.timed[TS.kind] = { best: TS.score, time: TS.used }; TS.newBest = true; save(); }
    if (TS.score >= Math.ceil(TS.qs.length * 0.8)) confetti();
    render();
  }
  V.timed.after = function (kind) {
    kind = kind === "xl" ? "xl" : "sql";
    var s = $("#tstart"); if (s) { s.onclick = function () {
      var pool = kind === "sql" ? SQL_EX.map(function (r) { return { q: r[2], sol: r[3], ord: !!r[4] }; }) : XL_EX.map(function (r) { return { q: r[2], sol: r[3] }; });
      var n = kind === "sql" ? 5 : 8, secs = kind === "sql" ? 600 : 300;
      TS = { kind: kind, qs: shuffle(pool).slice(0, n), i: 0, score: 0, ans: [], left: secs, total: secs };
      render();
    }; return; }
    var ag = $("#tagain"); if (ag) { ag.onclick = function () { TS = null; render(); }; return; }
    if (!TS || TS.done) return;
    stopTimer();
    timerId = setInterval(function () { if (!TS || TS.done) return stopTimer(); TS.left--; var t = $("#timer"); if (!t) { stopTimer(); return; } t.textContent = fmtTime(TS.left); if (TS.left <= 60) t.classList.add("low"); if (TS.left <= 0) finishTimed(); }, 1000);
    var q = TS.qs.at(TS.i), out = $("#out");
    function next(rec) { TS.ans.push(rec); if (rec.ok) TS.score++; TS.i++; if (TS.i >= TS.qs.length) finishTimed(); else render(); }
    $("#tskip").onclick = function () { next({ ok: false, code: "" }); };
    if (kind === "xl") {
      $("#trun").onclick = function () { var r = Engine.evalFormula($("#code").value); out.innerHTML = r.error ? '<div class="err">' + esc(r.error) + "</div>" : '<div class="result">= ' + esc(Engine.show(r.value)) + "</div>"; };
      $("#tsub").onclick = function () { var code = $("#code").value, r = Engine.evalFormula(code), e = Engine.evalFormula(q.sol); next({ ok: !r.error && Engine.show(r.value) === Engine.show(e.value), code: code }); };
      return;
    }
    $("#trun").onclick = function () { out.innerHTML = '<div class="muted">Running…</div>'; getDB().then(function (db) { try { out.innerHTML = tableHTML(runSQL(db, $("#code").value)); } catch (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; } }).catch(function (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; }); };
    $("#tsub").onclick = function () { var code = $("#code").value; getDB().then(function (db) { var ok = false; try { ok = normRows(runSQL(db, code), q.ord) === normRows(runSQL(db, q.sol), q.ord); } catch (x) { ok = false; } next({ ok: ok, code: code }); }).catch(function (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; }); };
  };

  /* ---------- case studies ---------- */
  V.cases = function () {
    var h = header("Case studies", "#/r3") + '<div class="card muted">Interview-style business problems. Write your own approach first, then reveal the steps one by one and run the SQL.</div>';
    CASES.forEach(function (c, i) { var st = R.cases[c.id] || {}; h += '<a class="card trow" href="#/r3/case/' + i + '"><span class="num' + (st.done ? " done" : "") + '">' + (st.done ? "✓" : i + 1) + '</span><div><b>' + esc(c.title) + '</b><div class="muted">' + esc(c.level) + "</div></div></a>"; });
    return h;
  };
  V["case"] = function (i) {
    var c = CASES.at(+i); if (!c) return header("Not found", "#/r3/cases");
    var st = R.cases[c.id] || { shown: 0 }, h = header(c.title, "#/r3/cases");
    h += '<div class="card hero"><div class="muted">' + esc(c.level) + " case</div><p>" + esc(c.prompt) + "</p></div>";
    h += '<div class="card"><h3>Your approach</h3><textarea id="notes" class="code" rows="4" placeholder="How would you tackle it? Clarify, structure, data, answer…">' + esc(R.notes[c.id] || "") + "</textarea></div>";
    c.steps.slice(0, st.shown).forEach(function (s, k) {
      h += '<div class="card"><h3>' + esc(s.at(0)) + "</h3><p>" + esc(s.at(1)) + "</p>";
      if (s.at(2)) h += '<pre class="pre hlc">' + hl(s.at(2)) + '</pre><button class="btn small runstep" data-k="' + k + '">▶ Run</button><div class="stepout" id="so' + k + '"></div>';
      h += "</div>";
    });
    if (st.shown < c.steps.length) h += '<button class="btn wide" id="reveal">Reveal step ' + (st.shown + 1) + " of " + c.steps.length + "</button>";
    else h += '<div class="card tip"><h3>Model answer</h3><p>' + esc(c.answer) + '</p></div><button class="btn wide ' + (st.done ? "ghost" : "ok") + '" id="cdone">' + (st.done ? "✓ Case complete" : "Mark case complete") + "</button>";
    return h;
  };
  V["case"].after = function (i) {
    var c = CASES.at(+i); if (!c) return;
    var st = R.cases[c.id] = R.cases[c.id] || { shown: 0 };
    $("#notes").addEventListener("input", function () { R.notes[c.id] = this.value; save(); });
    var rv = $("#reveal"); if (rv) rv.onclick = function () { st.shown++; save(); render(true); };
    var dn = $("#cdone"); if (dn) dn.onclick = function () { if (!st.done) { st.done = true; save(); confetti(); checkBadges(); } render(true); };
    Array.prototype.forEach.call(document.querySelectorAll(".runstep"), function (b) {
      b.onclick = function () { var k = +b.getAttribute("data-k"), box = $("#so" + k); box.innerHTML = '<div class="muted">Running…</div>'; getDB().then(function (db) { box.innerHTML = tableHTML(runSQL(db, c.steps.at(k).at(2))); }).catch(function (x) { box.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; }); };
    });
  };

  /* ---------- guided projects ---------- */
  function pstate(p) { var s = R.proj[p.id] = R.proj[p.id] || { step: 0, done: false }; return s; }
  V.projects = function () {
    var h = header("Guided projects", "#/r3") + '<div class="card muted">Real analyses, step by step. Each SQL step is checked against the data; after each step you get the business insight. Great material for your portfolio.</div>';
    PROJECTS.forEach(function (p, i) { var s = R.proj[p.id] || { step: 0 }; h += '<a class="card arow" href="#/r3/project/' + i + '"><span class="big">' + p.icon + '</span><div><b>' + esc(p.title) + '</b><div class="muted">' + (s.done ? "✅ Complete" : Math.min(s.step, p.steps.length) + " of " + p.steps.length + " steps") + "</div>" + bar(s.done ? 1 : (s.step || 0) / p.steps.length) + "</div></a>"; });
    return h;
  };
  V.project = function (i) {
    var p = PROJECTS.at(+i); if (!p) return header("Not found", "#/r3/projects");
    var s = pstate(p), h = header(p.title, "#/r3/projects");
    h += '<div class="card hero"><p>' + esc(p.intro) + "</p>" + bar(s.done ? 1 : s.step / p.steps.length) + "</div>";
    p.steps.forEach(function (st, k) {
      if (k < s.step) { h += '<details class="card"><summary>✅ Step ' + (k + 1) + ": " + esc(st.at(0)) + '</summary><p class="good">' + esc(st.at(3)) + "</p>" + (st.at(1) ? '<pre class="pre hlc">' + hl(st.at(1)) + "</pre>" : "") + "</details>"; return; }
      if (k > s.step) return;
      h += '<div class="card"><h3>Step ' + (k + 1) + " of " + p.steps.length + "</h3><p><b>" + esc(st.at(0)) + "</b></p>";
      if (st.at(1)) {
        h += sqlKbd() + editor(localStorage.getItem("r3draft-" + p.id + "-" + k) || "SELECT ", 6) + '<div class="row"><button class="btn" id="prun">▶ Run</button><button class="btn ok" id="pchk">✓ Check</button><button class="btn ghost" id="psol">Show solution</button></div><div id="out"></div><div id="solbox"></div>';
      } else {
        h += '<textarea id="code" class="code" rows="5" placeholder="Your recommendation…">' + esc(R.notes[p.id] || "") + '</textarea><button class="btn wide ok" id="pfin">Compare with model answer and finish</button>';
      }
      h += "</div>";
    });
    if (s.done) h += '<div class="card tip"><h3>Model recommendation</h3><p>' + esc(p.steps.at(-1).at(3)) + '</p><p class="muted">Tip: rebuild this project in Excel, Power BI or Python and put it on GitHub with a README.</p></div><button class="btn wide ghost" id="preset">Restart project</button>';
    return h;
  };
  V.project.after = function (i) {
    var p = PROJECTS.at(+i); if (!p) return;
    var s = pstate(p), st = p.steps.at(s.step), out = $("#out");
    var rs = $("#preset"); if (rs) rs.onclick = function () { R.proj[p.id] = { step: 0, done: false }; save(); render(true); };
    var fin = $("#pfin"); if (fin) { fin.onclick = function () { R.notes[p.id] = $("#code").value; s.step = p.steps.length; s.done = true; save(); confetti(); checkBadges(); render(true); }; return; }
    if (!st || s.done || !$("#pchk")) return;
    $("#code").addEventListener("input", function () { localStorage.setItem("r3draft-" + p.id + "-" + s.step, this.value); });
    $("#psol").onclick = function () { $("#solbox").innerHTML = '<div class="card tip"><pre class="pre hlc">' + hl(st.at(1)) + "</pre></div>"; };
    $("#prun").onclick = function () { getDB().then(function (db) { try { out.innerHTML = tableHTML(runSQL(db, $("#code").value)); } catch (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; } }).catch(function (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; }); };
    $("#pchk").onclick = function () {
      out.innerHTML = '<div class="muted">Checking…</div>';
      getDB().then(function (db) {
        var mine; try { mine = runSQL(db, $("#code").value); } catch (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; return; }
        var exp = runSQL(db, st.at(1)), ord = !!st.at(2);
        if (normRows(mine, ord) === normRows(exp, ord)) { s.step++; save(); toast("Step complete! 🎉"); render(true); }
        else out.innerHTML = '<div class="err">Not yet. ' + esc(sqlWhy(mine, exp, ord)) + "</div>" + tableHTML(mine);
      }).catch(function (x) { out.innerHTML = '<div class="err">' + esc(x.message) + "</div>"; });
    };
  };

  /* ---------- Power BI & Tableau puzzles ---------- */
  var BS = null;
  V.bi = function (tool) {
    tool = tool === "pbi" || tool === "tab" ? tool : "all";
    var solved = Object.keys(R.bi).filter(function (k) { return R.bi[k]; }).length;
    if (!BS || BS.tool !== tool || BS.fresh) { BS = { tool: tool, qs: shuffle(BIQ.filter(function (q) { return tool === "all" || q.at(1) === tool; })).slice(0, 8), i: 0, score: 0, answered: false }; }
    var h = header("Power BI & Tableau puzzles", "#/r3") + '<div class="tabs">' + [["all", "All"], ["pbi", "⚡ Power BI"], ["tab", "🧩 Tableau"]].map(function (t) { return '<a class="' + (t.at(0) === tool ? "on" : "") + '" href="#/r3/bi/' + t.at(0) + '">' + t.at(1) + "</a>"; }).join("") + '</div><div class="muted">' + solved + " of " + BIQ.length + " puzzles solved overall</div>";
    if (BS.i >= BS.qs.length) {
      if (!BS.saved) { BS.saved = 1; if (BS.score >= Math.ceil(BS.qs.length * 0.8)) setTimeout(confetti, 100); checkBadges(); }
      return h + '<div class="card hero center"><h2>' + BS.score + " / " + BS.qs.length + '</h2><button class="btn" id="bagain">New set</button></div>';
    }
    var q = BS.qs.at(BS.i);
    h += bar(BS.i / BS.qs.length) + '<div class="card"><span class="tag">' + (q.at(1) === "pbi" ? "Power BI" : "Tableau") + "</span><h2 class=\"q\">" + esc(q.at(2)) + "</h2>" + (q.at(3) ? '<pre class="pre">' + esc(q.at(3)) + "</pre>" : "");
    var order = BS.order || (BS.order = shuffle(q.at(4).map(function (o, k) { return k; })));
    h += order.map(function (k) { return '<button class="opt" data-k="' + k + '">' + esc(q.at(4).at(k)) + "</button>"; }).join("") + '<div id="expl"></div></div>';
    return h;
  };
  V.bi.after = function (tool) {
    var ag = $("#bagain"); if (ag) { ag.onclick = function () { BS.fresh = true; render(); BS.fresh = false; }; return; }
    if (!BS || BS.i >= BS.qs.length) return;
    var q = BS.qs.at(BS.i);
    Array.prototype.forEach.call(document.querySelectorAll(".opt"), function (b) {
      b.onclick = function () {
        if (BS.answered) return; BS.answered = true;
        var k = +b.getAttribute("data-k"), ok = k === q.at(5);
        if (ok) { BS.score++; R.bi[q.at(0)] = 1; save(); }
        Array.prototype.forEach.call(document.querySelectorAll(".opt"), function (o) { if (+o.getAttribute("data-k") === q.at(5)) o.classList.add("right"); });
        if (!ok) b.classList.add("wrong");
        $("#expl").innerHTML = '<div class="' + (ok ? "good" : "err") + '">' + (ok ? "Correct! " : "Answer: " + esc(q.at(4).at(q.at(5))) + ". ") + esc(q.at(6)) + '</div><button class="btn wide" id="bnext">Next</button>';
        $("#bnext").onclick = function () { BS.i++; BS.answered = false; BS.order = null; render(); };
      };
    });
  };

  /* ================================================================ ROUTER + HOME CARD */
  function current() { var h = location.hash || ""; if (h.indexOf("#/r3") !== 0) return null; var p = h.split("?").shift().replace(/^#\/r3\/?/, "").split("/"); return { name: p.shift() || "hub", a: p.shift(), b: p.shift() }; }
  function render(keepScroll) {
    var c = current(); if (!c) { stopTimer(); return; }
    if (c.name !== "timed") stopTimer();
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.hub, y = window.scrollY;
    main.innerHTML = v.call(null, c.a, c.b);
    if (v.after) v.after.call(null, c.a, c.b);
    Array.prototype.forEach.call(document.querySelectorAll("nav a"), function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === "home"); });
    window.scrollTo(0, keepScroll ? y : 0);
  }
  function homeCard() {
    var h = location.hash || "#/home";
    if (h !== "#/home" && h !== "#/" && h !== "#") return;
    if (main.querySelector(".r3home") || !main.querySelector(".hero")) return;
    var st = checkBadges(), got = BADGES.filter(function (b) { return st[b[0]]; }).length, w = weakList();
    var box = document.createElement("div"); box.className = "card r3home";
    box.innerHTML = '<div class="row spread nomar"><b>🚀 Level up</b><a href="#/r3">See all ›</a></div><div class="grid3">' +
      '<a class="tile" href="#/r3/timed/sql">⏱️<span>Timed SQL</span></a><a class="tile" href="#/r3/cases">🧩<span>Cases</span></a><a class="tile" href="#/r3/projects">🛠️<span>Projects</span></a>' +
      '<a class="tile" href="#/r3/bi">📐<span>BI puzzles</span></a><a class="tile" href="#/r3/timed/xl">⚡<span>Excel speed</span></a><a class="tile" href="#/r3/skills">🏅<span>' + got + "/" + BADGES.length + " badges</span></a></div>" +
      (w.weak.length ? '<a class="muted" href="#/r3/skills">🎯 Weakest area: ' + w.weak.at(0).icon + " " + esc(w.weak.at(0).name) + " (" + Math.round(w.weak.at(0).score * 100) + "%) - see what to do</a>" : "");
    var anchor = main.querySelector(".cont") || main.querySelector(".hero");
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
  }
  var css = document.createElement("style");
  css.textContent = ".r3tile{display:flex;flex-direction:column;gap:2px;margin:0}.r3tile .big{font-size:1.6rem}.r3pill{align-self:flex-start;margin-top:4px;background:var(--brand);color:#fff;border-radius:10px;padding:1px 8px;font-size:.75rem}" +
    ".timer{font:700 1.2rem ui-monospace,Menlo,monospace;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:4px 10px}.timer.low{color:#fff;background:var(--bad)}" +
    ".radar{width:100%;max-width:360px;display:block;margin:0 auto}.rgrid{fill:none;stroke:var(--line);stroke-width:1}.rarea{fill:var(--brand);fill-opacity:.35;stroke:var(--brand);stroke-width:2}.rl{font-size:16px}" +
    ".r3legend{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;font-size:.82rem;margin:8px 0}" +
    ".badges{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}.badge{border:1px solid var(--line);border-radius:12px;padding:10px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;opacity:.5}.badge.on{opacity:1;border-color:var(--brand2);background:rgba(242,140,40,.08)}.badge .bi{font-size:1.8rem}.badge .muted{font-size:.72rem}" +
    ".stepout{margin-top:6px}.r3home .grid3{margin:8px 0}.r3home .tile{font-size:1.3rem;padding:10px 4px}";
  document.head.appendChild(css);
  window.addEventListener("hashchange", function () { render(); });
  new MutationObserver(function () { if (!current()) homeCard(); }).observe(main, { childList: true });
  if (current()) render(); else homeCard();
})();
