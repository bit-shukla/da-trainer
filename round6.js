/* round6.js - Data Analyst Trainer add-on: detailed skill-by-skill audit, full syllabus,
   8 real-world SQL projects and the Skill Gym (58 interactive drills).
   Load AFTER round5.js. Keeps its own progress in "dat-r6-v1". */
(function () {
  "use strict";
  var KEY6 = "dat-r6-v1", APPKEY = "dat-progress-v1";
  var SQLJS = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";
  var main = document.getElementById("main");
  if (!main || typeof TOPICS === "undefined" || typeof Engine === "undefined") return;

  /* ============================================================ REAL-WORLD PROJECTS
     step = [task, solution SQL ("" = written answer), order matters 1/0, insight, hint] */
  var PROJ = [
    { id: "q1", icon: "🧹", t: "Data quality audit before a board report", tags: ["found.quality", "de.quality", "sql.keys", "sql.leftjoin", "found.sanity"],
      brief: "Finance will present BrightMart numbers to the board next week. Before anyone trusts a dashboard, the Head of Data asks you to audit the four core tables and report any issues.",
      deliver: "A one-page data quality log: checks run, results, issues found, owner and fix.",
      steps: [
        ["Row counts of customers, products, orders and order_items as four columns in one row.", "SELECT (SELECT COUNT(*) FROM customers), (SELECT COUNT(*) FROM products), (SELECT COUNT(*) FROM orders), (SELECT COUNT(*) FROM order_items);", 0, "1,000 customers, 40 products, 6,000 orders and 14,605 order lines. Write these down - every later total should reconcile to them.", "Four scalar subqueries in one SELECT."],
        ["Duplicate order IDs: number of orders minus the number of distinct order IDs.", "SELECT COUNT(*) - COUNT(DISTINCT order_id) FROM orders;", 0, "0 duplicates - order_id is a safe primary key.", "COUNT(*) - COUNT(DISTINCT order_id)"],
        ["Orphan lines: how many order_items rows have a product_id that does not exist in products?", "SELECT COUNT(*) FROM order_items oi LEFT JOIN products p ON p.product_id = oi.product_id WHERE p.product_id IS NULL;", 0, "0 orphans - every line joins to a product, so joins will not silently drop revenue.", "LEFT JOIN products and keep rows where p.product_id IS NULL."],
        ["Date coverage: earliest order date, latest order date and the number of orders with a missing date.", "SELECT MIN(order_date), MAX(order_date), SUM(order_date IS NULL) FROM orders;", 0, "Complete coverage from 2024-01-01 to 2025-12-31 with no missing dates - two full years, so year-over-year comparisons are fair.", "MIN, MAX and SUM(order_date IS NULL)."],
        ["Impossible records: how many customers have a signup_date AFTER their first order date?", "SELECT COUNT(*) FROM customers c WHERE c.signup_date > (SELECT MIN(o.order_date) FROM orders o WHERE o.customer_id = c.customer_id);", 0, "435 customers (about 44%) appear to sign up after they first ordered - impossible. signup_date is unreliable (often a migration or back-filled field). Do NOT use it for tenure; use first order date and raise it with the CRM owner.", "Correlated subquery: compare signup_date with MIN(order_date) for the same customer."],
        ["Pricing sanity: how many products have unit_cost greater than or equal to unit_price?", "SELECT COUNT(*) FROM products WHERE unit_cost >= unit_price;", 0, "0 products are sold at or below cost - margins are plausible.", "WHERE unit_cost >= unit_price"],
        ["Write your data quality summary (what passed, what failed, the impact and who must fix it).", "", 0, "Model answer: Keys, joins, dates and prices pass. One material issue: signup_date is later than the first order for 435 customers (44%), so any tenure or acquisition-date analysis based on it is wrong. Action: use first order date for tenure in all reports now; ask the CRM owner to explain and correct the field; add an automated test (signup_date <= first order) to the pipeline."]
      ] },
    { id: "q2", icon: "📦", t: "Product portfolio: ABC analysis and slow movers", tags: ["sql.window", "sql.running", "sql.pct", "sql.case", "story.pricing"],
      brief: "The merchandising team wants to cut the range by a few products and focus stock on what matters. Classify products by their contribution to revenue and find weak performers.",
      deliver: "An ABC table, a list of delist/reprice candidates and a stock-focus recommendation.",
      steps: [
        ["Top 5 products by completed revenue (product_name, category, revenue rounded), highest first.", "SELECT product_name, category, ROUND(SUM(revenue)) AS r FROM sales WHERE status = 'Completed' GROUP BY product_name, category ORDER BY r DESC LIMIT 5;", 1, "All five are Electronics, led by Monitor (about $930K). Electronics products drive the top of the range.", "GROUP BY product_name, category; ORDER BY revenue DESC LIMIT 5."],
        ["How many products together make up the first 80% of completed revenue (cumulative share, products sorted by revenue)?", "WITH p AS (SELECT product_name, SUM(revenue) AS r FROM sales WHERE status = 'Completed' GROUP BY product_name), c AS (SELECT SUM(r) OVER (ORDER BY r DESC) / SUM(r) OVER () AS cum FROM p) SELECT COUNT(*) FROM c WHERE cum <= 0.8;", 0, "13 of 40 products (about 33%) bring 80% of revenue - a Pareto-style concentration.", "Running SUM(r) OVER (ORDER BY r DESC) divided by SUM(r) OVER ()."],
        ["ABC classes: A = cumulative share up to 80%, B = up to 95%, C = the rest. Return (class, products).", "WITH p AS (SELECT product_name, SUM(revenue) AS r FROM sales WHERE status = 'Completed' GROUP BY product_name), c AS (SELECT SUM(r) OVER (ORDER BY r DESC) / SUM(r) OVER () AS cum FROM p) SELECT CASE WHEN cum <= 0.8 THEN 'A' WHEN cum <= 0.95 THEN 'B' ELSE 'C' END AS cls, COUNT(*) FROM c GROUP BY cls;", 0, "13 A, 15 B and 12 C products. C products bring only the last 5% of revenue - candidates for review.", "CASE WHEN cum <= 0.8 THEN 'A' WHEN cum <= 0.95 THEN 'B' ELSE 'C' END"],
        ["The 5 slowest movers by units sold in completed orders (product_name, category, units), lowest first.", "SELECT product_name, category, SUM(quantity) AS u FROM sales WHERE status = 'Completed' GROUP BY product_name, category ORDER BY u LIMIT 5;", 1, "All five slowest movers are Furniture: Bookshelf (528 units), Filing Cabinet, Coat Rack, Office Chair and Side Table.", "SUM(quantity), ORDER BY ascending, LIMIT 5."],
        ["The 5 lowest-margin products (product_name, margin % with 1 decimal), lowest first.", "SELECT product_name, ROUND(100 * SUM(profit) / SUM(revenue), 1) AS m FROM sales WHERE status = 'Completed' GROUP BY product_name ORDER BY m LIMIT 5;", 1, "Coat Rack (20.3%), Bookshelf (21.1%) and Side Table (22.6%) are BOTH slow movers and the lowest-margin products - the clearest delist or reprice candidates.", "100 * SUM(profit) / SUM(revenue)"],
        ["Write your portfolio recommendation.", "", 0, "Model answer: Protect stock availability for the 13 A-class products (mostly Electronics) - they carry 80% of revenue. Review the three Furniture items that are both slow and low-margin (Coat Rack, Bookshelf, Side Table): test a price increase or supplier renegotiation first, delist if margin cannot reach about 30%. Re-run the ABC analysis every quarter."]
      ] },
    { id: "q3", icon: "🗺️", t: "Regional manager scorecard", tags: ["sql.join", "sql.groupby", "story.metrics", "story.variance", "sql.condagg"],
      brief: "Each regional manager gets a quarterly scorecard. The COO wants one comparable view: size, growth, value per customer and quality of sales.",
      deliver: "A scorecard table (one row per region) and three talking points for the COO.",
      steps: [
        ["Per region: completed revenue (rounded), orders, AOV (2 decimals) and margin % (1 decimal), highest revenue first.", "SELECT region, ROUND(SUM(revenue)) AS rev, COUNT(DISTINCT order_id), ROUND(SUM(revenue) / COUNT(DISTINCT order_id), 2), ROUND(100 * SUM(profit) / SUM(revenue), 1) FROM sales WHERE status = 'Completed' GROUP BY region ORDER BY rev DESC;", 1, "North is the largest region ($2.68M); West is the smallest but has the highest AOV ($1,635). Margins are almost identical (about 38%) everywhere.", "COUNT(DISTINCT order_id) for orders; revenue / orders for AOV."],
        ["Return rate % by customer region (join orders to customers), highest first.", "SELECT c.region, ROUND(100.0 * AVG(o.status = 'Returned'), 1) AS ret FROM orders o JOIN customers c ON c.customer_id = o.customer_id GROUP BY c.region ORDER BY ret DESC;", 1, "West has the highest return rate (8.7%) - North the lowest (6.0%).", "AVG(o.status = 'Returned') after joining orders to customers."],
        ["Completed revenue growth % 2025 vs 2024 per region (1 decimal), highest first.", "SELECT region, ROUND(100.0 * (SUM(CASE WHEN order_date LIKE '2025%' THEN revenue END) - SUM(CASE WHEN order_date LIKE '2024%' THEN revenue END)) / SUM(CASE WHEN order_date LIKE '2024%' THEN revenue END), 1) AS g FROM sales WHERE status = 'Completed' GROUP BY region ORDER BY g DESC;", 1, "North +18.2%, East +14.8%, West +14.2% - but South grew only +1.3%. South is stalling.", "Conditional sums for each year, then (new - old) / old."],
        ["Number of customers per region, most first.", "SELECT region, COUNT(*) AS n FROM customers GROUP BY region ORDER BY n DESC;", 1, "North 315, East 257, South 244, West 184 customers.", "GROUP BY region on customers."],
        ["Completed revenue per customer by region (rounded), highest first.", "SELECT c.region, ROUND(SUM(s.revenue) / COUNT(DISTINCT c.customer_id)) AS v FROM customers c JOIN sales s ON s.customer_id = c.customer_id AND s.status = 'Completed' GROUP BY c.region ORDER BY v DESC;", 1, "East customers are worth the most (about $8,930 each); South the least (about $8,252).", "Revenue divided by COUNT(DISTINCT customer_id)."],
        ["Write three talking points for the COO.", "", 0, "Model answer: (1) South is the priority: growth of only +1.3% vs +14-18% elsewhere and the lowest revenue per customer - review the South pipeline and large accounts. (2) West sells high-value baskets but returns 8.7% of orders - investigate return reasons before scaling. (3) North is the engine (31.5% of revenue, +18%) - document what works there and copy it."]
      ] },
    { id: "q4", icon: "📅", t: "Seasonality and stock planning for Q4", tags: ["st.seasonality", "sql.dates", "sql.window", "sql.datemath", "story.finance"],
      brief: "Operations must place Q4 orders with suppliers in August. They need to know how big the peak is, which categories peak when, and how busy the busiest days get.",
      deliver: "A seasonality profile per category, YoY trend by month and staffing guidance.",
      steps: [
        ["Completed revenue by calendar month across both years (month as '01'-'12', revenue rounded), in month order.", "SELECT strftime('%m', order_date) AS m, ROUND(SUM(revenue)) FROM sales WHERE status = 'Completed' GROUP BY m ORDER BY m;", 1, "November ($1.15M) and December ($1.20M) are about twice a normal month (about $600K).", "strftime('%m', order_date)"],
        ["Share of each category's completed revenue that falls in November and December (category, pct 1 decimal), highest first.", "SELECT category, ROUND(100.0 * SUM(CASE WHEN strftime('%m', order_date) IN ('11', '12') THEN revenue ELSE 0 END) / SUM(revenue), 1) AS q FROM sales WHERE status = 'Completed' GROUP BY category ORDER BY q DESC;", 1, "Furniture is the most seasonal (29.8% of its revenue in Nov-Dec); all categories are 26-30%, versus 16.7% if sales were flat.", "Conditional SUM for months 11 and 12 divided by the total."],
        ["Peak month by units sold for each category (category, month, units). Break ties by the earlier month.", "WITH m AS (SELECT category, strftime('%m', order_date) AS mo, SUM(quantity) AS u FROM sales WHERE status = 'Completed' GROUP BY category, mo), r AS (SELECT category, mo, u, ROW_NUMBER() OVER (PARTITION BY category ORDER BY u DESC, mo) AS rn FROM m) SELECT category, mo, u FROM r WHERE rn = 1;", 0, "Electronics and Office Supplies peak in November; Clothing and Furniture in December. Stock must land by late October for the first two.", "ROW_NUMBER() OVER (PARTITION BY category ORDER BY units DESC, month)"],
        ["Year-over-year growth for each month of 2025 (month YYYY-MM, revenue rounded, growth % 1 decimal), in order.", "WITH m AS (SELECT strftime('%Y-%m', order_date) AS mo, SUM(revenue) AS r FROM sales WHERE status = 'Completed' GROUP BY mo) SELECT a.mo, ROUND(a.r), ROUND(100.0 * (a.r - b.r) / b.r, 1) FROM m a JOIN m b ON b.mo = strftime('%Y-%m', date(a.mo || '-01', '-1 year')) ORDER BY a.mo;", 1, "Every 2025 month grew except September (-5.7%); August grew most (+34.6%). Compare like months, not neighbouring months.", "Self-join each month to the same month one year earlier with date(..., '-1 year')."],
        ["Average and maximum number of orders per day in December 2025 (average with 1 decimal).", "SELECT ROUND(AVG(n), 1), MAX(n) FROM (SELECT order_date, COUNT(*) AS n FROM orders WHERE order_date LIKE '2025-12%' GROUP BY order_date);", 0, "About 14 orders on an average December day, peaking at 26 - plan staffing for roughly twice the average.", "Count per day in a subquery, then AVG and MAX."],
        ["Write your Q4 plan.", "", 0, "Model answer: Q4 doubles monthly revenue, so place supplier orders in August with stock landing by late October (Electronics and Office Supplies peak in November). Size Furniture stock for the strongest relative peak (30% of its year). Staff for peak days of about 2x the December average. Investigate the September dip before next year."]
      ] },
    { id: "q5", icon: "👑", t: "RFM customer segmentation in SQL", tags: ["story.rfm", "sql.rankfns", "sql.cte", "sql.datemath", "story.ltv"],
      brief: "CRM wants three campaigns: reward the best customers, win back valuable customers who are slipping away, and wake up dormant ones. Build the segments in SQL.",
      deliver: "Segment counts, revenue share per segment and a campaign plan.",
      steps: [
        ["Per customer: recency (whole days from last completed order to 2025-12-31), frequency (distinct completed orders) and monetary (rounded) - top 5 by monetary.", "SELECT customer_id, CAST(julianday('2025-12-31') - julianday(MAX(order_date)) AS INTEGER) AS rec, COUNT(DISTINCT order_id), ROUND(SUM(revenue)) AS mon FROM sales WHERE status = 'Completed' GROUP BY customer_id ORDER BY mon DESC LIMIT 5;", 1, "The top spender (C0405, about $35K) ordered 10 days ago. C0688 is worth $27K but has not ordered for 116 days - a valuable customer slipping away.", "julianday('2025-12-31') - julianday(MAX(order_date))"],
        ["How many customers have at least one completed order?", "SELECT COUNT(DISTINCT customer_id) FROM sales WHERE status = 'Completed';", 0, "996 customers - each RFM quartile will hold about 249 customers.", "COUNT(DISTINCT customer_id)"],
        ["Segment counts. Score R, F and M from 1 to 4 with NTILE(4) (R: most recent = 4, order by recency days DESC then customer_id; F: order by frequency, monetary, customer_id; M: order by monetary, customer_id). Champions = R, F, M all >= 3; At risk = R <= 2 and M >= 3; Active = other R >= 3; Dormant = the rest. Return (segment, customers).", "WITH b AS (SELECT customer_id, julianday('2025-12-31') - julianday(MAX(order_date)) AS rec, COUNT(DISTINCT order_id) AS fr, SUM(revenue) AS mon FROM sales WHERE status = 'Completed' GROUP BY customer_id), s AS (SELECT customer_id, mon, NTILE(4) OVER (ORDER BY rec DESC, customer_id) AS r, NTILE(4) OVER (ORDER BY fr, mon, customer_id) AS f, NTILE(4) OVER (ORDER BY mon, customer_id) AS m FROM b) SELECT CASE WHEN r >= 3 AND f >= 3 AND m >= 3 THEN 'Champions' WHEN r <= 2 AND m >= 3 THEN 'At risk' WHEN r >= 3 THEN 'Active' ELSE 'Dormant' END AS seg, COUNT(*) FROM s GROUP BY seg;", 0, "About 247 Champions, 205 At risk, 251 Active and 293 Dormant customers.", "Two CTEs: base metrics, then NTILE scores; finish with CASE and GROUP BY."],
        ["Same segments, but return each segment's share of total revenue (%, 1 decimal).", "WITH b AS (SELECT customer_id, julianday('2025-12-31') - julianday(MAX(order_date)) AS rec, COUNT(DISTINCT order_id) AS fr, SUM(revenue) AS mon FROM sales WHERE status = 'Completed' GROUP BY customer_id), s AS (SELECT customer_id, mon, NTILE(4) OVER (ORDER BY rec DESC, customer_id) AS r, NTILE(4) OVER (ORDER BY fr, mon, customer_id) AS f, NTILE(4) OVER (ORDER BY mon, customer_id) AS m FROM b) SELECT CASE WHEN r >= 3 AND f >= 3 AND m >= 3 THEN 'Champions' WHEN r <= 2 AND m >= 3 THEN 'At risk' WHEN r >= 3 THEN 'Active' ELSE 'Dormant' END AS seg, ROUND(100.0 * SUM(mon) / (SELECT SUM(mon) FROM s), 1) FROM s GROUP BY seg;", 0, "Champions bring about 38% of revenue - but At-risk customers still represent about 30%. Winning them back is the biggest opportunity.", "SUM(mon) per segment divided by (SELECT SUM(mon) FROM s)."],
        ["Write the campaign plan.", "", 0, "Model answer: (1) Champions (about 247, 38% of revenue): loyalty perks and early access - no discounts needed. (2) At risk (205, about 30% of revenue): personalised win-back offer within 2 weeks; measure against a 10-20% holdout. (3) Dormant (293): low-cost reactivation email; stop paid targeting if no response. Refresh segments monthly."]
      ] },
    { id: "q6", icon: "🧪", t: "Experiment readout for leadership", tags: ["st.ab", "st.effect", "st.pvalue", "sql.case"],
      brief: "The product team tested a new checkout (B) against the old one (A). Leadership wants a one-slide readout: is B better, by how much, and is it safe to launch?",
      deliver: "A readout slide: result, size of effect, confidence and decision.",
      steps: [
        ["Users per group (grp, users).", "SELECT grp, COUNT(*) FROM ab_test GROUP BY grp;", 0, "4,991 vs 5,009 users - a balanced split, so no sample ratio mismatch.", "GROUP BY grp"],
        ["Conversion % per group (2 decimals).", "SELECT grp, ROUND(100.0 * AVG(converted), 2) FROM ab_test GROUP BY grp;", 0, "A converts 9.86%, B 11.72%.", "AVG(converted) is the conversion rate."],
        ["Absolute lift in percentage points (2 decimals) and relative lift % (1 decimal) in one row.", "SELECT ROUND(100.0 * (AVG(CASE WHEN grp = 'B' THEN converted END) - AVG(CASE WHEN grp = 'A' THEN converted END)), 2), ROUND(100.0 * (AVG(CASE WHEN grp = 'B' THEN converted END) / AVG(CASE WHEN grp = 'A' THEN converted END) - 1), 1) FROM ab_test;", 0, "+1.86 percentage points, which is +18.9% relative. The z-test in the A/B notebook gives z about 3.0, p about 0.003 - statistically significant.", "AVG(CASE WHEN grp = 'B' THEN converted END) ignores group A rows."],
        ["Expected extra buyers per 10,000 users if B is launched (rounded).", "SELECT ROUND(10000 * (AVG(CASE WHEN grp = 'B' THEN converted END) - AVG(CASE WHEN grp = 'A' THEN converted END))) FROM ab_test;", 0, "About 186 extra buyers per 10,000 visitors - the business impact leadership cares about.", "10000 x (rate B - rate A)."],
        ["Write the one-slide readout.", "", 0, "Model answer: Launch B. It lifted conversion from 9.86% to 11.72% (+1.86 pts, +19%), significant at p about 0.003 with a balanced 50/50 split - about 186 more buyers per 10,000 visitors. Before full rollout, confirm guardrails (refunds, order value, page speed) and monitor conversion for 2-4 weeks."]
      ] },
    { id: "q7", icon: "🏢", t: "Customer segment profitability", tags: ["story.metrics", "sql.groupby", "sql.join", "story.pricing"],
      brief: "Sales leadership is debating whether to build a dedicated Corporate sales team. Compare Consumer, Small Business and Corporate customers on value and quality.",
      deliver: "A segment comparison table and a recommendation on the Corporate team.",
      steps: [
        ["Per segment: customers, completed revenue (rounded) and margin % (1 decimal), highest revenue first.", "SELECT segment, COUNT(DISTINCT customer_id), ROUND(SUM(revenue)) AS rev, ROUND(100 * SUM(profit) / SUM(revenue), 1) FROM sales WHERE status = 'Completed' GROUP BY segment ORDER BY rev DESC;", 1, "Consumers bring 61% of revenue (598 customers); Corporate only 15% (152 customers) but the best margin (38.7%).", "COUNT(DISTINCT customer_id), SUM(revenue), SUM(profit) / SUM(revenue)."],
        ["Completed orders per customer by segment (2 decimals), highest first.", "SELECT segment, ROUND(1.0 * COUNT(DISTINCT order_id) / COUNT(DISTINCT customer_id), 2) AS o FROM sales WHERE status = 'Completed' GROUP BY segment ORDER BY o DESC;", 1, "Consumers order most often (5.43 orders each); Corporate least (5.08).", "COUNT(DISTINCT order_id) / COUNT(DISTINCT customer_id) - multiply by 1.0 first."],
        ["Share of completed order lines with a discount, by segment (%, 1 decimal), highest first.", "SELECT segment, ROUND(100.0 * AVG(discount > 0), 1) AS d FROM sales WHERE status = 'Completed' GROUP BY segment ORDER BY d DESC;", 1, "About 51% of lines are discounted in EVERY segment - discounts are not targeted at all.", "AVG(discount > 0)"],
        ["Return rate % by segment (join orders to customers), highest first.", "SELECT c.segment, ROUND(100.0 * AVG(o.status = 'Returned'), 1) AS r FROM orders o JOIN customers c ON c.customer_id = o.customer_id GROUP BY c.segment ORDER BY r DESC;", 1, "Corporate returns the most (7.3% of orders).", "Join orders to customers and average status = 'Returned'."],
        ["Electronics share of each segment's completed revenue (%, 1 decimal), highest first.", "SELECT segment, ROUND(100.0 * SUM(CASE WHEN category = 'Electronics' THEN revenue ELSE 0 END) / SUM(revenue), 1) AS e FROM sales WHERE status = 'Completed' GROUP BY segment ORDER BY e DESC;", 1, "Corporate is the most Electronics-heavy (64.8%).", "Conditional SUM for Electronics divided by total."],
        ["Write your recommendation on a dedicated Corporate team.", "", 0, "Model answer: Not yet. Corporate is only 15% of revenue, orders least often and returns most; its margin advantage (38.7% vs 38.0%) is small. First fix untargeted discounting (51% of lines in every segment) and Corporate return reasons; pilot a small key-account approach for the top Corporate customers and measure growth before building a team."]
      ] },
    { id: "q8", icon: "🚚", t: "Operations: returns and cancellations", tags: ["story.finance", "sql.case", "sql.condagg", "story.rootcause"],
      brief: "The Operations Director wants to know where returns and cancellations hurt most, and whether staffing should change by weekday.",
      deliver: "An operations summary with the cost of returns and three actions.",
      steps: [
        ["Top 5 channel and category combinations by return rate (share of distinct orders returned, %, 1 decimal), highest first.", "SELECT channel, category, ROUND(100.0 * COUNT(DISTINCT CASE WHEN status = 'Returned' THEN order_id END) / COUNT(DISTINCT order_id), 1) AS r FROM sales GROUP BY channel, category ORDER BY r DESC LIMIT 5;", 1, "Store Electronics (8.2%) and Store Clothing (8.1%) lead - four of the top five are store combinations.", "COUNT(DISTINCT CASE WHEN status = 'Returned' THEN order_id END) / COUNT(DISTINCT order_id)"],
        ["Revenue and profit of order lines that were returned (both rounded).", "SELECT ROUND(SUM(revenue)), ROUND(SUM(profit)) FROM sales WHERE status = 'Returned';", 0, "Returned orders represent about $719K of revenue and $272K of profit over two years.", "Filter status = 'Returned', then SUM."],
        ["Cancellation % and return % of orders by year (1 decimal), oldest first.", "SELECT strftime('%Y', order_date) AS y, ROUND(100.0 * AVG(status = 'Cancelled'), 1), ROUND(100.0 * AVG(status = 'Returned'), 1) FROM orders GROUP BY y ORDER BY y;", 1, "Returns improved (7.4% to 6.5%) but cancellations rose (4.6% to 5.0%).", "AVG(status = 'Cancelled') and AVG(status = 'Returned') grouped by year."],
        ["Orders by weekday number (0 = Sunday), in weekday order.", "SELECT strftime('%w', order_date) AS d, COUNT(*) FROM orders GROUP BY d ORDER BY d;", 1, "Orders are flat across the week (821-886 per weekday) - no need for weekday-specific staffing.", "strftime('%w', order_date)"],
        ["Average order lines per order (2 decimals).", "SELECT ROUND(1.0 * COUNT(*) / COUNT(DISTINCT order_id), 2) FROM order_items;", 0, "2.43 lines per order - useful for warehouse picking estimates.", "COUNT(*) / COUNT(DISTINCT order_id)"],
        ["Write the operations summary.", "", 0, "Model answer: Returns tie up about $719K revenue and $272K profit over two years, concentrated in store Electronics and Clothing - start capturing return reasons in stores and review in-store product information. Returns are improving but cancellations are rising (4.6% to 5.0%) - investigate stock-outs and payment failures. Weekday volumes are flat, so keep staffing even and plan for the Q4 peak instead."]
      ] }
  ];

  /* ============================================================ SKILL GYM DRILLS */
  var DRILLS = [
    { id: "q1", t: "parsons", topic: "sql.groupby", q: "Build the query: completed revenue by region, highest first, top 3.", items: ["SELECT region, ROUND(SUM(revenue)) AS revenue", "FROM sales", "WHERE status = 'Completed'", "GROUP BY region", "ORDER BY revenue DESC", "LIMIT 3;"], why: "Clauses are written in this order: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT." },
    { id: "q2", t: "parsons", topic: "sql.join", q: "Build the query: number of orders per customer region.", items: ["SELECT c.region, COUNT(*) AS orders", "FROM orders o", "JOIN customers c", "ON c.customer_id = o.customer_id", "GROUP BY c.region;"] },
    { id: "q3", t: "parsons", topic: "sql.rankfns", q: "Build the query: the most expensive product in each category.", items: ["WITH r AS (", "  SELECT category, product_name,", "    ROW_NUMBER() OVER (PARTITION BY category ORDER BY unit_price DESC) AS rn", "  FROM products)", "SELECT category, product_name FROM r", "WHERE rn = 1;"] },
    { id: "q4", t: "order", topic: "sql.order", q: "Put the clauses in the order the database RUNS them.", items: ["FROM / JOIN", "WHERE", "GROUP BY", "HAVING", "SELECT", "ORDER BY", "LIMIT"], why: "That is why a SELECT alias cannot be used in WHERE, but can be used in ORDER BY." },
    { id: "q5", t: "choice", topic: "sql.cast", q: "What does this return in SQLite?", code: "SELECT 7 / 2;", opts: ["3.5", "3", "4", "Error"], ans: 1, why: "Integer divided by integer gives an integer. Use 7 / 2.0." },
    { id: "q6", t: "choice", topic: "sql.null", q: "What does this return?", code: "SELECT NULL = NULL;", opts: ["1 (true)", "0 (false)", "NULL", "Error"], ans: 2, why: "Any comparison with NULL is unknown (NULL). Use IS NULL." },
    { id: "q7", t: "choice", topic: "sql.fanout", q: "orders has 6,000 rows and order_items 14,605 (every order has at least one line). What does this return?", code: "SELECT COUNT(o.order_id), COUNT(DISTINCT o.order_id)\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id;", opts: ["6000, 6000", "14605, 6000", "14605, 14605", "6000, 14605"], ans: 1, why: "The join repeats each order once per line - the fan-out trap." },
    { id: "q8", t: "choice", topic: "sql.groupby", q: "What is wrong with this query?", code: "SELECT region, SUM(revenue)\nFROM sales\nWHERE SUM(revenue) > 1000000\nGROUP BY region;", opts: ["Nothing", "Aggregate conditions must go in HAVING", "GROUP BY must come before WHERE", "SUM needs DISTINCT"], ans: 1, why: "WHERE filters rows before grouping; HAVING filters groups." },
    { id: "q9", t: "choice", topic: "sql.leftjoin", q: "You want ALL customers with their completed orders, if any. Why are customers missing?", code: "SELECT c.customer_id, o.order_id\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.status = 'Completed';", opts: ["LEFT JOIN is not supported", "The WHERE filter removes unmatched rows, so it acts like an INNER JOIN", "customer_id is ambiguous", "It needs GROUP BY"], ans: 1, why: "Put the condition in ON: ... AND o.status = 'Completed'." },
    { id: "q10", t: "choice", topic: "sql.subquery", q: "The subquery's list contains a NULL. What happens?", code: "SELECT COUNT(*) FROM customers\nWHERE customer_id NOT IN (SELECT customer_id FROM some_table);", opts: ["NULLs are ignored", "It returns 0", "It errors", "It counts the NULLs"], ans: 1, why: "x NOT IN (..., NULL) is never true. Use NOT EXISTS." },
    { id: "q11", t: "fill", topic: "sql.case", q: "Complete the query: return rate % per channel.", tpl: "SELECT channel, ROUND(100.0 * ___(status = 'Returned'), 1)\nFROM orders\n___ channel;", chips: ["AVG", "SUM", "COUNT", "GROUP BY", "ORDER BY", "PARTITION BY"], ans: ["AVG", "GROUP BY"], why: "status = 'Returned' is 1 or 0, so its average is the share." },
    { id: "q12", t: "fill", topic: "sql.lag", q: "Complete the query: month-on-month change in orders.", tpl: "WITH m AS (SELECT strftime('%Y-%m', order_date) AS month, COUNT(*) AS n\n           FROM orders GROUP BY month)\nSELECT month, n - ___(n) ___ (ORDER BY month) AS change\nFROM m;", chips: ["LAG", "LEAD", "SUM", "OVER", "PARTITION", "WITHIN"], ans: ["LAG", "OVER"] },
    { id: "q13", t: "sqlfix", topic: "sql.where", q: "Fix the query so it returns COMPLETED revenue per category (rounded).", code: "SELECT category, ROUND(SUM(revenue))\nFROM sales\nGROUP BY category;", sol: "SELECT category, ROUND(SUM(revenue)) FROM sales WHERE status = 'Completed' GROUP BY category;", ord: 0, why: "Returned and cancelled orders are not revenue." },
    { id: "q14", t: "sqlfix", topic: "sql.fanout", q: "Fix the query so it counts ORDERS, not order lines, per channel.", code: "SELECT o.channel, COUNT(*)\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nGROUP BY o.channel;", sol: "SELECT o.channel, COUNT(DISTINCT o.order_id) FROM orders o JOIN order_items oi ON oi.order_id = o.order_id GROUP BY o.channel;", ord: 0, why: "The join repeats each order once per line." },
    { id: "q15", t: "sqlfix", topic: "sql.cast", q: "Fix the query: % of orders cancelled with 1 decimal (correct answer 4.8, not 4).", code: "SELECT 100 * SUM(status = 'Cancelled') / COUNT(*)\nFROM orders;", sol: "SELECT ROUND(100.0 * SUM(status = 'Cancelled') / COUNT(*), 1) FROM orders;", ord: 0, why: "Integer division drops decimals - use 100.0 and ROUND(..., 1)." },
    { id: "q16", t: "sqlfix", topic: "sql.leftjoin", q: "Fix the query: count customers with NO completed order (it returns 0 now; the answer is 4).", code: "SELECT COUNT(*)\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.status = 'Completed' AND o.order_id IS NULL;", sol: "SELECT COUNT(*) FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'Completed' WHERE o.order_id IS NULL;", ord: 0, why: "Move the status condition into the ON clause." },
    { id: "q17", t: "match", topic: "sql.rankfns", q: "Match each function to its result for the values 100, 90, 90, 80.", pairs: [["ROW_NUMBER", "1, 2, 3, 4"], ["RANK", "1, 2, 2, 4"], ["DENSE_RANK", "1, 2, 2, 3"], ["NTILE(2)", "1, 1, 2, 2"]] },
    { id: "y1", t: "parsons", topic: "pd.groupby", q: "Build the code: completed revenue by category, largest first.", items: ["done = sales[sales['status'] == 'Completed']", "by_cat = done.groupby('category')['revenue'].sum()", "by_cat = by_cat.sort_values(ascending=False)", "print(by_cat.round(0))"] },
    { id: "y2", t: "choice", topic: "pd.missing", q: "What does this print?", code: "s = pd.Series([10, None, 30])\nprint(s.mean())", opts: ["13.33", "20.0", "NaN", "Error"], ans: 1, why: "pandas skips missing values by default: (10 + 30) / 2." },
    { id: "y3", t: "choice", topic: "py.strings", q: "What does this return?", code: "'  NORTH region '.strip().title()", opts: ["'NORTH REGION'", "'North Region'", "'north region'", "'  North Region '"], ans: 1 },
    { id: "y4", t: "choice", topic: "pd.filter", q: "Why does this line raise an error?", code: "big = sales[(sales['region'] == 'North') and (sales['revenue'] > 3000)]", opts: ["Use & instead of 'and' for element-wise conditions", "The brackets are wrong", "revenue is text", "region needs quotes"], ans: 0, why: "pandas needs & (and | for or), with each condition in brackets." },
    { id: "y5", t: "choice", topic: "pd.merge", q: "After merging 6,000 orders with a price list you get 6,850 rows. Most likely cause?", opts: ["The lookup table has duplicate keys (fan-out)", "merge always adds rows", "Dates were parsed", "The file was too big"], ans: 0, why: "Use validate='many_to_one' so pandas raises an error on duplicate keys." },
    { id: "y6", t: "fill", topic: "pd.agg", q: "Complete the code: revenue and order count per region.", tpl: "done.groupby('region').___(\n    revenue=('revenue', '___'),\n    orders=('order_id', '___'))", chips: ["agg", "apply", "sum", "mean", "nunique", "count"], ans: ["agg", "sum", "nunique"] },
    { id: "y7", t: "fill", topic: "pd.dates", q: "Complete the code: orders per year.", tpl: "orders.groupby(orders['order_date'].___.year)['order_id'].___()", chips: ["dt", "str", "date", "count", "sum", "max"], ans: ["dt", "count"] },
    { id: "y8", t: "match", topic: "pd.select", q: "Match each pandas tool to what it does.", pairs: [["df.loc", "Select by labels"], ["df.iloc", "Select by position"], ["pd.melt", "Wide to long"], ["pd.concat", "Stack tables (like UNION ALL)"], ["df.drop_duplicates", "Remove repeated rows"]] },
    { id: "e1", t: "choice", topic: "xl.sumifs", q: "Practice table: B = North, South, North, East, North; F = 600, 450, 120, 300, 900. Result?", code: "=SUMIF(B2:B6,\"North\",F2:F6)", opts: ["1620", "900", "2370", "3"], ans: 0, why: "600 + 120 + 900." },
    { id: "e2", t: "choice", topic: "xl.countif", q: "Same table. Result?", code: "=COUNTIF(F2:F6,\">400\")", opts: ["2", "3", "4", "1950"], ans: 1, why: "600, 450 and 900 are above 400." },
    { id: "e3", t: "choice", topic: "xl.sumifs", q: "Why is this SUMIFS wrong?", code: "=SUMIFS(B2:B6,\"North\",F2:F6)", opts: ["The sum range must come first, then range and criteria pairs", "SUMIFS does not exist", "North needs no quotes", "It needs FALSE at the end"], ans: 0, why: "Correct: =SUMIFS(F2:F6, B2:B6, \"North\")." },
    { id: "e4", t: "fill", topic: "xl.lookup", q: "Complete the formula: revenue of order 4.", tpl: "=XLOOKUP(4, ___, ___)", chips: ["A2:A6", "F2:F6", "B2:B6", "A1:F6"], ans: ["A2:A6", "F2:F6"] },
    { id: "e5", t: "match", topic: "xl.refs", q: "Match each reference to what stays fixed when copied.", pairs: [["A2", "Nothing - both move"], ["$A$2", "Column and row"], ["$A2", "Column only"], ["A$2", "Row only"]] },
    { id: "e6", t: "choice", topic: "xl.round", q: "What is the result?", code: "=ROUND(474,-1)", opts: ["474", "470", "480", "47.4"], ans: 1, why: "Negative digits round to tens, hundreds and so on." },
    { id: "t1", t: "choice", topic: "st.center", q: "Order values: 120, 150, 160, 180, 4,900. Which describes a typical order best?", opts: ["Mean (1,102)", "Median (160)", "Maximum", "Range"], ans: 1, why: "One huge order pulls the mean up; the median resists outliers." },
    { id: "t2", t: "choice", topic: "st.chi2", q: "Which test compares CONVERSION RATES (yes/no) between versions A and B?", opts: ["Chi-square or two-proportion z-test", "Paired t-test", "Correlation", "Regression only"], ans: 0 },
    { id: "t3", t: "choice", topic: "st.anova", q: "Which test compares AVERAGE order value across 4 regions?", opts: ["ANOVA (or Kruskal-Wallis if skewed)", "Chi-square", "Many separate t-tests", "Correlation"], ans: 0 },
    { id: "t4", t: "choice", topic: "st.effect", q: "With 2 million users, a test shows +0.05 percentage points conversion, p = 0.01. Best summary?", opts: ["Significant, but probably too small to matter", "A huge win", "Not significant", "The test is broken"], ans: 0, why: "Huge samples make tiny effects significant - judge the size and the cost." },
    { id: "t5", t: "order", topic: "st.ab", q: "Put the A/B test steps in order.", items: ["Choose one primary metric", "Calculate the sample size", "Randomly split users", "Run for the full planned duration", "Test significance and effect size", "Decide and document"] },
    { id: "t6", t: "match", topic: "st.pvalue", q: "Match each term to its meaning.", pairs: [["p-value", "Chance of a result this extreme if there is no real effect"], ["Type I error", "False positive"], ["Type II error", "False negative"], ["Power", "Chance of detecting a real effect"]] },
    { id: "v1", t: "match", topic: "viz.choose", q: "Match each question to the best chart.", pairs: [["Revenue over 24 months", "Line chart"], ["Compare 8 categories", "Sorted bar chart"], ["Spread of order values", "Histogram"], ["How profit moved from A to B", "Waterfall"], ["Price vs units sold", "Scatter plot"]] },
    { id: "v2", t: "choice", topic: "viz.mislead", q: "A bar chart's y-axis starts at 95 and shows 96 vs 98. What's the problem?", opts: ["The truncated axis exaggerates a small difference", "Bars should be 3D", "Too few colours", "Nothing"], ans: 0 },
    { id: "v3", t: "choice", topic: "viz.access", q: "Which colour pair is safest for colour-blind readers?", opts: ["Blue and orange", "Red and green", "Green and brown", "Pink and red"], ans: 0 },
    { id: "v4", t: "choice", topic: "story.titles", q: "Which is the best chart title?", opts: ["Electronics drives 62% of 2025 revenue", "Revenue by category", "Chart 1", "Category analysis (2025)"], ans: 0, why: "An action title states the insight." },
    { id: "b1", t: "parsons", topic: "pbi.time", q: "Order the measures so each uses only measures defined above it.", items: ["Rev = CALCULATE ( SUM ( sales[revenue] ), sales[status] = \"Completed\" )", "Rev LY = CALCULATE ( [Rev], SAMEPERIODLASTYEAR ( 'Date'[Date] ) )", "YoY % = DIVIDE ( [Rev] - [Rev LY], [Rev LY] )"] },
    { id: "b2", t: "fill", topic: "pbi.calculate", q: "Complete the measure: each region's share of total revenue.", tpl: "Share = DIVIDE ( [Rev], CALCULATE ( [Rev], ___ ( sales[region] ) ) )", chips: ["REMOVEFILTERS", "FILTER", "VALUES", "RELATED"], ans: ["REMOVEFILTERS"] },
    { id: "b3", t: "choice", topic: "pbi.measures", q: "Why does this give a wrong total margin?", code: "Margin = AVERAGE ( sales[profit] / sales[revenue] )", opts: ["It averages row ratios instead of dividing the sums", "AVERAGE is not DAX", "It needs CALCULATE", "Nothing is wrong"], ans: 0, why: "Use DIVIDE ( SUM ( sales[profit] ), SUM ( sales[revenue] ) )." },
    { id: "b4", t: "order", topic: "pbi.what", q: "Put the Power BI workflow in order.", items: ["Get data", "Clean in Power Query", "Model relationships (star schema)", "Write DAX measures", "Build visuals", "Publish and schedule refresh"] },
    { id: "b5", t: "match", topic: "pbi.pq", q: "Match each part of Power BI to its job.", pairs: [["Power Query (M)", "Clean and shape data"], ["DAX", "Calculate measures"], ["Model view", "Relationships"], ["Service", "Share and refresh"]] },
    { id: "a1", t: "match", topic: "tab.calc", q: "Match each Tableau feature to its job.", pairs: [["Blue pill", "Discrete headers"], ["Green pill", "Continuous axis"], ["FIXED LOD", "Calculate at a chosen level"], ["Table calculation", "Compute on the view (running total, rank)"]] },
    { id: "a2", t: "order", topic: "tab.filters", q: "Put Tableau's filters in the order they are applied.", items: ["Extract filter", "Data source filter", "Context filter", "Dimension filter", "Measure filter", "Table calculation filter"] },
    { id: "f1", t: "order", topic: "found.workflow", q: "Put the analysis workflow in order.", items: ["Ask the question", "Collect data", "Clean it", "Analyse", "Visualise", "Share a recommendation"] },
    { id: "f2", t: "match", topic: "found.types", q: "Match each type of analytics to its question.", pairs: [["Descriptive", "What happened?"], ["Diagnostic", "Why did it happen?"], ["Predictive", "What will happen?"], ["Prescriptive", "What should we do?"]] },
    { id: "f3", t: "choice", topic: "ai.safe", q: "You want AI help writing a query on customer data. What do you share?", opts: ["Table and column names only - no customer rows", "A sample of real customer rows", "The full export", "Customer emails to test with"], ans: 0 },
    { id: "d1", t: "match", topic: "de.scd", q: "Match each slowly changing dimension type.", pairs: [["Type 0", "Never change the value"], ["Type 1", "Overwrite the old value"], ["Type 2", "Add a new row with valid dates"], ["Type 3", "Keep the previous value in a column"]] },
    { id: "d2", t: "choice", topic: "de.etl", q: "Raw data is loaded into the warehouse first and transformed there with SQL (e.g. dbt). This is…", opts: ["ELT", "ETL", "CDC", "OLTP"], ans: 0 },
    { id: "s1", t: "order", topic: "story.scqa", q: "Order the SCQA storyline.", items: ["Situation", "Complication", "Question", "Answer"] },
    { id: "s2", t: "match", topic: "story.metrics", q: "Match each metric to its formula.", pairs: [["AOV", "Revenue / orders"], ["Margin", "Profit / revenue"], ["ROAS", "Ad revenue / ad spend"], ["Churn rate", "Customers lost / customers at start"]] },
    { id: "s3", t: "order", topic: "story.rootcause", q: "Revenue fell 10%. Order the investigation steps.", items: ["Confirm the metric and data are correct", "Compare with the same period last year", "Split revenue into orders x AOV", "Segment by region, channel and category", "Find the driver and recommend action"] },
    { id: "c1", t: "order", topic: "car.star", q: "Order a STAR interview answer.", items: ["Situation", "Task", "Action", "Result"] },
    { id: "c2", t: "choice", topic: "car.cv", q: "Which CV bullet is strongest?", opts: ["Automated a monthly SQL + Power BI report, cutting prep time from 15 to 3 hours", "Responsible for reports", "Worked on Power BI", "Good at Excel"], ans: 0, why: "Action + what + tool + measurable result." }
  ];
  var DTYPE = { parsons: "🧩 Build the code", order: "🔢 Put in order", choice: "🎯 Predict / spot the issue", fill: "✍️ Fill the blanks", match: "🔗 Match pairs", sqlfix: "🔧 Fix the bug" };

  /* other practice already in the app (for the audit) - [where, name, topic ids] */
  var APPLIED = [
    ["Case study", "September revenue dropped", "story.rootcause story.variance sql.groupby"], ["Case study", "New checkout A/B test", "st.ab st.chi2 st.pvalue"],
    ["Case study", "Push more sales online?", "story.metrics"], ["Case study", "KPIs for the returns team", "found.kpi story.metrics"],
    ["Case study", "Loyalty offer targeting", "story.rfm sql.cte"], ["Case study", "Furniture discount", "story.pricing"],
    ["Guided project", "Executive sales review", "sql.groupby sql.condagg sql.pct story.fsn"], ["Guided project", "Customer retention and value", "story.cohort sql.lag story.ltv"],
    ["Guided project", "Returns and discount health check", "sql.case story.pricing"],
    ["BI puzzles", "Power BI and Tableau puzzles", "pbi.measures pbi.calculate pbi.rls pbi.perf tab.calc tab.filters"],
    ["DAX labs", "14 checked DAX labs", "pbi.measures pbi.calculate pbi.iterators pbi.time pbi.filtercontext"],
    ["Notebook", "Explore BrightMart (EDA)", "pd.load pd.groupby pd.plot pd.timeseries"], ["Notebook", "Clean messy data", "pd.clean pd.types pd.dupes pd.missing"],
    ["Notebook", "A/B test from scratch", "st.ab st.pvalue st.ci"], ["Notebook", "Customer cohorts", "story.cohort pd.dates"], ["Notebook", "RFM segmentation", "story.rfm pd.cut"],
    ["SQL snippets", "12 SQL Studio snippets", "sql.window sql.running sql.lag sql.pct sql.dupes sql.leftjoin sql.percentile sql.patterns"],
    ["Timed challenge", "Timed SQL and Excel speed rounds", "sql.patterns xl.agg"]
  ].map(function (a) { return { where: a.at(0), name: a.at(1), topics: a.at(2).split(" ") }; });
  PROJ.forEach(function (p) { APPLIED.push({ where: "Real-world project", name: p.t, topics: p.tags, href: "#/r6/project/" + p.id }); });

  /* ============================================================ STATE + HELPERS */
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var R = load(KEY6); R.drills = R.drills || {}; R.proj = R.proj || {}; R.notes = R.notes || {};
  function save() { localStorage.setItem(KEY6, JSON.stringify(R)); }
  function app() { var s = load(APPKEY); ["learned", "ex", "quiz", "tries", "log"].forEach(function (k) { s[k] = s[k] || {}; }); return s; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s) { return document.querySelector(s); }
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function header(title, back) { return '<div class="top">' + (back ? '<a class="back" href="' + back + '">‹</a>' : "") + "<h1>" + esc(title) + "</h1></div>"; }
  function bar(p) { return '<div class="bar"><span style="width:' + Math.round(Math.max(0, Math.min(1, p)) * 100) + '%"></span></div>'; }
  function toast(msg) { var t = document.getElementById("toast"); if (!t) return; t.textContent = msg; t.className = "show"; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ""; }, 2400); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a.at(i); a.splice(i, 1, a.at(j)); a.splice(j, 1, t); } return a; }
  function confetti() {
    var box = document.createElement("div"), cols = ["#0E9F8E", "#F28C28", "#3B82F6", "#E11D48", "#FACC15", "#A855F7"]; box.className = "confetti";
    for (var i = 0; i < 46; i++) { var p = document.createElement("i"); p.style.left = Math.random() * 100 + "%"; p.style.background = cols.at(i % cols.length); p.style.animationDelay = Math.random() * 0.4 + "s"; p.style.setProperty("--r", Math.round(Math.random() * 720) + "deg"); box.appendChild(p); }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2400);
  }
  function nfmt(v) { if (typeof v !== "number") return v; var r = Math.round(v * 100) / 100; return Math.abs(r) >= 10000 ? r.toLocaleString("en-US", { maximumFractionDigits: 2 }) : String(r); }
  function areaOf(id) { var a = String(id).split(".").shift(); return a === "pd" ? "py" : a; }
  function areaLabel(id) { var a = AREAS.filter(function (x) { return x.at(0) === id; }).at(0); return a ? a.at(2) + " " + a.at(1) : id; }
  var TBY = {}; TOPICS.forEach(function (t) { TBY[t.at(0)] = t; });
  var EXALL = [];
  (typeof SQL_EX !== "undefined" ? SQL_EX : []).forEach(function (r) { EXALL.push({ k: "sql:" + r.at(0), kind: "sql", id: r.at(0), topic: r.at(1), q: r.at(2) }); });
  (typeof PY_EX !== "undefined" ? PY_EX : []).forEach(function (r) { EXALL.push({ k: "py:" + r.at(0), kind: "py", id: r.at(0), topic: r.at(1), q: r.at(2) }); });
  (typeof XL_EX !== "undefined" ? XL_EX : []).forEach(function (r) { EXALL.push({ k: "xl:" + r.at(0), kind: "xl", id: r.at(0), topic: r.at(1), q: r.at(2) }); });
  var KIND = { sql: "SQL", py: "Python", xl: "Excel" };

  /* ---------- SQL engine ---------- */
  var dbP = null;
  function loadScript(src) { return new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { bad(new Error("Could not download the SQL engine - check your internet connection.")); }; document.head.appendChild(s); }); }
  function getDB() {
    if (!dbP) dbP = (window.initSqlJs ? Promise.resolve() : loadScript(SQLJS + "sql-wasm.js")).then(function () { return initSqlJs({ locateFile: function (f) { return SQLJS + f; } }); })
      .then(function (SQL) { var db = new SQL.Database(); Engine.fillDB(db, Engine.makeData()); return db; });
    dbP.catch(function () { dbP = null; });
    return dbP;
  }
  function runSQL(db, q) { var res = db.exec(q); return res.length ? res.at(-1) : { columns: [], values: [] }; }
  function normRows(r, ordered) { var rows = r.values.map(function (row) { return JSON.stringify(row.map(function (v) { return typeof v === "number" ? Math.round(v * 100) / 100 : v; })); }); return (ordered ? rows : rows.slice().sort()).join("\n") + "|" + r.columns.length; }
  function whyRows(mine, exp, ordered) {
    if (mine.columns.length !== exp.columns.length) return "You returned " + mine.columns.length + " column(s); expected " + exp.columns.length + ".";
    if (mine.values.length !== exp.values.length) return "You returned " + mine.values.length + " row(s); expected " + exp.values.length + ".";
    if (ordered && normRows(mine, false) === normRows(exp, false)) return "Right rows, wrong order - check ORDER BY.";
    return "Same shape but different values - check filters (status = 'Completed'), rounding, joins and grouping.";
  }
  function tableHTML(res) {
    if (!res.columns.length) return '<div class="muted">No rows returned.</div>';
    var h = '<div class="tblwrap"><table><tr>' + res.columns.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
    res.values.slice(0, 30).forEach(function (r) { h += "<tr>" + r.map(function (v) { return v === null ? '<td class="muted">NULL</td>' : typeof v === "number" ? '<td class="nc">' + esc(nfmt(v)) + "</td>" : "<td>" + esc(v) + "</td>"; }).join("") + "</tr>"; });
    return h + '</table></div><div class="muted">' + res.values.length + " row(s)</div>";
  }
  function codeBox(v, rows) { return '<textarea id="code" class="code" rows="' + (rows || 6) + '" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(v) + "</textarea>"; }

  /* ============================================================ AUDIT ENGINE */
  function skillsList() { return window.DAT_SKILLS || []; }
  function auditSkill(sk) {
    var S = app(), ids = sk.ids;
    var lessons = ids.filter(function (id) { return TBY.hasOwnProperty(id); });
    var examples = lessons.filter(function (id) { var l = TBY[id].at(5); return l === "sql" || l === "python"; });
    var exs = EXALL.filter(function (e) { return ids.indexOf(e.topic) >= 0; });
    var drills = DRILLS.filter(function (d) { return ids.indexOf(d.topic) >= 0; });
    var applied = APPLIED.filter(function (a) { return a.topics.some(function (t) { return ids.indexOf(t) >= 0; }); });
    var depth = (lessons.length ? 25 : 0) + (examples.length ? 15 : 0) + Math.min(exs.length, 3) / 3 * 25 + Math.min(drills.length, 2) / 2 * 15 + Math.min(applied.length, 2) / 2 * 20;
    var rating = depth >= 80 ? "Deep" : depth >= 55 ? "Solid" : depth >= 30 ? "Basic" : "Theory";
    var lDone = lessons.filter(function (id) { return S.learned[id]; }).length, xDone = exs.filter(function (e) { return S.ex[e.k]; }).length, dDone = drills.filter(function (d) { return R.drills[d.id] && R.drills[d.id].ok; }).length;
    var parts = [[lessons.length ? lDone / lessons.length : null, 0.4], [exs.length ? xDone / exs.length : null, 0.4], [drills.length ? dDone / drills.length : null, 0.2]].filter(function (p) { return p.at(0) !== null; });
    var w = parts.reduce(function (s, p) { return s + p.at(1); }, 0), mastery = w ? parts.reduce(function (s, p) { return s + p.at(0) * p.at(1); }, 0) / w : 0;
    var status = mastery >= 0.85 ? "Mastered" : mastery >= 0.4 ? "Practising" : mastery > 0 ? "Learning" : "Not started";
    var next = null;
    var nl = lessons.filter(function (id) { return !S.learned[id]; }).at(0); if (nl) next = { t: "Learn: " + TBY[nl].at(1), h: "#/topic/" + nl };
    if (!next) { var nx = exs.filter(function (e) { return !S.ex[e.k]; }).at(0); if (nx) next = { t: KIND[nx.kind] + " exercise: " + nx.q, h: "#/ex/" + nx.kind + "/" + nx.id }; }
    if (!next) { var nd = drills.filter(function (d) { return !(R.drills[d.id] && R.drills[d.id].ok); }).at(0); if (nd) next = { t: "Drill: " + nd.q, h: "#/r6/drill/" + nd.id }; }
    if (!next && applied.length) next = { t: applied.at(0).where + ": " + applied.at(0).name, h: applied.at(0).href || "#/r3" };
    return { sk: sk, lessons: lessons, examples: examples, exs: exs, drills: drills, applied: applied, depth: Math.round(depth), rating: rating, mastery: mastery, status: status, next: next, lDone: lDone, xDone: xDone, dDone: dDone };
  }
  function auditAll() { return skillsList().map(function (sk, i) { var a = auditSkill(sk); a.i = i; return a; }); }
  var RATE_CLS = { Deep: "ok", Solid: "ok2", Basic: "half", Theory: "no" };
  var REAL_TOOL = { pbi: "Install Power BI Desktop (free, Windows) and rebuild the DAX labs on the BrightMart CSVs.", tab: "Use Tableau Public (free) to rebuild one dashboard from BrightMart data.", de: "Try dbt Core or DuckDB locally on a laptop.", car: "Practise with real applications and a mentor.", ai: "Practise with your approved AI tool at work.", viz: "Build charts in Excel, Power BI or Tableau." };

  /* ============================================================ VIEWS */
  var V = {};
  V.hub = function () {
    var A = auditAll(), deep = A.filter(function (a) { return a.rating === "Deep" || a.rating === "Solid"; }).length, mast = A.filter(function (a) { return a.status === "Mastered"; }).length;
    var dOk = DRILLS.filter(function (d) { return R.drills[d.id] && R.drills[d.id].ok; }).length, pDone = PROJ.filter(function (p) { return R.proj[p.id] && R.proj[p.id].done; }).length;
    var h = header("Skill hub", "#/home");
    h += '<div class="card hero"><h2>You have mastered ' + mast + " of " + A.length + " skills</h2>" + bar(A.length ? mast / A.length : 0) + '<div class="muted">' + deep + " skills have solid or deep practice in the app</div></div>";
    h += '<div class="grid2">';
    [["#/r6/gym", "🏋️", "Skill Gym", dOk + " / " + DRILLS.length + " drills"], ["#/r6/daily", "⚡", "Daily 5", "Mixed drills, weak spots first"], ["#/r6/projects", "🏗️", "Real-world projects", pDone + " / " + PROJ.length + " done"], ["#/r6/audit", "🔬", "Skill audit", A.length + " skills, detailed"], ["#/r6/syllabus", "📚", "Full syllabus", "Everything in the app"], ["#/r5", "🌐", "Explore & update", "Live roadmap and projects"]]
      .forEach(function (t) { h += '<a class="card r6tile" href="' + t.at(0) + '"><span class="big">' + t.at(1) + "</span><b>" + esc(t.at(2)) + '</b><span class="muted">' + esc(t.at(3)) + "</span></a>"; });
    return h + "</div>";
  };

  var AF = { area: "all", st: "all", sort: "area" };
  V.audit = function () {
    var A = auditAll(); if (!A.length) return header("Skill audit", "#/r6") + '<div class="card err">The skill list comes from round5.js. Make sure round5.js is loaded before round6.js in index.html.</div>';
    var cnt = function (f) { return A.filter(f).length; };
    var h = header("Skill audit", "#/r6");
    h += '<div class="card"><div class="r6chips"><span class="r6c ok">Deep ' + cnt(function (a) { return a.rating === "Deep"; }) + '</span><span class="r6c ok2">Solid ' + cnt(function (a) { return a.rating === "Solid"; }) + '</span><span class="r6c half">Basic ' + cnt(function (a) { return a.rating === "Basic"; }) + '</span><span class="r6c no">Theory ' + cnt(function (a) { return a.rating === "Theory"; }) + '</span></div><div class="muted">Content depth per skill (0-100): lesson 25, runnable example 15, exercises up to 25, drills up to 15, applied practice (projects, cases, labs, notebooks) up to 20.</div><div class="r6chips">';
    ["Mastered", "Practising", "Learning", "Not started"].forEach(function (s) { h += '<span class="r6c">' + s + " " + cnt(function (a) { return a.status === s; }) + "</span>"; });
    h += "</div></div>";
    h += '<div class="grid3 r6f"><select id="fa"><option value="all">All areas</option>' + AREAS.map(function (a) { return '<option value="' + a.at(0) + '"' + (AF.area === a.at(0) ? " selected" : "") + ">" + esc(a.at(1)) + "</option>"; }).join("") + '</select><select id="fs">' + [["all", "Any status"], ["Not started", "Not started"], ["Learning", "Learning"], ["Practising", "Practising"], ["Mastered", "Mastered"], ["Theory", "Theory-only"]].map(function (o) { return '<option value="' + o.at(0) + '"' + (AF.st === o.at(0) ? " selected" : "") + ">" + o.at(1) + "</option>"; }).join("") + '</select><select id="fo">' + [["area", "By area"], ["weak", "Weakest first"], ["depth", "Least practice first"]].map(function (o) { return '<option value="' + o.at(0) + '"' + (AF.sort === o.at(0) ? " selected" : "") + ">" + o.at(1) + "</option>"; }).join("") + "</select></div>";
    var list = A.filter(function (a) { return (AF.area === "all" || a.sk.area === AF.area) && (AF.st === "all" || a.status === AF.st || (AF.st === "Theory" && a.rating === "Theory")); });
    if (AF.sort === "weak") list.sort(function (x, y) { return x.mastery - y.mastery; });
    if (AF.sort === "depth") list.sort(function (x, y) { return x.depth - y.depth; });
    h += '<div class="row"><button class="btn small ghost" id="csv">⬇ Download audit (CSV)</button><span class="muted">' + list.length + " skills shown</span></div>";
    var lastArea = "";
    list.forEach(function (a) {
      if (AF.sort === "area" && a.sk.area !== lastArea) { lastArea = a.sk.area; h += "<h3>" + esc(areaLabel(lastArea)) + "</h3>"; }
      h += '<a class="card r6sk" href="#/r6/skill/' + a.i + '"><div class="pline"><b>' + esc(a.sk.skill) + '</b><span class="r6c ' + RATE_CLS[a.rating] + '">' + a.rating + " " + a.depth + '</span></div><div class="muted">' + a.lessons.length + " lessons · " + a.exs.length + " exercises · " + a.drills.length + " drills · " + a.applied.length + " applied · " + a.status + "</div>" + bar(a.mastery) + "</a>";
    });
    return h;
  };
  V.audit.after = function () {
    if (!$("#fa")) return;
    $("#fa").onchange = function () { AF.area = this.value; render(); };
    $("#fs").onchange = function () { AF.st = this.value; render(); };
    $("#fo").onchange = function () { AF.sort = this.value; render(); };
    $("#csv").onclick = function () {
      var rows = [["Area", "Skill", "Depth score", "Depth rating", "Lessons", "Runnable examples", "Exercises", "Drills", "Applied practice", "Lessons learned", "Exercises solved", "Drills passed", "Mastery %", "Status", "Lesson titles", "Applied practice items"]];
      auditAll().forEach(function (a) { rows.push([areaLabel(a.sk.area).split(" ").slice(1).join(" "), a.sk.skill, a.depth, a.rating, a.lessons.length, a.examples.length, a.exs.length, a.drills.length, a.applied.length, a.lDone, a.xDone, a.dDone, Math.round(a.mastery * 100), a.status, a.lessons.map(function (id) { return TBY[id].at(1); }).join("; "), a.applied.map(function (x) { return x.where + ": " + x.name; }).join("; ")]); });
      var csv = rows.map(function (r) { return r.map(function (v) { v = String(v); return v.indexOf(",") >= 0 || v.indexOf('"') >= 0 ? '"' + v.split('"').join('""') + '"' : v; }).join(","); }).join("\n");
      var el = document.createElement("a"); el.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); el.download = "skill_audit.csv"; document.body.appendChild(el); el.click(); el.remove(); toast("Audit downloaded");
    };
  };
  V.skill = function (i) {
    var sk = skillsList().at(+i); if (!sk) return header("Not found", "#/r6/audit");
    var a = auditSkill(sk), S = app(), h = header(sk.skill, "#/r6/audit");
    h += '<div class="card hero"><div class="pline"><span>' + esc(areaLabel(sk.area)) + '</span><span class="r6c ' + RATE_CLS[a.rating] + '">' + a.rating + " " + a.depth + "/100</span></div><h2>" + a.status + " · " + Math.round(a.mastery * 100) + "%</h2>" + bar(a.mastery) + (a.next ? '<a class="btn" href="' + a.next.h + '">▶ Next: ' + esc(a.next.t.length > 46 ? a.next.t.slice(0, 46) + "…" : a.next.t) + "</a>" : "<p>🎉 Everything for this skill is done.</p>") + "</div>";
    h += '<div class="card"><h3>📘 Lessons (' + a.lDone + "/" + a.lessons.length + ")</h3>" + a.lessons.map(function (id) { var t = TBY[id], lang = t.at(5); return '<a class="r6row" href="#/topic/' + id + '">' + (S.learned[id] ? "✅" : "⬜") + " " + esc(t.at(1)) + (lang === "sql" || lang === "python" ? ' <span class="tag">▶ runnable</span>' : lang ? ' <span class="tag">' + esc(lang) + "</span>" : "") + "</a>"; }).join("") + "</div>";
    h += '<div class="card"><h3>✏️ Exercises (' + a.xDone + "/" + a.exs.length + ")</h3>" + (a.exs.length ? a.exs.map(function (e) { return '<a class="r6row" href="#/ex/' + e.kind + "/" + e.id + '">' + (S.ex[e.k] ? "✅" : "⬜") + ' <span class="tag">' + KIND[e.kind] + "</span> " + esc(e.q) + "</a>"; }).join("") : '<p class="muted">No coding exercise - this skill is practised through drills, cases or real tools.</p>') + "</div>";
    h += '<div class="card"><h3>🏋️ Drills (' + a.dDone + "/" + a.drills.length + ")</h3>" + (a.drills.length ? a.drills.map(function (d) { var r = R.drills[d.id]; return '<a class="r6row" href="#/r6/drill/' + d.id + '">' + (r && r.ok ? "✅" : r ? "🔁" : "⬜") + " " + esc(d.q) + "</a>"; }).join("") : '<p class="muted">No drill yet.</p>') + "</div>";
    h += '<div class="card"><h3>🏗️ Applied practice (' + a.applied.length + ")</h3>" + (a.applied.length ? a.applied.map(function (x) { return '<a class="r6row" href="' + (x.href || (x.where === "DAX labs" ? "#/r4/labs" : x.where === "Notebook" || x.where === "SQL snippets" ? "#/r4" : "#/r3")) + '"><span class="tag">' + esc(x.where) + "</span> " + esc(x.name) + "</a>"; }).join("") : '<p class="muted">Not used in a project yet.</p>') + "</div>";
    if (a.rating === "Theory" || a.rating === "Basic") h += '<div class="card tip"><b>Practise outside the app:</b> ' + esc(REAL_TOOL[sk.area] || "Apply it in a portfolio project with a public dataset.") + "</div>";
    return h;
  };

  /* ---------- syllabus ---------- */
  V.syllabus = function () {
    var S = app(), n = function (x) { return typeof x === "undefined" ? 0 : x.length; };
    var runnable = TOPICS.filter(function (t) { return t.at(5) === "sql" || t.at(5) === "python"; }).length;
    var stats = [["Skills audited", skillsList().length], ["Lessons", TOPICS.length], ["Runnable examples", runnable], ["SQL exercises", n(typeof SQL_EX === "undefined" ? undefined : SQL_EX)], ["Python exercises", n(typeof PY_EX === "undefined" ? undefined : PY_EX)], ["Excel exercises", n(typeof XL_EX === "undefined" ? undefined : XL_EX)], ["Quiz questions", n(typeof QUIZ === "undefined" ? undefined : QUIZ)], ["Interview questions", n(typeof INTERVIEW === "undefined" ? undefined : INTERVIEW)], ["Skill Gym drills", DRILLS.length], ["Real-world projects", PROJ.length], ["Case studies", 6], ["Guided projects (Level up)", 3], ["DAX labs", 14], ["BI puzzles", 24], ["Notebook templates", 5], ["SQL snippets", 12], ["Learning tracks", 6], ["Badges", 21], ["90-day plan days", 90]];
    var h = header("Full syllabus", "#/r6") + '<div class="card"><div class="r6stats">' + stats.map(function (s) { return '<div><b>' + s.at(1) + "</b><span>" + esc(s.at(0)) + "</span></div>"; }).join("") + '</div></div><input id="sq" class="search" placeholder="Search all ' + TOPICS.length + ' lessons…">';
    AREAS.forEach(function (a) {
      var ts = TOPICS.filter(function (t) { return areaOf(t.at(0)) === a.at(0); }); if (!ts.length) return;
      var done = ts.filter(function (t) { return S.learned[t.at(0)]; }).length;
      h += '<details class="card r6area"><summary><span class="pline"><span>' + esc(a.at(2) + " " + a.at(1)) + '</span><span class="muted">' + done + "/" + ts.length + "</span></span></summary>";
      ts.forEach(function (t) { var ex = EXALL.filter(function (e) { return e.topic === t.at(0); }).length, lang = t.at(5); h += '<a class="r6row r6les" data-s="' + esc((t.at(1) + " " + t.at(2)).toLowerCase()) + '" href="#/topic/' + t.at(0) + '">' + (S.learned[t.at(0)] ? "✅" : "⬜") + " " + esc(t.at(1)) + (lang === "sql" || lang === "python" ? ' <span class="tag">▶</span>' : "") + (ex ? ' <span class="tag">✏️ ' + ex + "</span>" : "") + "</a>"; });
      h += "</details>";
    });
    return h + '<div class="card muted">▶ = runnable example · ✏️ = number of checked exercises. Use the Skill audit for the skill-by-skill view.</div>';
  };
  V.syllabus.after = function () {
    $("#sq").addEventListener("input", function () {
      var q = this.value.trim().toLowerCase();
      all(".r6area").forEach(function (d) { var any = false; d.querySelectorAll(".r6les").forEach(function (r) { var hit = !q || r.getAttribute("data-s").indexOf(q) >= 0; r.style.display = hit ? "" : "none"; if (hit) any = true; }); d.style.display = any ? "" : "none"; if (q) d.open = any; });
    });
  };

  /* ---------- real-world projects ---------- */
  function pst(p) { return R.proj[p.id] = R.proj[p.id] || { step: 0, done: false }; }
  V.projects = function () {
    var h = header("Real-world projects", "#/r6") + '<div class="card muted">Business problems a data analyst gets at work. Each SQL step is checked on the BrightMart data and unlocks the real insight. Finish with a written recommendation, then copy the README template for your GitHub portfolio.</div>';
    PROJ.forEach(function (p) { var s = R.proj[p.id] || { step: 0 }; h += '<a class="card arow" href="#/r6/project/' + p.id + '"><span class="big">' + p.icon + '</span><div><b>' + esc(p.t) + '</b><div class="muted">' + (s.done ? "✅ Complete" : Math.min(s.step || 0, p.steps.length) + " of " + p.steps.length + " steps") + " · " + p.tags.map(function (t) { return TBY[t] ? TBY[t].at(1) : t; }).slice(0, 3).map(esc).join(", ") + "</div>" + bar(s.done ? 1 : (s.step || 0) / p.steps.length) + "</div></a>"; });
    return h;
  };
  V.project = function (id) {
    var p = PROJ.filter(function (x) { return x.id === id; }).at(0); if (!p) return header("Not found", "#/r6/projects");
    var s = pst(p), h = header(p.t, "#/r6/projects");
    h += '<div class="card hero"><p><b>Brief:</b> ' + esc(p.brief) + "</p><p><b>Deliverable:</b> " + esc(p.deliver) + "</p>" + bar(s.done ? 1 : s.step / p.steps.length) + "</div>";
    h += '<details class="card"><summary>Tables you can use</summary><pre class="pre">customers(customer_id, customer_name, segment, region, city, signup_date)\nproducts(product_id, product_name, category, unit_price, unit_cost)\norders(order_id, customer_id, order_date, channel, status)\norder_items(order_id, product_id, quantity, discount)\nab_test(user_id, grp, converted)\nsales  (view: one row per order line with revenue, cost, profit, region, category, segment...)</pre></details>';
    p.steps.forEach(function (st, k) {
      if (k < s.step) { h += '<details class="card"><summary>✅ Step ' + (k + 1) + ": " + esc(st.at(0)) + '</summary><p class="good">' + esc(st.at(3)) + "</p>" + (st.at(1) ? '<pre class="pre">' + esc(st.at(1)) + "</pre>" : "") + "</details>"; return; }
      if (k > s.step) return;
      h += '<div class="card"><h3>Step ' + (k + 1) + " of " + p.steps.length + "</h3><p><b>" + esc(st.at(0)) + "</b></p>";
      if (st.at(1)) h += codeBox(localStorage.getItem("r6d-" + p.id + "-" + k) || "SELECT ", 6) + '<div class="row"><button class="btn" id="prun">▶ Run</button><button class="btn ok" id="pchk">✓ Check</button><button class="btn ghost" id="phint">💡 Hint</button><button class="btn ghost" id="psol">Solution</button></div><div id="out"></div><div id="pbox"></div>';
      else h += '<textarea id="code" class="code" rows="6" placeholder="Your recommendation…">' + esc(R.notes[p.id] || "") + '</textarea><button class="btn wide ok" id="pfin">Compare with the model answer and finish</button>';
      h += "</div>";
    });
    if (s.done) h += '<div class="card tip"><h3>Model answer</h3><p>' + esc(p.steps.at(-1).at(3)) + '</p></div><div class="card"><h3>📄 Portfolio README</h3><pre class="pre" id="readme">' + esc(readme(p)) + '</pre><div class="row"><button class="btn small" id="cpy">Copy README</button><button class="btn small ghost" id="prst">Restart project</button></div></div>';
    return h;
  };
  function readme(p) {
    return "# " + p.t + "\n\n## Business question\n" + p.brief + "\n\n## Data\nBrightMart retail sample (customers, products, orders, order_items): 6,000 orders, 2024-2025.\n\n## Approach\n" + p.steps.filter(function (s) { return s.at(1); }).map(function (s, i) { return (i + 1) + ". " + s.at(0); }).join("\n") + "\n\n## Key findings\n" + p.steps.filter(function (s) { return s.at(1); }).map(function (s) { return "- " + s.at(3); }).join("\n") + "\n\n## Recommendation\n" + (R.notes[p.id] || p.steps.at(-1).at(3).replace("Model answer: ", "")) + "\n\n## Tools\nSQL (SQLite). Rebuild the visuals in Power BI, Tableau or Python for your portfolio.\n";
  }
  V.project.after = function (id) {
    var p = PROJ.filter(function (x) { return x.id === id; }).at(0); if (!p) return;
    var s = pst(p), st = p.steps.at(s.step), out = $("#out");
    var c = $("#cpy"); if (c) c.onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText($("#readme").textContent).then(function () { toast("README copied"); }); };
    var rs = $("#prst"); if (rs) rs.onclick = function () { R.proj[p.id] = { step: 0, done: false }; save(); render(); };
    var fin = $("#pfin"); if (fin) { fin.onclick = function () { R.notes[p.id] = $("#code").value.trim(); s.step = p.steps.length; s.done = true; save(); confetti(); render(true); }; return; }
    if (!st || s.done || !$("#pchk")) return;
    $("#code").addEventListener("input", function () { localStorage.setItem("r6d-" + p.id + "-" + s.step, this.value); });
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

  /* ---------- Skill Gym ---------- */
  var GF = "all";
  V.gym = function () {
    var areas = {}; DRILLS.forEach(function (d) { areas[areaOf(d.topic)] = 1; });
    var list = DRILLS.filter(function (d) { return GF === "all" || areaOf(d.topic) === GF; }), ok = list.filter(function (d) { return R.drills[d.id] && R.drills[d.id].ok; }).length;
    var h = header("Skill Gym", "#/r6") + '<div class="card muted">Interactive drills: build code from pieces, put steps in order, predict output, fill blanks, match pairs and fix real bugs (checked on live data).</div><a class="btn wide" href="#/r6/daily">⚡ Start Daily 5 (weak spots first)</a>';
    h += '<select id="gf"><option value="all">All areas (' + DRILLS.length + ")</option>" + Object.keys(areas).map(function (a) { return '<option value="' + a + '"' + (GF === a ? " selected" : "") + ">" + esc(areaLabel(a)) + "</option>"; }).join("") + "</select>";
    h += '<div class="muted">' + ok + " of " + list.length + " passed</div>" + bar(list.length ? ok / list.length : 0);
    list.forEach(function (d) { var r = R.drills[d.id]; h += '<a class="card trow" href="#/r6/drill/' + d.id + '"><span class="num' + (r && r.ok ? " done" : r ? " tried" : "") + '">' + (r && r.ok ? "✓" : r ? "↻" : "•") + '</span><div>' + esc(d.q) + '<div class="muted">' + DTYPE[d.t] + " · " + esc(TBY[d.topic] ? TBY[d.topic].at(1) : d.topic) + "</div></div></a>"; });
    return h;
  };
  V.gym.after = function () { $("#gf").onchange = function () { GF = this.value; render(); }; };

  var DAILY = null;
  V.daily = function () {
    if (!DAILY || DAILY.done) {
      var scored = DRILLS.map(function (d) { var r = R.drills[d.id]; var pr = !r ? 2 : !r.ok ? 3 : 1 - Math.min(1, (Date.now() - (r.at || 0)) / (7 * 864e5)); return { d: d, p: pr + Math.random() * 0.5 }; });
      scored.sort(function (x, y) { return y.p - x.p; });
      DAILY = { ids: scored.slice(0, 5).map(function (x) { return x.d.id; }), i: 0, ok: 0, done: false };
    }
    if (DAILY.i >= DAILY.ids.length) {
      DAILY.done = true; var good = DAILY.ok; if (good >= 4) setTimeout(confetti, 100);
      return header("Daily 5", "#/r6/gym") + '<div class="card hero center"><h2>' + good + " / 5 correct</h2><p>" + (good === 5 ? "Perfect! 🎉" : "Missed drills come back first next time.") + '</p><a class="btn" href="#/r6/daily">Another 5</a></div>';
    }
    return drillHTML(DRILLS.filter(function (d) { return d.id === DAILY.ids.at(DAILY.i); }).at(0), "Daily 5 · " + (DAILY.i + 1) + " of 5", "#/r6/gym");
  };
  V.daily.after = function () { if (DAILY && !DAILY.done) bindDrill(DRILLS.filter(function (d) { return d.id === DAILY.ids.at(DAILY.i); }).at(0), true); };
  V.drill = function (id) { var d = DRILLS.filter(function (x) { return x.id === id; }).at(0); if (!d) return header("Not found", "#/r6/gym"); var i = DRILLS.indexOf(d); return drillHTML(d, "Drill " + (i + 1) + " of " + DRILLS.length, "#/r6/gym"); };
  V.drill.after = function (id) { var d = DRILLS.filter(function (x) { return x.id === id; }).at(0); if (d) bindDrill(d, false); };

  var DS = null;
  function drillHTML(d, title, back) {
    DS = { d: d, picked: [], pool: [], fill: [], match: {}, sel: null, miss: 0, answered: false };
    var h = header(title, back) + '<div class="card"><span class="tag">' + DTYPE[d.t] + '</span> <span class="tag">' + esc(TBY[d.topic] ? TBY[d.topic].at(1) : d.topic) + '</span><h2 class="q">' + esc(d.q) + "</h2>";
    if (d.code && d.t !== "sqlfix") h += '<pre class="pre">' + esc(d.code) + "</pre>";
    if (d.t === "parsons" || d.t === "order") {
      var idx = d.items.map(function (x, i) { return i; }), sh = shuffle(idx), tries = 0;
      while (sh.every(function (v, i) { return v === i; }) && tries++ < 5) sh = shuffle(idx);
      DS.pool = sh;
      h += '<div class="muted">Tap the pieces in the right order. Tap a placed piece to send it back.</div><div class="r6ans" id="ans"></div><div class="r6pool" id="pool"></div>';
    }
    if (d.t === "choice") h += d.opts.map(function (o, k) { return '<button class="opt" data-k="' + k + '">' + esc(o) + "</button>"; }).join("");
    if (d.t === "fill") { DS.fill = d.ans.map(function () { return null; }); h += '<pre class="pre r6tpl" id="tpl"></pre><div class="muted">Tap a chip to fill the next blank; tap a filled blank to clear it.</div><div class="r6pool" id="chips">' + shuffle(d.chips).map(function (c) { return '<button type="button" class="r6chip" data-c="' + esc(c) + '">' + esc(c) + "</button>"; }).join("") + "</div>"; }
    if (d.t === "match") { DS.right = shuffle(d.pairs.map(function (p, i) { return i; })); h += '<div class="muted">Tap an item on the left, then its partner on the right.</div><div class="r6match"><div id="ml"></div><div id="mr"></div></div>'; }
    if (d.t === "sqlfix") h += codeBox(d.code, 6) + '<div class="row"><button class="btn" id="drun">▶ Run</button></div><div id="dout"></div>';
    if (d.t !== "choice" && d.t !== "match") h += '<div class="row"><button class="btn ok" id="dchk">✓ Check</button>' + (d.t !== "sqlfix" ? '<button class="btn ghost" id="dreset">↺ Reset</button>' : '<button class="btn ghost" id="dsol">Show fix</button>') + "</div>";
    return h + '<div id="dfb"></div></div>';
  }
  function finish(d, ok, daily) {
    if (DS.answered) return; DS.answered = true;
    var prev = R.drills[d.id] || { tries: 0 }; R.drills[d.id] = { ok: ok, tries: prev.tries + 1, at: Date.now() }; save();
    if (daily && ok) DAILY.ok++;
    var nextBtn = daily ? '<button class="btn wide" id="dnext">Next ›</button>' : '<div class="row spread"><a class="btn small ghost" href="#/r6/gym">‹ Gym</a>' + (nextDrill(d) ? '<a class="btn small" href="#/r6/drill/' + nextDrill(d).id + '">Next drill ›</a>' : "") + "</div>";
    $("#dfb").innerHTML = '<div class="' + (ok ? "good" : "err") + '">' + (ok ? "Correct! " : "Not quite. ") + esc(d.why || "") + "</div>" + nextBtn;
    if (ok && !daily) confetti();
    var nb = $("#dnext"); if (nb) nb.onclick = function () { DAILY.i++; render(); };
  }
  function nextDrill(d) { var i = DRILLS.indexOf(d); return DRILLS.at(i + 1) || null; }
  function bindDrill(d, daily) {
    if (d.t === "parsons" || d.t === "order") {
      var draw = function () {
        $("#ans").innerHTML = DS.picked.map(function (i, k) { return '<button type="button" class="r6piece on" data-k="' + k + '">' + esc(d.items.at(i)) + "</button>"; }).join("") || '<span class="muted">Your answer appears here</span>';
        $("#pool").innerHTML = DS.pool.map(function (i) { return '<button type="button" class="r6piece" data-i="' + i + '">' + esc(d.items.at(i)) + "</button>"; }).join("");
        all("#pool .r6piece").forEach(function (b) { b.onclick = function () { if (DS.answered) return; var i = +b.getAttribute("data-i"); DS.pool = DS.pool.filter(function (x) { return x !== i; }); DS.picked.push(i); draw(); }; });
        all("#ans .r6piece").forEach(function (b) { b.onclick = function () { if (DS.answered) return; var k = +b.getAttribute("data-k"), i = DS.picked.at(k); DS.picked.splice(k, 1); DS.pool.push(i); draw(); }; });
      };
      draw();
      $("#dchk").onclick = function () { if (DS.pool.length) { toast("Place every piece first"); return; } var ok = DS.picked.every(function (v, i) { return v === i; }); if (!ok) { all("#ans .r6piece").forEach(function (b, k) { b.classList.add(DS.picked.at(k) === k ? "right" : "wrong"); }); } else all("#ans .r6piece").forEach(function (b) { b.classList.add("right"); }); finish(d, ok, daily); };
      $("#dreset").onclick = function () { if (DS.answered) return; DS.pool = shuffle(d.items.map(function (x, i) { return i; })); DS.picked = []; draw(); };
    }
    if (d.t === "choice") all(".opt").forEach(function (b) { b.onclick = function () { if (DS.answered) return; var k = +b.getAttribute("data-k"), ok = k === d.ans; all(".opt").at(d.ans).classList.add("right"); if (!ok) b.classList.add("wrong"); finish(d, ok, daily); }; });
    if (d.t === "fill") {
      var drawT = function () {
        var parts = d.tpl.split("___"), h = "";
        parts.forEach(function (p, i) { h += esc(p); if (i < parts.length - 1) h += '<button type="button" class="r6blank' + (DS.fill.at(i) ? " set" : "") + '" data-b="' + i + '">' + esc(DS.fill.at(i) || "____") + "</button>"; });
        $("#tpl").innerHTML = h;
        all(".r6blank").forEach(function (b) { b.onclick = function () { if (DS.answered) return; DS.fill.splice(+b.getAttribute("data-b"), 1, null); drawT(); }; });
      };
      drawT();
      all(".r6chip").forEach(function (c) { c.onclick = function () { if (DS.answered) return; var i = DS.fill.indexOf(null); if (i < 0) { toast("All blanks are filled - tap one to clear it"); return; } DS.fill.splice(i, 1, c.getAttribute("data-c")); drawT(); }; });
      $("#dchk").onclick = function () { if (DS.fill.indexOf(null) >= 0) { toast("Fill every blank first"); return; } var ok = DS.fill.every(function (v, i) { return v === d.ans.at(i); }); all(".r6blank").forEach(function (b, i) { b.classList.add(DS.fill.at(i) === d.ans.at(i) ? "right" : "wrong"); }); if (!ok) d.why = "Answer: " + d.ans.join(", ") + ". " + (d.why || "").replace(/^Answer: .*?\. /, ""); finish(d, ok, daily); };
      $("#dreset").onclick = function () { if (DS.answered) return; DS.fill = d.ans.map(function () { return null; }); drawT(); };
    }
    if (d.t === "match") {
      var drawM = function () {
        $("#ml").innerHTML = d.pairs.map(function (p, i) { var done = DS.match.hasOwnProperty(i); return '<button type="button" class="r6m' + (done ? " right" : DS.sel === i ? " sel" : "") + '" data-l="' + i + '">' + esc(p.at(0)) + "</button>"; }).join("");
        $("#mr").innerHTML = DS.right.map(function (i) { var done = Object.keys(DS.match).some(function (k) { return DS.match[k] === i; }); return '<button type="button" class="r6m' + (done ? " right" : "") + '" data-r="' + i + '">' + esc(d.pairs.at(i).at(1)) + "</button>"; }).join("");
        all("[data-l]").forEach(function (b) { b.onclick = function () { var i = +b.getAttribute("data-l"); if (DS.match.hasOwnProperty(i) || DS.answered) return; DS.sel = i; drawM(); }; });
        all("[data-r]").forEach(function (b) { b.onclick = function () {
          if (DS.sel === null || DS.answered) { toast("Tap a left item first"); return; }
          var r = +b.getAttribute("data-r");
          if (r === DS.sel) { DS.match[DS.sel] = r; DS.sel = null; drawM(); if (Object.keys(DS.match).length === d.pairs.length) { d.why = DS.miss ? DS.miss + " wrong attempt(s) - aim for zero next time." : "All matched first time."; finish(d, DS.miss <= 1, daily); } }
          else { DS.miss++; b.classList.add("wrong"); setTimeout(function () { b.classList.remove("wrong"); }, 500); }
        }; });
      };
      drawM();
    }
    if (d.t === "sqlfix") {
      var out = $("#dout");
      $("#drun").onclick = function () { getDB().then(function (db) { try { out.innerHTML = tableHTML(runSQL(db, $("#code").value)); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; } }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; }); };
      $("#dsol").onclick = function () { out.innerHTML = '<div class="card tip"><pre class="pre">' + esc(d.sol) + "</pre></div>"; };
      $("#dchk").onclick = function () {
        getDB().then(function (db) {
          var mine; try { mine = runSQL(db, $("#code").value); } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; return; }
          var exp = runSQL(db, d.sol), ok = normRows(mine, d.ord) === normRows(exp, d.ord);
          out.innerHTML = tableHTML(mine);
          if (!ok && !daily) { $("#dfb").innerHTML = '<div class="err">Not yet. ' + esc(whyRows(mine, exp, d.ord)) + "</div>"; var p = R.drills[d.id] || { tries: 0 }; R.drills[d.id] = { ok: false, tries: p.tries + 1, at: Date.now() }; save(); return; }
          finish(d, ok, daily);
        }).catch(function (e) { out.innerHTML = '<div class="err">' + esc(e.message) + "</div>"; });
      };
    }
  }

  /* ============================================================ ROUTER, HOME CARD, STYLES */
    /* ============================================================ ROUTER, HOME CARD, STYLES */
  function current() { var h = location.hash || ""; if (h.indexOf("#/r6") !== 0) return null; var p = h.split("?").shift().replace(/^#\/r6\/?/, "").split("/"); return { name: p.shift() || "hub", a: p.shift() }; }
  function render(keep) {
    var c = current(); if (!c) return;
    var v = V.hasOwnProperty(c.name) ? V[c.name] : V.hub, y = window.scrollY;
    main.classList.remove("r10on");
    main.innerHTML = v.call(null, c.a);
    if (v.after) v.after.call(null, c.a);
    window.scrollTo(0, keep ? y : 0);
  }
  var css = document.createElement("style");
  css.textContent = ".r6tile{display:flex;flex-direction:column;gap:2px;margin:0}.r6tile .big{font-size:1.6rem}" +
    ".r6chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.r6c{border-radius:10px;padding:2px 9px;font-size:.78rem;font-weight:700;background:var(--line);color:var(--text);white-space:nowrap}.r6c.ok{background:#16A34A;color:#fff}.r6c.ok2{background:#0E9F8E;color:#fff}.r6c.half{background:#F28C28;color:#fff}.r6c.no{background:#DC2626;color:#fff}" +
    ".r6f select{width:100%;padding:9px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--text)}.r6sk{padding:11px 14px}.r6row{display:block;padding:8px 0;border-bottom:1px solid var(--line);color:var(--text);font-size:.92rem}" +
    ".r6stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.r6stats div{text-align:center;background:var(--code);border-radius:10px;padding:8px 4px}.r6stats b{display:block;font-size:1.2rem;color:var(--brand)}.r6stats span{font-size:.72rem;color:var(--muted)}" +
    ".r6ans{min-height:52px;border:2px dashed var(--line);border-radius:10px;padding:6px;margin:8px 0;display:flex;flex-direction:column;gap:6px}.r6pool{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}" +
    ".r6piece{text-align:left;font:.8rem ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;padding:9px 10px;border-radius:8px;border:1px solid var(--line);background:var(--code);color:var(--text);cursor:pointer;width:100%}.r6piece.on{border-color:var(--brand)}.r6piece.right{background:#16A34A;color:#fff}.r6piece.wrong{background:#DC2626;color:#fff}" +
    ".r6chip{font:600 .85rem ui-monospace,Menlo,monospace;padding:8px 12px;border-radius:8px;border:1px solid var(--brand);background:transparent;color:var(--brand);cursor:pointer}" +
    ".r6tpl{line-height:2.1}.r6blank{font:600 .85rem ui-monospace,Menlo,monospace;padding:2px 8px;border-radius:6px;border:1px dashed var(--brand2);background:transparent;color:var(--brand2);cursor:pointer}.r6blank.set{border-style:solid;color:var(--text)}.r6blank.right{background:#16A34A;color:#fff;border-color:#16A34A}.r6blank.wrong{background:#DC2626;color:#fff;border-color:#DC2626}" +
    ".r6match{display:grid;grid-template-columns:1fr 1fr;gap:8px}.r6match>div{display:flex;flex-direction:column;gap:6px}.r6m{text-align:left;padding:10px;border-radius:9px;border:1.5px solid var(--line);background:transparent;color:var(--text);font-size:.85rem;min-height:44px;cursor:pointer}.r6m.sel{border-color:var(--brand2);background:rgba(242,140,40,.15)}.r6m.right{background:#16A34A;border-color:#16A34A;color:#fff}.r6m.wrong{background:#DC2626;border-color:#DC2626;color:#fff}";
  document.head.appendChild(css);
  window.addEventListener("hashchange", function () { render(); });
  if (current()) render();
})();
