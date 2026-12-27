/*! © 2026 Ahmed Karachi (قراشي أحمد). All rights reserved. https://berguemzina-eng.github.io/Midhana-App/rights.html */
/* The mosque in the pocket of whoever has no Android: its hours, its news and the way to write to it. Nothing is kept anywhere but in this telephone. */
"use strict";
var $ = function (i) { return document.getElementById(i); }, Q = new URLSearchParams(location.search), CODE = "", D = null, T = null, busy = false;
var BY = { MA: "ma", EH: "ma", DZ: "dz", TN: "tn", FR: "fr", EG: "eg", LY: "eg", SD: "eg", SY: "eg", LB: "eg", PS: "eg", JO: "eg", IQ: "eg", SA: "sa", YE: "sa", PK: "pk", IN: "pk", BD: "pk", AF: "pk", US: "us", CA: "us", TR: "tr", KW: "kw", QA: "qa" };
var MONTHS = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"], DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
var HAS = ["موقف للسيارات", "مكان للوضوء", "مصلى النساء", "مدخل للكراسي المتحركة", "صلاة الجمعة", "صلاة العيد", "دروس للكبار", "مدرسة القرآن للأطفال", "إفطار رمضان", "مكتبة", "تجهيز الجنائز", "قاعة للمناسبات"];
var APK = "https://github.com/berguemzina-eng/Midhana-App/raw/main/Midhana.apk", ANDROID = /Android/i.test(navigator.userAgent), IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
var ALONE = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

function keep(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } return null; }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function readCode(t) {
  t = (t || "").trim(); if (t.indexOf("://") >= 0) t = (t.split("?c=")[1] || t.split("/").pop()).split("&")[0];
  t = t.toUpperCase().replace(/[-\s]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return t.length === 12 && t.split("").every(function (c) { return LETTERS.indexOf(c) >= 0; }) ? t : "";
}
function shown(c) { return c.replace(/(.{4})(?=.)/g, "$1-"); }

/* ---- What the mosque says, checked with the key whose fingerprint is its code ---- */
async function codeOf(pub) {
  var h = new Uint8Array(await crypto.subtle.digest("SHA-256", pub)), n = BigInt(0), s = "";
  for (var i = 0; i < 8; i++) n = (n << BigInt(8)) | BigInt(h[i]);
  for (i = 0; i < 12; i++) s += LETTERS[Number((n >> BigInt(59 - i * 5)) & BigInt(31))];
  return s;
}
/* Java writes a signature in one way and browsers read it in another. */
function plainSign(d) {
  var o = new Uint8Array(64), p = d[1] & 128 ? 3 : 2;
  for (var k = 0; k < 2; k++) { var n = d[p + 1], b = d.subarray(p + 2, p + 2 + n); while (b.length > 32) b = b.subarray(1); o.set(b, 32 * k + 32 - b.length); p += 2 + n; }
  return o;
}
async function inflate(b) { var s = new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate")); return new TextDecoder().decode(await new Response(s).arrayBuffer()); }
async function heard(code, m) {
  var p = (m || "").split("."); if (p.length !== 3) return null;
  try {
    var pub = unb64(p[0]), body = unb64(p[2]); if (await codeOf(pub) !== code) return null;
    var k = await crypto.subtle.importKey("spki", pub, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, plainSign(unb64(p[1])), body)) return null;
    var o = JSON.parse(await inflate(body)); o.pub = p[0]; return o;
  } catch (e) { return null; }
}
async function lines(topics) {
  var r = await fetch(HOST + topics + "/json?poll=1&since=12h", { cache: "no-store" }); if (!r.ok) throw new Error("relay " + r.status);
  return (await r.text()).split("\n").filter(Boolean).map(function (l) { try { return JSON.parse(l); } catch (e) { return {}; } });
}
async function bring(code) {
  var best = null, l = await lines("midhana-f-" + code);
  for (var i = 0; i < l.length; i++) { var o = await heard(code, l[i].message); if (o && (!best || o.t > best.t)) best = o; }
  return best;
}

/* ---- Letters: only the screen of the mosque can open them ---- */
async function sealTo(pub64, text) {
  var pub = await crypto.subtle.importKey("spki", unb64(pub64), { name: "ECDH", namedCurve: "P-256" }, false, []);
  var own = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]), mine = new Uint8Array(await crypto.subtle.exportKey("spki", own.publicKey));
  var bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, own.privateKey, 256)), both = new Uint8Array(bits.length + mine.length); both.set(bits); both.set(mine, bits.length);
  var key = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", both), "AES-GCM", false, ["encrypt"]), iv = new Uint8Array(12); crypto.getRandomValues(iv);
  var c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, new TextEncoder().encode(text))), out = new Uint8Array(mine.length + 12 + c.length);
  out.set(mine); out.set(iv, mine.length); out.set(c, mine.length + 12); return b64(out);
}
var LATER = { stay: 1, ride: 1, lost: 1 };
function mail() { return (keep("mail") || []).filter(function (x) { return x.m === CODE; }); }
async function write(o, old) {
  var x = Object.assign({}, o, { i: secret(8), r: old ? old.r : secret(16), s: old ? old.s : secret(32) });
  var r = await fetch(HOST + "midhana-q-" + CODE, { method: "POST", body: await sealTo(D.pub, JSON.stringify(x)) }); if (!r.ok) throw new Error("relay " + r.status);
  x.m = CODE; x.at = Date.now();
  keep("mail", [x].concat((keep("mail") || []).filter(function (y) { return y.r !== x.r; })).slice(0, 30));
}
async function answers() {
  var l = mail().filter(function (x) { if (x.k === "vote" || x.k === "quiz") return false; if (LATER[x.k] && x.ok !== false) return Date.now() - x.at < 25 * DAY; return x.k === "ask" || ((x.k === "meet" || x.k === "fix") && x.ok !== false) ? !x.a : x.ok === undefined; }).sort(function (a, b) { return (a.a ? 1 : 0) - (b.a ? 1 : 0); }).slice(0, 12); if (!l.length) return false;
  var got = await lines(l.map(function (x) { return "midhana-a-" + x.r; }).join(",")), all = keep("mail") || [], new_ = false;
  for (var i = 0; i < got.length; i++) {
    var x = l.filter(function (y) { return "midhana-a-" + y.r === got[i].topic; })[0]; if (!x) continue;
    try { var o = JSON.parse(new TextDecoder().decode(await open(x.s, unb64(got[i].message)))); } catch (e) { continue; }
    all.forEach(function (y) { if (y.i !== x.i || o.i !== x.i) return; if (o.a && (!y.a || LATER[y.k] && (o.v || 0) > (y.v || 0))) { y.a = o.a; y.v = o.v || 0; new_ = true; } if (y.ok === undefined) { y.ok = !!o.ok; y.why = o.why || ""; new_ = true; } });
  }
  if (new_) keep("mail", all); return new_;
}

