/* engine.js - BrightMart practice data + Excel formula engine (no internet needed) */
(function (G) {
  "use strict";

  /* ---------- seeded random numbers: everyone gets the same data ---------- */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pickW(r, items, w) {
    var x = r() * w.reduce(function (a, b) { return a + b; }, 0);
    for (var i = 0; i < items.length; i++) { x -= w[i]; if (x < 0) return items[i]; }
    return items[items.length - 1];
  }
  function pad(n, w) { n = String(n); while (n.length < w) n = "0" + n; return n; }
  function iso(d) { return d.toISOString().slice(0, 10); }

  function makeData() {
    var r = rng(42);
    var REG = { North: ["Northville", "Pine Ridge", "Frostford"], South: ["Southport", "Sunvale", "Palm Bay"],
      East: ["Eastbrook", "Riverton", "Harbor City"], West: ["Westfield", "Canyon Falls", "Redwood"] };
    var FIRST = ["Alex", "Sam", "Jordan", "Taylor", "Casey", "Riley", "Morgan", "Jamie", "Avery", "Quinn", "Drew", "Robin", "Charlie", "Skyler", "Parker", "Reese"];
    var LAST = ["Smith", "Lee", "Patel", "Garcia", "Kim", "Brown", "Singh", "Chen", "Lopez", "Khan", "Silva", "Novak", "Okafor", "Rossi", "Mensah", "Costa"];
    var CATS = [["Electronics", 80, 900, ["Headphones", "Monitor", "Keyboard", "Webcam", "Speaker", "Tablet", "Smartwatch", "Router", "Charger", "Mouse"]],
      ["Furniture", 60, 700, ["Desk", "Office Chair", "Bookshelf", "Lamp", "Filing Cabinet", "Side Table", "Sofa", "Stool", "Coat Rack", "Cabinet"]],
      ["Office Supplies", 3, 60, ["Notebook", "Pens (10)", "Stapler", "Paper (500)", "Folder", "Marker Set", "Sticky Notes", "Calculator", "Scissors", "Tape"]],
      ["Clothing", 15, 150, ["T-Shirt", "Jacket", "Jeans", "Sneakers", "Cap", "Sweater", "Socks (3)", "Scarf", "Backpack", "Raincoat"]]];
    var customers = [], products = [], orders = [], items = [], i, j;
    var base = Date.UTC(2023, 0, 1);
    for (i = 1; i <= 1000; i++) {
      var reg = pickW(r, ["North", "South", "East", "West"], [30, 25, 25, 20]);
      customers.push(["C" + pad(i, 4), FIRST[Math.floor(r() * FIRST.length)] + " " + LAST[Math.floor(r() * LAST.length)],
        pickW(r, ["Consumer", "Small Business", "Corporate"], [60, 25, 15]), reg, REG[reg][Math.floor(r() * 3)],
        iso(new Date(base + Math.floor(r() * 900) * 864e5))]);
    }
    var pid = 1;
    CATS.forEach(function (c) {
      c[3].forEach(function (nm) {
        var price = Math.round((c[1] + r() * (c[2] - c[1])) * 100) / 100;
        products.push(["P" + pad(pid++, 3), nm, c[0], price, Math.round(price * (0.45 + r() * 0.3) * 100) / 100]);
      });
    });
    var days = [], w = [], d0 = Date.UTC(2024, 0, 1);
    for (i = 0; i < 731; i++) {
      var dt = new Date(d0 + i * 864e5), m = dt.getUTCMonth();
      days.push(iso(dt)); w.push((m >= 10 ? 1.8 : 1) * (dt.getUTCFullYear() === 2025 ? 1.15 : 1));
    }
    var od = [];
    for (i = 0; i < 6000; i++) od.push(pickW(r, days, w));
    od.sort();
    var catW = { "Electronics": 3, "Furniture": 1.5, "Office Supplies": 3.5, "Clothing": 2 };
    var pw = products.map(function (p) { return catW[p[2]]; });
    for (i = 0; i < 6000; i++) {
      var oid = "O" + pad(i + 1, 5);
      orders.push([oid, "C" + pad(1 + Math.floor(r() * 1000), 4), od[i], pickW(r, ["Online", "Store"], [62, 38]),
        pickW(r, ["Completed", "Returned", "Cancelled"], [88, 7, 5])]);
      var n = 1 + Math.floor(r() * 4), used = {};
      for (j = 0; j < n; j++) {
        var p = pickW(r, products, pw);
        if (used[p[0]]) continue;
        used[p[0]] = 1;
        items.push([oid, p[0], 1 + Math.floor(r() * 5), [0, 0, 0, 0.05, 0.1, 0.2][Math.floor(r() * 6)]]);
      }
    }
    var ab = [];
    for (i = 1; i <= 10000; i++) {
      var g = r() < 0.5 ? "A" : "B";
      ab.push(["U" + pad(i, 5), g, r() < (g === "A" ? 0.1 : 0.115) ? 1 : 0]);
    }
    return { customers: customers, products: products, orders: orders, items: items, ab: ab };
  }

  var SCHEMA = [
    "CREATE TABLE customers(customer_id TEXT PRIMARY KEY, customer_name TEXT, segment TEXT, region TEXT, city TEXT, signup_date TEXT);",
    "CREATE TABLE products(product_id TEXT PRIMARY KEY, product_name TEXT, category TEXT, unit_price REAL, unit_cost REAL);",
    "CREATE TABLE orders(order_id TEXT PRIMARY KEY, customer_id TEXT, order_date TEXT, channel TEXT, status TEXT);",
    "CREATE TABLE order_items(order_id TEXT, product_id TEXT, quantity INTEGER, discount REAL);",
    "CREATE TABLE ab_test(user_id TEXT, grp TEXT, converted INTEGER);",
    "CREATE VIEW sales AS SELECT o.order_id, o.order_date, o.customer_id, c.segment, c.region, c.city, o.channel, o.status," +
    " p.product_id, p.product_name, p.category, oi.quantity, p.unit_price, oi.discount," +
    " ROUND(oi.quantity*p.unit_price*(1-oi.discount),2) AS revenue, ROUND(oi.quantity*p.unit_cost,2) AS cost," +
    " ROUND(oi.quantity*p.unit_price*(1-oi.discount)-oi.quantity*p.unit_cost,2) AS profit" +
    " FROM order_items oi JOIN orders o ON o.order_id=oi.order_id JOIN products p ON p.product_id=oi.product_id" +
    " JOIN customers c ON c.customer_id=o.customer_id;"
  ];

  /* Fill any SQLite-like database (sql.js) with the data */
  function fillDB(db, data) {
    SCHEMA.forEach(function (s) { db.run(s); });
    function ins(t, rows) {
      if (!rows.length) return;
      var q = "INSERT INTO " + t + " VALUES (" + rows[0].map(function () { return "?"; }).join(",") + ")";
      var st = db.prepare(q);
      db.run("BEGIN");
      rows.forEach(function (row) { st.run(row); });
      db.run("COMMIT");
      st.free();
    }
    ins("customers", data.customers); ins("products", data.products); ins("orders", data.orders);
    ins("order_items", data.items); ins("ab_test", data.ab);
  }

  /* ======================= Excel formula engine ======================= */
  var SHEET_HEAD = ["Order", "Region", "Category", "Units", "Price", "Revenue"];
  var SHEET = [[1, "North", "Electronics", 2, 300], [2, "South", "Furniture", 1, 450], [3, "North", "Office", 10, 12],
    [4, "East", "Electronics", 1, 300], [5, "North", "Furniture", 2, 450]].map(function (r) { return r.concat([r[3] * r[4]]); });

  function E(code) { return { err: code }; }
  function isErr(v) { return v && typeof v === "object" && v.err; }
  function colNum(s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64); return n; }
  function cell(c, r) { // 1-based
    if (r === 1) return SHEET_HEAD[c - 1] !== undefined ? SHEET_HEAD[c - 1] : null;
    var row = SHEET[r - 2];
    if (!row) return null;
    return row[c - 1] !== undefined ? row[c - 1] : null;
  }

  function tokenize(s) {
    var t = [], i = 0, m;
    var re = /^(\s+)|^("(?:[^"]|"")*")|^(\$?[A-Z]{1,2}\$?\d+(?::\$?[A-Z]{1,2}\$?\d+)?)(?![A-Z0-9(.])|^(\d+(?:\.\d+)?)|^([A-Z][A-Z0-9.]*)(?=\()|^(TRUE|FALSE)\b|^(<>|<=|>=|[-+*\/^&=<>(),%])/i;
    while (i < s.length) {
      m = re.exec(s.slice(i));
      if (!m) throw new Error("Cannot read the formula near: " + s.slice(i, i + 10));
      if (m[2]) t.push({ k: "str", v: m[2].slice(1, -1).replace(/""/g, '"') });
      else if (m[3]) t.push({ k: "ref", v: m[3].toUpperCase().replace(/\$/g, "") });
      else if (m[4]) t.push({ k: "num", v: parseFloat(m[4]) });
      else if (m[5]) t.push({ k: "fn", v: m[5].toUpperCase() });
      else if (m[6]) t.push({ k: "bool", v: m[6].toUpperCase() === "TRUE" });
      else if (m[7]) t.push({ k: "op", v: m[7] });
      i += m[0].length;
    }
    return t;
  }

  function parse(tokens) {
    var p = 0;
    function peek() { return tokens[p]; }
    function eat(v) { var t = tokens[p]; if (!t || (v && t.v !== v)) throw new Error("Expected " + (v || "more") + " in formula"); p++; return t; }
    function cmp() {
      var a = concat();
      while (peek() && /^(=|<>|<|>|<=|>=)$/.test(peek().v) && peek().k === "op") { var o = eat().v; a = { k: "bin", o: o, a: a, b: concat() }; }
      return a;
    }
    function concat() { var a = add(); while (peek() && peek().v === "&") { eat(); a = { k: "bin", o: "&", a: a, b: add() }; } return a; }
    function add() { var a = mul(); while (peek() && (peek().v === "+" || peek().v === "-") && peek().k === "op") { var o = eat().v; a = { k: "bin", o: o, a: a, b: mul() }; } return a; }
    function mul() { var a = pow(); while (peek() && (peek().v === "*" || peek().v === "/")) { var o = eat().v; a = { k: "bin", o: o, a: a, b: pow() }; } return a; }
    function pow() { var a = unary(); while (peek() && peek().v === "^") { eat(); a = { k: "bin", o: "^", a: a, b: unary() }; } return a; }
    function unary() {
      if (peek() && peek().k === "op" && (peek().v === "-" || peek().v === "+")) { var o = eat().v; var x = unary(); return o === "-" ? { k: "neg", a: x } : x; }
      var x2 = prim();
      if (peek() && peek().v === "%") { eat(); x2 = { k: "bin", o: "/", a: x2, b: { k: "num", v: 100 } }; }
      return x2;
    }
    function prim() {
      var t = eat();
      if (t.k === "num" || t.k === "str" || t.k === "bool" || t.k === "ref") return t;
      if (t.k === "fn") {
        eat("("); var args = [];
        if (peek() && peek().v !== ")") { args.push(cmp()); while (peek() && peek().v === ",") { eat(); args.push(cmp()); } }
        eat(")"); return { k: "call", f: t.v, args: args };
      }
      if (t.v === "(") { var e = cmp(); eat(")"); return e; }
      throw new Error("Unexpected '" + t.v + "' in formula");
    }
    var tree = cmp();
    if (p < tokens.length) throw new Error("Unexpected '" + tokens[p].v + "' in formula");
    return tree;
  }

  function refValue(ref) {
    var parts = ref.split(":"), a = /([A-Z]+)(\d+)/.exec(parts[0]);
    if (parts.length === 1) return cell(colNum(a[1]), +a[2]);
    var b = /([A-Z]+)(\d+)/.exec(parts[1]), out = [];
    for (var r = Math.min(+a[2], +b[2]); r <= Math.max(+a[2], +b[2]); r++) {
      var row = [];
      for (var c = Math.min(colNum(a[1]), colNum(b[1])); c <= Math.max(colNum(a[1]), colNum(b[1])); c++) row.push(cell(c, r));
      out.push(row);
    }
    return { range: out };
  }
  function flat(v) { if (v && v.range) return [].concat.apply([], v.range); return Array.isArray(v) ? v : [v]; }
  function scalar(v) { if (v && v.range) return v.range.length === 1 && v.range[0].length === 1 ? v.range[0][0] : E("#VALUE!"); return v; }
  function num(v) {
    v = scalar(v); if (isErr(v)) return v;
    if (typeof v === "number") return v; if (typeof v === "boolean") return v ? 1 : 0; if (v === null || v === "") return 0;
    var n = Number(v); return isNaN(n) ? E("#VALUE!") : n;
  }
  function txt(v) { v = scalar(v); if (isErr(v)) return v; if (v === null) return ""; if (typeof v === "boolean") return v ? "TRUE" : "FALSE"; return String(v); }
  function nums(args) { var out = []; args.forEach(function (a) { flat(a).forEach(function (x) { if (typeof x === "number") out.push(x); }); }); return out; }
  function firstErr(args) { for (var i = 0; i < args.length; i++) { var f = flat(args[i]); for (var j = 0; j < f.length; j++) if (isErr(f[j])) return f[j]; } return null; }
  function eq(a, b) { if (typeof a === "string" && typeof b === "string") return a.toLowerCase() === b.toLowerCase(); return a === b; }
  function crit(c) {
    c = scalar(c);
    if (typeof c === "number") return function (v) { return v === c; };
    var m = /^(<>|<=|>=|=|<|>)?(.*)$/.exec(String(c)), op = m[1] || "=", rhs = m[2], n = Number(rhs), isN = rhs !== "" && !isNaN(n);
    var wild = /[*?]/.test(rhs) ? new RegExp("^" + rhs.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i") : null;
    return function (v) {
      if (isN && typeof v === "number") return { "=": v === n, "<>": v !== n, "<": v < n, ">": v > n, "<=": v <= n, ">=": v >= n }[op];
      if (op === "=" || op === "<>") { var s = v === null ? "" : String(v), hit = wild ? wild.test(s) : s.toLowerCase() === rhs.toLowerCase(); return op === "=" ? hit : !hit; }
      return false;
    };
  }
  function multiCrit(args, start) { // returns mask over flattened first criteria range
    var n = flat(args[start]).length, mask = []; for (var i = 0; i < n; i++) mask.push(true);
    for (var k = start; k < args.length; k += 2) { var rg = flat(args[k]), f = crit(args[k + 1]); rg.forEach(function (v, i) { if (!f(v)) mask[i] = false; }); }
    return mask;
  }
  function round(x, d, mode) { var f = Math.pow(10, d), y = x * f; y = mode === "up" ? Math.sign(y) * Math.ceil(Math.abs(y) - 1e-9) : mode === "down" ? Math.sign(y) * Math.floor(Math.abs(y) + 1e-9) : Math.sign(y) * Math.round(Math.abs(y) + 1e-9); return y / f; }
  function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); var m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

  var FN = {
    SUM: function (a) { return firstErr(a) || sum(nums(a)); },
    AVERAGE: function (a) { var n = nums(a); return firstErr(a) || (n.length ? sum(n) / n.length : E("#DIV/0!")); },
    MEDIAN: function (a) { return median(nums(a)); },
    MIN: function (a) { var n = nums(a); return n.length ? Math.min.apply(null, n) : 0; },
    MAX: function (a) { var n = nums(a); return n.length ? Math.max.apply(null, n) : 0; },
    COUNT: function (a) { return nums(a).length; },
    COUNTA: function (a) { var c = 0; a.forEach(function (x) { flat(x).forEach(function (v) { if (v !== null && v !== "") c++; }); }); return c; },
    COUNTBLANK: function (a) { return flat(a[0]).filter(function (v) { return v === null || v === ""; }).length; },
    ROUND: function (a) { return round(num(a[0]), num(a[1])); },
    ROUNDUP: function (a) { return round(num(a[0]), num(a[1]), "up"); },
    ROUNDDOWN: function (a) { return round(num(a[0]), num(a[1]), "down"); },
    INT: function (a) { return Math.floor(num(a[0])); },
    ABS: function (a) { return Math.abs(num(a[0])); },
    MOD: function (a) { var x = num(a[0]), y = num(a[1]); return y === 0 ? E("#DIV/0!") : x - y * Math.floor(x / y); },
    POWER: function (a) { return Math.pow(num(a[0]), num(a[1])); },
    SQRT: function (a) { return Math.sqrt(num(a[0])); },
    IF: function (a) { var c = scalar(a[0]); if (isErr(c)) return c; return c && c !== 0 ? a[1] : (a.length > 2 ? a[2] : false); },
    IFS: function (a) { for (var i = 0; i < a.length; i += 2) { if (scalar(a[i]) === true) return a[i + 1]; } return E("#N/A"); },
    AND: function (a) { return flat(a.reduce(function (x, y) { return x.concat(flat(y)); }, [])).every(function (v) { return !!v; }); },
    OR: function (a) { return flat(a.reduce(function (x, y) { return x.concat(flat(y)); }, [])).some(function (v) { return !!v; }); },
    NOT: function (a) { return !scalar(a[0]); },
    IFERROR: function (a) { var v = scalar(a[0]); return isErr(v) ? a[1] : a[0]; },
    IFNA: function (a) { var v = scalar(a[0]); return isErr(v) && v.err === "#N/A" ? a[1] : a[0]; },
    ISNUMBER: function (a) { return typeof scalar(a[0]) === "number"; },
    ISTEXT: function (a) { return typeof scalar(a[0]) === "string"; },
    ISBLANK: function (a) { var v = scalar(a[0]); return v === null; },
    COUNTIF: function (a) { var f = crit(a[1]); return flat(a[0]).filter(f).length; },
    COUNTIFS: function (a) { return multiCrit(a, 0).filter(Boolean).length; },
    SUMIF: function (a) { var f = crit(a[1]), rg = flat(a[0]), sr = flat(a.length > 2 ? a[2] : a[0]), s = 0; rg.forEach(function (v, i) { if (f(v) && typeof sr[i] === "number") s += sr[i]; }); return s; },
    SUMIFS: function (a) { var m = multiCrit(a, 1), sr = flat(a[0]), s = 0; m.forEach(function (ok, i) { if (ok && typeof sr[i] === "number") s += sr[i]; }); return s; },
    AVERAGEIF: function (a) { var f = crit(a[1]), rg = flat(a[0]), sr = flat(a.length > 2 ? a[2] : a[0]), v = []; rg.forEach(function (x, i) { if (f(x) && typeof sr[i] === "number") v.push(sr[i]); }); return v.length ? sum(v) / v.length : E("#DIV/0!"); },
    AVERAGEIFS: function (a) { var m = multiCrit(a, 1), sr = flat(a[0]), v = []; m.forEach(function (ok, i) { if (ok && typeof sr[i] === "number") v.push(sr[i]); }); return v.length ? sum(v) / v.length : E("#DIV/0!"); },
    MAXIFS: function (a) { var m = multiCrit(a, 1), sr = flat(a[0]), v = []; m.forEach(function (ok, i) { if (ok) v.push(sr[i]); }); return v.length ? Math.max.apply(null, v) : 0; },
    MINIFS: function (a) { var m = multiCrit(a, 1), sr = flat(a[0]), v = []; m.forEach(function (ok, i) { if (ok) v.push(sr[i]); }); return v.length ? Math.min.apply(null, v) : 0; },
    SUMPRODUCT: function (a) { var arrs = a.map(flat), s = 0; for (var i = 0; i < arrs[0].length; i++) { var p = 1; arrs.forEach(function (x) { var v = x[i]; p *= typeof v === "boolean" ? (v ? 1 : 0) : (typeof v === "number" ? v : 0); }); s += p; } return s; },
    LARGE: function (a) { var n = nums([a[0]]).sort(function (x, y) { return y - x; }); return n[num(a[1]) - 1] !== undefined ? n[num(a[1]) - 1] : E("#NUM!"); },
    SMALL: function (a) { var n = nums([a[0]]).sort(function (x, y) { return x - y; }); return n[num(a[1]) - 1] !== undefined ? n[num(a[1]) - 1] : E("#NUM!"); },
    "RANK.EQ": function (a) { var v = num(a[0]), n = nums([a[1]]), asc = a.length > 2 && num(a[2]) !== 0; return 1 + n.filter(function (x) { return asc ? x < v : x > v; }).length; },
    MATCH: function (a) { var v = scalar(a[0]), rg = flat(a[1]); for (var i = 0; i < rg.length; i++) if (eq(rg[i], v)) return i + 1; return E("#N/A"); },
    INDEX: function (a) { var rg = a[0].range || [[a[0]]], r = num(a[1]), c = a.length > 2 ? num(a[2]) : 1; if (rg.length === 1 && a.length === 2) { c = r; r = 1; } var row = rg[r - 1]; return row && row[c - 1] !== undefined ? row[c - 1] : E("#REF!"); },
    VLOOKUP: function (a) { var v = scalar(a[0]), rg = a[1].range, c = num(a[2]); for (var i = 0; i < rg.length; i++) if (eq(rg[i][0], v)) return rg[i][c - 1] !== undefined ? rg[i][c - 1] : E("#REF!"); return E("#N/A"); },
    XLOOKUP: function (a) { var v = scalar(a[0]), lk = flat(a[1]), rt = flat(a[2]); for (var i = 0; i < lk.length; i++) if (eq(lk[i], v)) return rt[i]; return a.length > 3 ? a[3] : E("#N/A"); },
    LEFT: function (a) { return txt(a[0]).slice(0, a.length > 1 ? num(a[1]) : 1); },
    RIGHT: function (a) { var s = txt(a[0]), n = a.length > 1 ? num(a[1]) : 1; return n ? s.slice(-n) : ""; },
    MID: function (a) { return txt(a[0]).substr(num(a[1]) - 1, num(a[2])); },
    LEN: function (a) { return txt(a[0]).length; },
    UPPER: function (a) { return txt(a[0]).toUpperCase(); },
    LOWER: function (a) { return txt(a[0]).toLowerCase(); },
    PROPER: function (a) { return txt(a[0]).toLowerCase().replace(/(^|[^a-z])([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); }); },
    TRIM: function (a) { return txt(a[0]).trim().replace(/ +/g, " "); },
    SUBSTITUTE: function (a) { return txt(a[0]).split(txt(a[1])).join(txt(a[2])); },
    FIND: function (a) { var i = txt(a[1]).indexOf(txt(a[0]), a.length > 2 ? num(a[2]) - 1 : 0); return i < 0 ? E("#VALUE!") : i + 1; },
    SEARCH: function (a) { var i = txt(a[1]).toLowerCase().indexOf(txt(a[0]).toLowerCase()); return i < 0 ? E("#VALUE!") : i + 1; },
    CONCAT: function (a) { return a.map(function (x) { return flat(x).map(txt).join(""); }).join(""); },
    CONCATENATE: function (a) { return a.map(txt).join(""); },
    TEXTJOIN: function (a) { var d = txt(a[0]), skip = !!scalar(a[1]), v = []; a.slice(2).forEach(function (x) { flat(x).forEach(function (y) { var s = txt(y); if (!(skip && s === "")) v.push(s); }); }); return v.join(d); },
    VALUE: function (a) { var n = Number(String(txt(a[0])).replace(/,/g, "")); return isNaN(n) ? E("#VALUE!") : n; },
    UNIQUE: function (a) { var seen = [], out = []; flat(a[0]).forEach(function (v) { if (seen.indexOf(String(v).toLowerCase()) < 0) { seen.push(String(v).toLowerCase()); out.push(v); } }); return { range: out.map(function (v) { return [v]; }) }; },
    ROWS: function (a) { return a[0].range ? a[0].range.length : 1; },
    COLUMNS: function (a) { return a[0].range ? a[0].range[0].length : 1; }
  };

  function ev(n) {
    switch (n.k) {
      case "num": case "str": case "bool": case "lit": return n.v;
      case "ref": return refValue(n.v);
      case "neg": var x = num(ev(n.a)); return isErr(x) ? x : -x;
      case "call":
        if (!FN[n.f]) return E("#NAME?");
        return Reflect.get(FN, n.f).call(null, n.args.map(ev));
      case "bin":
        var a = ev(n.a), b = ev(n.b);
        if ((a && a.range) || (b && b.range)) { // element-wise array maths
          var fa = a && a.range ? flat(a) : null, fb = b && b.range ? flat(b) : null, len = (fa || fb).length, out = [];
          for (var i = 0; i < len; i++) out.push([ev({ k: "bin", o: n.o, a: { k: "lit", v: fa ? fa[i] : a }, b: { k: "lit", v: fb ? fb[i] : b } })]);
          if (!(fa && fb) || fa.length === fb.length) return { range: out };
          return E("#VALUE!");
        }
        if (n.o === "&") { a = txt(a); b = txt(b); return isErr(a) ? a : isErr(b) ? b : a + b; }
        if ("+-*/^".indexOf(n.o) >= 0) {
          a = num(a); b = num(b); if (isErr(a)) return a; if (isErr(b)) return b;
          if (n.o === "/" && b === 0) return E("#DIV/0!");
          return { "+": a + b, "-": a - b, "*": a * b, "/": a / b, "^": Math.pow(a, b) }[n.o];
        }
        a = scalar(a); b = scalar(b); if (isErr(a)) return a; if (isErr(b)) return b;
        if (typeof a === "string" && typeof b === "string") { a = a.toLowerCase(); b = b.toLowerCase(); }
        return { "=": a === b, "<>": a !== b, "<": a < b, ">": a > b, "<=": a <= b, ">=": a >= b }[n.o];
    }
    return E("#VALUE!");
  }

  function evalFormula(f) {
    f = String(f).trim();
    if (f.charAt(0) !== "=") return { error: "Formulas start with =" };
    try {
      var v = ev(parse(tokenize(f.slice(1))));
      if (v && v.range) v = v.range.length === 1 && v.range[0].length === 1 ? v.range[0][0] : { spill: v.range };
      return { value: v };
    } catch (e) { return { error: e.message }; }
  }
  function show(v) {
    if (v === null || v === undefined) return "0";
    if (isErr(v)) return v.err;
    if (v.spill) return v.spill.map(function (r) { return r.join(" | "); }).join("\n");
    if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
    if (typeof v === "number") return String(Math.round(v * 1e9) / 1e9);
    return String(v);
  }

  G.Engine = { makeData: makeData, fillDB: fillDB, SCHEMA: SCHEMA, SHEET_HEAD: SHEET_HEAD, SHEET: SHEET, evalFormula: evalFormula, show: show };
})(typeof window !== "undefined" ? window : globalThis);