/* ---- What is seen ---- */
function place() { var p = D.place || {}; return { lat: p.lat, lng: p.lng, zone: p.zone, method: !D.method || D.method === "auto" ? BY[(p.cc || "").toUpperCase()] || "mwl" : D.method, adj: D.adj || [0, 0, 0, 0, 0, 0], table: T }; }
function setting() { return { iqama: D.iqama || [20, 15, 15, 7, 15], iqamaAt: D.iqamaAt || [0, 0, 0, 0, 0], lasts: [12, 12, 12, 10, 14], jumua: D.jumua || 0, jumuas: D.jumuas || [], hijri: D.hijri || 0, jumuaLasts: D.jumuaLasts || 40, adhkarLasts: 6 }; }
function left(ms) { var s = Math.floor((Math.max(0, ms) + 999) / 1000), h = Math.floor(s / 3600); return (h ? h + ":" : "") + two(Math.floor(s / 60) % 60) + ":" + two(s % 60); }
function coming(now) {
  var p = place(), q = setting(), today = dayOf(now, p.zone);
  for (var d = -1; d < 3; d++) {
    var day = today + d * DAY, t = timesOf(day, p);
    for (var i = 0; i < 5; i++) {
      var a = t[FARD[i]], iq = iqamaOf(day, t, i, p, q), friday = i === 1 && weekday(day) === 5;
      if (a > now) return { i: i, at: a, friday: friday, iqama: false }; if (iq > now) return { i: i, at: iq, friday: friday, iqama: true };
      if (friday) { var more = sermonsOf(day, t, p, q).filter(function (x) { return x > now; })[0]; if (more) return { i: i, at: more, friday: true, iqama: true, next: true }; }
    }
  }
}
var last = "";
function tick() {
  if (!D) return; var now = Date.now(), c = coming(now), p = place();
  $("what").textContent = (c.iqama ? (c.next ? "الخطبة التالية بعد" : c.friday ? "الخطبة بعد" : "إقامة " + NAMES[FARD[c.i]] + " بعد") : (c.friday ? "الجمعة" : NAMES[FARD[c.i]]) + " بعد");
  $("left").textContent = left(c.at - now); $("when").textContent = clock(c.at, p.zone);
  var key = c.i + "/" + c.at; if (key !== last) { last = key; table(now, c); }
}
function table(now, c) {
  var p = place(), q = setting(), day = dayOf(now, p.zone), t = timesOf(day, p), b = $("times"); b.textContent = "";
  NAMES.forEach(function (n, i) {
    var f = FARD.indexOf(i), r = el("div", "row" + (f >= 0 && f === c.i && Math.abs(c.at - t[i]) < DAY / 2 ? " on" : "") + (f < 0 ? " soft" : ""));
    r.append(el("b", "", i === 2 && weekday(day) === 5 ? "الجمعة" : n), el("span", "n small", f < 0 ? "" : f === 1 && weekday(day) === 5 ? sermonsOf(day, t, p, q).map(function (x) { return clock(x, p.zone); }).join(" · ") : clock(iqamaOf(day, t, f, p, q), p.zone)), el("span", "n", clock(t[i], p.zone))); b.append(r);
  });
  var h = hijri(day, D.hijri); $("date").textContent = DAYS[weekday(day)] + "، " + h[0] + " " + MONTHS[h[1] - 1] + " " + h[2] + " هـ";
}
function part(id, title) { var s = $(id); s.textContent = ""; if (title) s.append(el("h2", "", title)); return s; }
function draw() {
  $("start").hidden = true; $("home").hidden = false; T = D.table ? readTable(D.table) : null; last = "";
  var p = D.place || {}; $("way").href = "https://www.google.com/maps/dir/?api=1&destination=" + (+p.lat).toFixed(5) + "," + (+p.lng).toFixed(5); $("way").hidden = !(p.lat || p.lng); faces(); wrong();
  document.title = D.mosque + "، المئذنة"; $("name").textContent = D.mosque; $("city").textContent = (D.place || {}).city || "";
  var now = Date.now(), s = part("news", "إعلانات المسجد"), l = (D.notices || []).filter(function (n) { return !n.until || n.until > now; }).reverse();
  if (!l.length) s.append(el("p", "soft", "لا يوجد أي إعلان الآن."));
  l.forEach(function (n) { var a = el("article", n.kind === "janaza" ? "sad" : n.kind === "nikah" || n.kind === "aqiqa" ? "joy" : "", ""); a.append(el("p", "", n.text)); if (/^https?:\/\//.test(n.qr || "")) { var k = el("a", "go soft", "فتح الرابط"); k.href = n.qr; k.target = "_blank"; k.rel = "noopener"; a.append(k); } s.append(a); });
  polls(); quizzes(); project(); talks(); events(); asks(); meets(); stays(); rides(); losts(); fixes();
  s = part("about", ""); var has = HAS.filter(function (x, i) { return (D.services >> i) & 1; });
  if (has.length || D.info) { s.append(el("h2", "", "عن المسجد")); if (has.length) { var u = el("div", "tags"); has.forEach(function (x) { u.append(el("span", "", x)); }); s.append(u); } if (D.info) s.append(el("p", "pre", D.info)); }
  tick();
}
/* The photograph and the emblem, each in a message of its own. */
async function faces() {
  var want = String(D.pics || "/").split("/"), code = CODE;
  ["photo", "logo"].forEach(async function (k, i) {
    var e = $(k), id = want[i] || "", old = keep("f-" + code + "-" + k); if (!id) { e.hidden = true; return; }
    if (old && old.i === id) { e.src = old.d; e.hidden = false; return; }
    try {
      var l = await lines("midhana-f-" + code + "-" + k), best = null;
      for (var n = 0; n < l.length; n++) { var o = await heard(code, l[n].message); if (o && o.k === k && o.i === id && (!best || o.t > best.t)) best = o; }
      if (!best || code !== CODE || !/^[A-Za-z0-9+/=]+$/.test(best.d)) return; var u = "data:image/webp;base64," + best.d; keep("f-" + code + "-" + k, { i: id, d: u }); e.src = u; e.hidden = false;
    } catch (x) { }
  });
}
/* The sermons that can be heard again. */
async function talks() {
  var k = "t-" + CODE, code = CODE, l = keep(k) || [];
  function put() { var s = part("talks", l.length ? "خطب ودروس" : ""); l.forEach(function (x) { if (!/^https:\/\//.test(x.u)) return; var a = el("a", "talk"); a.href = x.u; a.target = "_blank"; a.rel = "noopener"; a.append(el("b", "", x.t), el("span", "soft", [x.w, x.d ? new Date(x.d).toLocaleDateString("ar-MA", { day: "numeric", month: "long", year: "numeric" }) : ""].filter(Boolean).join("، "))); s.append(a); }); }
  if (!D.talks) { keep(k, []); l = []; put(); return; } put();
  try {
    var m = await lines("midhana-f-" + code + "-talks"), best = null; for (var i = 0; i < m.length; i++) { var o = await heard(code, m[i].message); if (o && o.k === "talks" && (!best || o.t > best.t)) best = o; }
    if (best && code === CODE) { l = best.l || []; keep(k, l); put(); }
  } catch (e) { }
}
/* So that the mosque knows how many follow it, and never who. */
async function here() {
  var k = "h-" + CODE, o = keep(k) || { i: secret(8), at: 0 }; if (!D || !D.pub || Date.now() - o.at < 5 * DAY) return;
  try { var r = await fetch(HOST + "midhana-q-" + CODE, { method: "POST", body: await sealTo(D.pub, JSON.stringify({ k: "here", i: o.i })) }); if (r.ok) keep(k, { i: o.i, at: Date.now() }); } catch (e) { }
}
var WRONG = ["أذان الفجر", "أذان الظهر", "أذان العصر", "أذان المغرب", "أذان العشاء", "وقت الإقامة", "خطبة الجمعة", "مكان المسجد أو اسمه", "شيء آخر"];
function wrong() {
  if ($("wrong").contains(document.activeElement)) return;
  var s = part("wrong", ""), d = el("details"), f = el("form"), c = el("select"), t = el("input"), b = el("button", "soft", "إرسال البلاغ"); d.append(el("summary", "", "وقت خاطئ؟ أخبر المسؤول"));
  WRONG.forEach(function (x) { var o = el("option", "", x); o.value = x; c.append(o); }); c.setAttribute("aria-label", "ما الخطأ"); t.placeholder = "ما الصحيح؟ (اختياري)"; t.maxLength = 200; t.setAttribute("aria-label", "ما الصحيح"); t.style.marginTop = "8px";
  f.append(c, t, b); f.onsubmit = async function (v) { v.preventDefault(); b.disabled = true; try { await write({ k: "wrong", w: c.value, q: t.value.trim() }); f.textContent = ""; f.append(el("p", "", "وصل بلاغك بدون اسمك. جزاك الله خيرا.")); } catch (e) { b.disabled = false; say("لم يُرسل. تأكد من الإنترنت."); } }; d.append(f); s.append(d);
}
function events() {
  var s = part("events", ""), l = D.events || []; if (!l.length) return; s.append(el("h2", "", "التسجيل في الأنشطة"));
  l.forEach(function (e) {
    var m = mail().filter(function (x) { return x.e === e.i; })[0], in_ = m && m.k === "join" && m.ok !== false, a = el("article"), full = e.f === 0;
    a.append(el("h3", "", e.n)); if (e.d) a.append(el("p", "", e.d));
    a.append(el("p", "soft", in_ ? (m.ok ? "أنت مسجل: " + m.n + (m.c > 1 ? " (" + m.c + ")" : "") : "أُرسل تسجيلك. ننتظر تأكيد المسجد.") : m && m.k === "join" ? (m.why === "gone" ? "انتهى التسجيل" : "لم تبق أماكن كافية") : e.f < 0 ? "مفتوح للجميع" : full ? "اكتمل العدد" : "بقي " + e.f));
    if (in_) { var x = el("button", "soft", "إلغاء التسجيل"); x.onclick = function () { if (confirm("إلغاء تسجيلك في «" + e.n + "»؟")) post(x, { k: "leave", e: e.i }, m); }; a.append(x); }
    else if (!full) {
      var f = el("form", "join"), n = el("input"), c = el("select"), b = el("button", "", "تسجيل"); n.placeholder = "اسمك، يراه المسؤول فقط"; n.maxLength = 40; n.setAttribute("aria-label", "اسمك"); n.value = keep("me") || ""; c.setAttribute("aria-label", "كم شخصا");
      for (var i = 1; i <= Math.min(10, e.f < 0 ? 10 : e.f); i++) { var o = el("option", "", i === 1 ? "شخص واحد" : i === 2 ? "شخصان" : i + " أشخاص"); o.value = i; c.append(o); }
      f.append(n, c, b); f.onsubmit = function (v) { v.preventDefault(); if (!n.value.trim()) { n.focus(); return; } keep("me", n.value.trim()); post(b, { k: "join", e: e.i, n: n.value.trim(), c: +c.value }, m); }; a.append(f);
    }
    s.append(a);
  });
}
function asks() {
  var s = part("ask", ""), l = mail().filter(function (x) { return x.k === "ask"; }); if (!D.ask && !l.length) return; s.append(el("h2", "", "سؤال إلى الإمام"));
  if (D.ask) {
    var f = el("form"), t = el("textarea"), b = el("button", "", "إرسال"); t.maxLength = 500; t.rows = 4; t.placeholder = "اكتب سؤالك هنا"; t.setAttribute("aria-label", "سؤالك");
    f.append(el("p", "soft", "لا يُرسل اسمك ولا رقمك، ولا يعرف الإمام من سأل."), t, b); f.onsubmit = function (v) { v.preventDefault(); if (!t.value.trim()) { t.focus(); return; } post(b, { k: "ask", q: t.value.trim() }); }; s.append(f);
  }
  l.forEach(function (x) { var a = el("article"); a.append(el("h3", "pre", x.q), el("p", x.a ? "pre" : "soft", x.a || (x.ok ? "وصل إلى المسجد. افتح هذه الصفحة لاحقا لترى الجواب." : "أُرسل. لم يؤكد المسجد وصوله بعد."))); s.append(a); });
}
var KINDS = ["استشارة", "عقد زواج", "الدخول في الإسلام", "صلح بين الناس", "أمر آخر"], BROKEN = ["مصباح أو كهرباء", "ماء أو وضوء", "تدفئة أو تكييف", "مكبر الصوت", "نظافة", "باب أو نافذة", "سجاد", "شيء آخر"];
var MONTH = ["يناير", "فبراير", "مارس", "أبريل", "ماي", "يونيو", "يوليوز", "غشت", "شتنبر", "أكتوبر", "نونبر", "دجنبر"];
function dayText(d) { var x = new Date(d * DAY); return DAYS[weekday(d * DAY)] + " " + x.getUTCDate() + " " + MONTH[x.getUTCMonth()]; }
function mins(m) { return two(Math.floor(m / 60)) + ":" + two(m % 60); }
function choice(l, name) { var c = el("select"); l.forEach(function (x, i) { var o = el("option", "", x); o.value = i; c.append(o); }); c.setAttribute("aria-label", name); return c; }
function line(name, most) { var t = el("input"); t.placeholder = name; t.maxLength = most; t.setAttribute("aria-label", name); return t; }
/* The hours of the imam that nobody has yet, for two weeks. */
function free(now) {
  var o = D.meet, z = place().zone, today = dayOf(now, z), minute = Math.floor((now + offset(z, now) - today) / MIN), out = [], mine = mail().filter(function (x) { return x.k === "meet" && x.ok !== false; }).map(function (x) { return x.d * 1440 + x.h; }); if (!o) return out;
  for (var n = 0; n <= 14; n++) { var d = today + n * DAY; o.s.forEach(function (x) { if (x[0] - 1 === weekday(d) && (n || x[1] > minute + 60) && o.x.concat(mine).indexOf(d / DAY * 1440 + x[1]) < 0) out.push([d / DAY, x[1]]); }); }
  return out;
}
function meets() {
  if ($("meet").contains(document.activeElement)) return;
  var s = part("meet", ""), l = mail().filter(function (x) { return x.k === "meet"; }); if (!D.meet && !l.length) return; s.append(el("h2", "", "موعد مع الإمام"));
  l.forEach(function (x) { var a = el("article"), b = el("button", "soft", "إلغاء الموعد"); a.append(el("h3", "", dayText(x.d) + "، " + mins(x.h)), el("p", "pre", x.a || (x.ok === false ? (x.why === "full" ? "سبقك شخص آخر إلى هذا الوقت. اختر غيره." : "هذا الوقت لم يعد متاحا.") : x.ok ? "وصل طلبك. افتح هذه الصفحة لاحقا لترى جواب الإمام." : "أُرسل. لم يؤكد المسجد وصوله بعد."))); if (x.ok !== false) { b.onclick = function () { if (confirm("إلغاء هذا الموعد؟")) post(b, { k: "meetoff" }, x); }; a.append(b); } s.append(a); });
  if (!D.meet) return; var o = free(Date.now()); if (!o.length) { s.append(el("p", "soft", "لا يوجد أي وقت متاح الآن.")); return; }
  var f = el("form"), c = choice(o.map(function (x) { return dayText(x[0]) + "، " + mins(x[1]); }), "الوقت"), w = choice(KINDS, "الموضوع"), n = line("اسمك", 40), q = line("رقم هاتفك أو كلمة للإمام (اختياري)", 200), b = el("button", "", "طلب الموعد"); n.value = keep("me") || "";
  [w, n, q].forEach(function (e) { e.style.marginTop = "8px"; }); f.append(el("p", "soft", (D.meet.w ? D.meet.w + ". " : "") + "ما تكتبه يصل مشفرا إلى المسجد وحده."), c, w, n, q, b);
  f.onsubmit = function (v) { v.preventDefault(); if (!n.value.trim()) { n.focus(); return; } keep("me", n.value.trim()); var x = o[+c.value]; b.focus(); b.blur(); post(b, { k: "meet", d: x[0], h: x[1], w: +w.value, n: n.value.trim(), q: q.value.trim() }); }; s.append(f);
}
function fixes() {
  if ($("fix").contains(document.activeElement)) return;
  var s = part("fix", ""), l = mail().filter(function (x) { return x.k === "fix"; }).slice(0, 3); if (!D.fix && !l.length) return;
  l.forEach(function (x) { var a = el("article"); a.append(el("h3", "", BROKEN[x.w] || "عطل"), el("p", "", x.q), el("p", "soft", x.a || (x.ok ? "وصل بلاغك إلى المسؤول." : x.ok === false ? "توقف استقبال البلاغات." : "أُرسل."))); s.append(a); });
  if (!D.fix) return; var d = el("details"), f = el("form"), c = choice(BROKEN, "ما الذي تعطل"), q = line("أين؟ وما المشكلة؟", 200), b = el("button", "soft", "إرسال البلاغ"); q.style.marginTop = "8px"; d.append(el("summary", "", "عطل في المسجد؟ أخبر المسؤول"));
  f.append(c, q, b); f.onsubmit = function (v) { v.preventDefault(); if (!q.value.trim()) { q.focus(); return; } b.focus(); b.blur(); post(b, { k: "fix", w: +c.value, q: q.value.trim() }); }; d.append(f); s.append(d);
}
/* ---- What those who pray do together ---- */
var NIGHTS = ["العشر كلها", "الليالي الوترية", "بعض الليالي"], PRAYERS = ["الجمعة", "الفجر", "العشاء والتراويح", "كل الصلوات"];
function kind(k) { return mail().filter(function (x) { return x.k === k; }); }
function letter(s, x, title, about, off) {
  var a = el("article"); a.append(el("h3", "", title)); if (about) a.append(el("p", "soft", about));
  a.append(el("p", x.a ? "pre" : "soft", x.a || (x.ok === false ? (x.why === "full" ? "نعتذر، لم يبق مكان." : "توقف استقبال هذه الطلبات.") : x.ok ? "وصل إلى المسجد. افتح هذه الصفحة لاحقا لترى الجواب." : "أُرسل. لم يؤكد المسجد وصوله بعد.")));
  if (off && x.ok !== false) { var b = el("button", "soft", off[0]); b.onclick = function () { if (confirm(off[0] + "؟")) post(b, { k: off[1] }, x); }; a.append(b); } s.append(a);
}
function form(s, title, fields, name, go) {
  var d_ = el("details"), f = el("form"), b = el("button", "", name); d_.append(el("summary", "", title)); fields.forEach(function (e) { e.style.marginTop = "8px"; f.append(e); }); f.append(b);
  f.onsubmit = function (v) { v.preventDefault(); for (var i = 0; i < fields.length; i++) if (fields[i].required && !fields[i].value.trim()) { fields[i].focus(); return; } var o = go(); b.focus(); b.blur(); post(b, o); }; d_.append(f); s.append(d_);
}
function must(e) { e.required = true; return e; }
function phoneLine(t) { var e = must(line(t, 20)); e.type = "tel"; e.value = keep("tel") || ""; return e; }
function own(n, q) { keep("me", n.value.trim()); if (q) keep("tel", q.value.trim()); }
function busyIn(id) { return $(id).contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName); }
function stays() {
  if (busyIn("stay")) return; var s = part("stay", ""), l = kind("stay"), o = D.stay; if (!o && !l.length) return; s.append(el("h2", "", "الاعتكاف"));
  if (o) { s.append(el("p", "", "بقي " + o.m + (o.w >= 0 ? " للرجال، و" + o.w + " للنساء" : " من الأماكن"))); if (o.x) s.append(el("p", "pre soft", o.x)); }
  l.forEach(function (x) { letter(s, x, NIGHTS[x.d] || "", x.n, ["إلغاء الطلب", "stayoff"]); });
  if (!o || l.some(function (x) { return x.ok !== false; })) return;
  var g = choice(["مكان الرجال", "مكان النساء"], "المكان"), d = choice(NIGHTS, "كم تعتكف"), n = must(line("اسمك", 40)), q = phoneLine("رقم هاتفك، يراه المسؤول فقط"); n.value = keep("me") || "";
  form(s, "التسجيل", (o.w >= 0 ? [g] : []).concat([d, n, q]), "إرسال الطلب", function () { own(n, q); return { k: "stay", g: o.w >= 0 ? +g.value : 0, d: +d.value, n: n.value.trim(), q: q.value.trim() }; });
}
function rides() {
  if (busyIn("ride")) return; var s = part("ride", ""), l = kind("ride"); if (!D.ride && !l.length) return; s.append(el("h2", "", "رفيق إلى المسجد"));
  l.forEach(function (x) { letter(s, x, x.o ? "عندي مكان في السيارة" : "أحتاج إلى من يأخذني", PRAYERS[x.w], ["لم أعد أحتاج إليه", "rideoff"]); }); if (!D.ride || l.length > 1) return;
  s.append(el("p", "soft", "اسمك ورقمك يصلان مشفرين إلى المسؤول، ثم إلى الشخص الذي يختاره لك فقط."));
  var t = choice(["أحتاج إلى من يأخذني", "عندي سيارة وأساعد"], "ماذا تريد"), w = choice(PRAYERS, "الصلاة"), n = must(line("اسمك", 40)), q = phoneLine("رقم هاتفك"), z = line("الحي أو الشارع", 80), c = choice(["مكان واحد في السيارة", "مكانان", "3 أماكن", "4 أماكن"], "الأماكن"); c.hidden = true; t.onchange = function () { c.hidden = t.value !== "1"; }; n.value = keep("me") || "";
  form(s, "كتابة طلب", [t, w, n, q, z, c], "إرسال", function () { own(n, q); return { k: "ride", o: t.value === "1", w: +w.value, n: n.value.trim(), q: q.value.trim(), z: z.value.trim(), c: +c.value + 1 }; });
}
function losts() {
  if (busyIn("lost")) return; var s = part("lost", ""), l = kind("lost"); if (!D.lost && !l.length) return; s.append(el("h2", "", "المفقودات"));
  l.slice(0, 4).forEach(function (x) { letter(s, x, (x.f ? "وجدت: " : "ضاع لي: ") + x.w, x.q); }); if (!D.lost) return;
  var t = choice(["ضاع لي شيء", "وجدت شيئا"], "ماذا حدث"), w = must(line("ما هو؟", 80)), q = line("أين ومتى؟ وعلامته", 160), n = line("اسمك أو رقمك (اختياري)", 60); form(s, "الكتابة إلى المسؤول", [t, w, q, n], "إرسال", function () { return { k: "lost", f: t.value === "1", w: w.value.trim(), q: q.value.trim(), n: n.value.trim() }; });
}
function meter(p) { var o = el("div", "meter"), i = el("i"); i.style.width = p + "%"; o.append(i); return o; }
function project() {
  var s = part("project", ""), o = D.project, now = hijri(dayOf(Date.now(), place().zone), D.hijri)[1];
  if (o) { s.append(el("h2", "", "مشروع المسجد")); var a = el("article"); a.append(el("h3", "", o.t)); if (o.x) a.append(el("p", "", o.x)); a.append(meter(o.p), el("p", "", "أُنجز " + o.p + "%" + (o.g > 0 ? "، وجُمع " + o.got.toLocaleString("en") + " من " + o.g.toLocaleString("en") + " " + o.c : ""))); if (o.s) a.append(el("p", "soft", "آخر ما تم: " + o.s)); if (/^https?:\/\//.test(o.qr || "")) { var k = el("a", "go soft", "ساهم في المشروع"); k.href = o.qr; k.target = "_blank"; k.rel = "noopener"; a.append(k); } s.append(a); }
  if (D.fitr && (now === 8 || now === 9)) {
    var b = el("article"), n = el("input"), out = el("p", ""), f = D.fitr; n.type = "number"; n.min = 1; n.max = 40; n.value = keep("family") || 1; n.setAttribute("aria-label", "كم فردا في أسرتك");
    var sum = function () { var x = Math.max(1, Math.min(40, +n.value || 1)); keep("family", x); out.textContent = "المجموع: " + +(x * f.a).toFixed(2) + " " + f.c; }; n.oninput = sum; sum();
    b.append(el("h3", "", "زكاة الفطر"), el("p", "", f.a + " " + f.c + " عن كل فرد، قبل صلاة العيد. كم فردا في أسرتك؟"), n, out); if (f.w) b.append(el("p", "pre soft", f.w)); s.append(b);
  }
}
async function quick(o, old, done) { if (busy) return; busy = true; try { await write(o, old); say(done); } catch (e) { say("لم يُرسل. تأكد من الإنترنت."); } busy = false; polls(); quizzes(); }
function pick(s, l, on, go) { l.forEach(function (t, i) { var b = el("button", "pick" + (on === i ? " on" : ""), (on === i ? "✓ " : "") + t); b.type = "button"; if (go) b.onclick = function () { go(i); }; else b.disabled = true; s.append(b); }); }
function polls() {
  var s = part("poll", ""), p = D.poll; if (!p) return; s.append(el("h2", "", "المسجد يسأل"), el("p", "", p.q)); var x = kind("vote").filter(function (y) { return y.e === p.i; })[0];
  if (!p.on) { var n = p.n || [], all = n.reduce(function (a, b) { return a + b; }, 0); p.o.forEach(function (t, i) { var v = all ? Math.round((n[i] || 0) * 100 / all) : 0; s.append(el("p", "", t + "، " + v + "%"), meter(v)); }); s.append(el("p", "soft", "انتهى الاستطلاع. شارك " + all)); return; }
  pick(s, p.o, x ? x.o : -1, function (i) { if (!x || x.o !== i) quick({ k: "vote", e: p.i, o: i }, x, "وصل رأيك، بدون اسمك"); }); s.append(el("p", "soft", x ? "شكرا. يمكنك أن تغير جوابك." : "بدون اسم. النتيجة على شاشة المسجد."));
}
function quizzes() {
  if (busyIn("quiz")) return; var s = part("quiz", ""), q = D.quiz; if (!q) return; s.append(el("h2", "", "المسابقة، السؤال " + q.d), el("p", "", q.q)); var l = kind("quiz"), x = l.filter(function (y) { return y.d === q.d && y.w === q.q; })[0], n = line("اسمك كما يظهر إذا فزت. للأطفال: الاسم الأول فقط", 24); n.value = keep("quizName") || "";
  if (!x) s.append(n);
  pick(s, q.o, x ? x.o : -1, x ? null : function (i) { if (!n.value.trim()) { n.focus(); return; } keep("quizName", n.value.trim()); if (confirm("جوابك: " + q.o[i] + ". لا يمكن تغييره بعد الإرسال.")) { n.blur(); quick({ k: "quiz", d: q.d, w: q.q, o: i, n: n.value.trim() }, l[0], "وصل جوابك. النتيجة غدا إن شاء الله"); } });
  s.append(el("p", "soft", x ? "وصل جوابك. الجواب الصحيح غدا." : "تجيب مرة واحدة، قبل منتصف الليل.")); if (q.z) s.append(el("p", "pre", "سؤال أمس: " + q.y + "\nالجواب: " + q.z));
}
function say(t) { var e = $("say"); e.textContent = t; e.hidden = false; clearTimeout(say.t); say.t = setTimeout(function () { e.hidden = true; }, 5000); }
async function post(b, o, old) {
  if (busy) return; busy = true; b.disabled = true; b.textContent = "جارٍ الإرسال…";
  try { await write(o, old); say("أُرسل إلى المسجد"); } catch (e) { say("لم يُرسل. تأكد من الإنترنت."); busy = false; b.disabled = false; b.textContent = "إعادة الإرسال"; return; }
  busy = false; events(); asks(); meets(); stays(); rides(); losts(); fixes();
  for (var i = 0; i < 6; i++) { await new Promise(function (k) { setTimeout(k, 3000); }); try { if (await answers()) { events(); asks(); meets(); stays(); rides(); losts(); fixes(); break; } } catch (e) { } }
}
async function refresh() {
  if (!CODE || document.hidden) return;
  try { var o = await bring(CODE); if (o && (!D || o.t > D.t)) { D = o; keep("m-" + CODE, o); if (!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName)) draw(); } if (D && await answers()) { events(); asks(); meets(); stays(); rides(); losts(); fixes(); } $("off").hidden = true; } catch (e) { $("off").hidden = !D; if (!D) throw e; }
}
async function follow(c) {
  CODE = c; D = keep("m-" + c); if (D) draw();
  try { await refresh(); } catch (e) { fail("تعذر الاتصال بالإنترنت."); return; }
  if (!D) { fail("لم نجد هذا المسجد. تأكد من الرمز، ومن أن شاشته متصلة بالإنترنت."); return; }
  keep("code", c); history.replaceState(null, "", "?c=" + c); tips(); here();
}
function fail(t) { CODE = ""; $("start").hidden = false; $("home").hidden = true; $("sorry").textContent = t; }
/* The address goes with the code, so the icon on the first page of the telephone opens this same mosque. */
function tips() {
  var s = part("tips", ""); if (ALONE) return;
  if (ANDROID) {
    s.append(el("h2", "", "الأذان في وقته")); s.append(el("p", "", "هاتفك أندرويد. تطبيق المئذنة يؤذن لك ويرسل لك أخبار المسجد، مجانا."));
    var a = el("a", "go", "فتح في التطبيق"); a.href = "intent://m/" + CODE + "#Intent;scheme=midhana;package=com.berguemzina.midhana;S.browser_fallback_url=" + encodeURIComponent(APK) + ";end"; var b = el("a", "go soft", "تنزيل التطبيق"); b.href = APK; s.append(a, b);
  } else if (IOS) { s.append(el("h2", "", "ضعها مع تطبيقاتك")); s.append(el("p", "", "في Safari: اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية». تفتح بعدها مثل أي تطبيق.")); s.append(el("p", "soft", "الآيفون لا يسمح لصفحة أن تؤذن وهي مغلقة. للأذان استعمل منبه الهاتف.")); }
}
$("form").onsubmit = function (e) { e.preventDefault(); var c = readCode($("code").value); if (!c) { $("sorry").textContent = "الرمز 12 حرفا ورقما. انظر إلى شاشة المسجد."; return; } $("sorry").textContent = "نبحث عن المسجد…"; follow(c); };
$("send").onclick = function () {
  var u = "https://berguemzina-eng.github.io/Midhana-App/m?c=" + CODE, t = "أوقات الصلاة والإقامة في " + D.mosque + " وإعلاناته:";
  if (navigator.share) navigator.share({ title: D.mosque, text: t, url: u }).catch(function () { }); else if (navigator.clipboard) navigator.clipboard.writeText(t + "\n" + u).then(function () { say("تم نسخ الرابط"); }, function () { say(u); }); else say(u);
};
$("other").onclick = function () { keep("code", ""); CODE = ""; D = null; history.replaceState(null, "", "m"); $("start").hidden = false; $("home").hidden = true; $("sorry").textContent = ""; $("code").value = ""; $("code").focus(); };
document.addEventListener("visibilitychange", function () { refresh().catch(function () { }); });
setInterval(tick, 1000); setInterval(function () { refresh().catch(function () { }); }, 60000);
(function () {
  if (typeof DecompressionStream === "undefined" || typeof BigInt === "undefined" || !crypto.subtle) { $("sorry").textContent = "هذا المتصفح قديم. حدّث هاتفك (iOS 16.4 أو أحدث)."; return; }
  var c = readCode(Q.get("c") || "") || readCode(keep("code") || ""); if (c) { $("code").value = shown(c); $("sorry").textContent = "نبحث عن المسجد…"; follow(c); }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () { });
})();
