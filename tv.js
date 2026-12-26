/*! © 2026 Ahmed Karachi (قراشي أحمد). All rights reserved. https://berguemzina-eng.github.io/Midhana-App/rights.html */
/* The screen of a mosque in a browser. The phone writes, this one shows. */
"use strict";
/* The right time, whatever the clock of the television says: the line to the phone tells it, now and then. */
var wrongBy = 0;
function now0() { return Date.now() - wrongBy; }
function heard(m) { try { var t = JSON.parse(m.data).time * 1000 + 500, d = Date.now() - t; if (t > 1.76e12) wrongBy = Math.abs(d) < 3000 ? 0 : d; } catch (e) { } }
var $ = function (i) { return document.getElementById(i); }, V = $("v");
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; for (var i = 3; i < arguments.length; i++) if (arguments[i]) e.appendChild(arguments[i]); return e; }

/* ---- What it knows ---- */
var C = { method: "auto", adj: [0, 0, 0, 0, 0, 0], iqama: [20, 15, 15, 7, 15], iqamaAt: [0, 0, 0, 0, 0], lasts: [12, 12, 12, 10, 14], jumua: 0, jumuas: [], seasons: [], jumuaLasts: 40, adhkarLasts: 6, theme: 3, hijri: 0, eid: 0, info: "", mosque: "", city: "", spot: null, hadith: true, weather: false, ramadan: true, tarawih: 0, tarawihNote: "", night: false, nightAfter: 60, nightBefore: 45, bell: true, names: true, feasts: 127, myfeasts: [], imams: {}, khatma: {}, helpers: [], book: {}, logo: "", photo: "", accent: 0, services: 0, table: "", notices: [], lessons: [], chosen: ["fajr", "ma-hassan2", "ma-hassan2", "ma-hassan2", "ma-hassan2"], clip: {}, seen: {}, since: "10m" };
try { var old = JSON.parse(localStorage.getItem("midhana") || "{}"); for (var k in old) C[k] = old[k]; } catch (e) { }
if (!C.id) C.id = secret(8);
if (!C.topic) { C.topic = "midhana-" + secret(16); C.code = secret(32); }
function save() { try { localStorage.setItem("midhana", JSON.stringify(C)); } catch (e) { } built = ""; }
var P = null, table = null;
function place() {
  if (P) return P; var s = C.spot || { lat: 40.4168, lng: -3.7038, zone: "Europe/Madrid", cc: "ES" };
  var by = { MA: "ma", EH: "ma", DZ: "dz", TN: "tn", FR: "fr", EG: "eg", LY: "eg", SD: "eg", SY: "eg", LB: "eg", PS: "eg", JO: "eg", IQ: "eg", SA: "sa", YE: "sa", PK: "pk", IN: "pk", BD: "pk", AF: "pk", US: "us", CA: "us", TR: "tr", KW: "kw", QA: "qa" };
  table = readTable(C.table);
  return (P = { lat: s.lat, lng: s.lng, zone: s.zone, method: C.method === "auto" ? by[(s.cc || "").toUpperCase()] || "mwl" : C.method, adj: C.adj, table: table });
}

/* ---- Looks: the same colours as the app ---- */
var TINTS = [["08222B", "0E313B", "2A5F69", "F6EFDF", "A9C2C1", "F0AE3C", "1D1503"], ["0A3327", "0F4132", "35755F", "F8F3E6", "B1CDBF", "F3C65A", "1F1803"], ["F4EDDF", "FFFDF7", "CDBD9E", "12313A", "5A6A66", "B4501E", "FFF8EC"], ["0C0E13", "161922", "2C313D", "ECE6D8", "A9A59B", "D9B36C", "1A1408"], ["0E2233", "163046", "274B68", "F0F5F8", "A9BECB", "FFB65C", "2A1600"], ["FBF8F0", "FFFFFF", "DDD4BF", "142A3C", "5B6873", "A63A22", "FFFFFF", "12509A"], ["F4E9CF", "FBF4E2", "B98A2E", "2C1D10", "6B5234", "A5271A", "F8EFD9", "1C3F7C"], ["FFFFFF", "F4F4F4", "C8C8C8", "0A0A0A", "5F5F5F", "007A38", "FFFFFF", "0A0A0A"], ["2A110F", "3B1A16", "7A4A34", "F8ECD9", "D6B49C", "E9BE6A", "2A1205"]];
var ACCENTS = [null, ["7FD08A", "1E6B34"], ["8CC0F5", "1B4F9C"], ["63D2C6", "0B6A66"], ["F59A83", "A83A22"], ["C3A6F0", "5B3A9C"], ["D5D9E0", "444B57"]];
function dress() {
  var t = TINTS[C.theme] || TINTS[3], light = parseInt(t[0].slice(0, 2), 16) > 128, a = ACCENTS[C.accent], s = document.documentElement.style;
  ["back", "panel", "edge", "text", "soft", "accent", "onfill"].forEach(function (k, i) { s.setProperty("--" + k, "#" + t[i]); });
  s.setProperty("--fill", "#" + (t[7] || t[5]));
  if (a) { var c = "#" + a[light ? 1 : 0]; s.setProperty("--accent", c); s.setProperty("--fill", c); s.setProperty("--onfill", light ? "#fff" : "#101418"); }
  picture(C.photo, function (u) { $("back").style.backgroundImage = u ? "url(" + u + ")" : ""; $("back").className = u ? "photo" : ""; });
}
function size() { var w = innerWidth, h = innerHeight; document.documentElement.style.fontSize = Math.min(w > h ? w / 192 : w / 108, w > h ? h / 108 : h / 192) + "px"; built = ""; }
addEventListener("resize", size);
/* The largest letters with which it still fits. */
function fit(e, most, least) { var lo = least, hi = most; for (var i = 0; i < 9; i++) { var m = (lo + hi) / 2; e.style.fontSize = m + "rem"; if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) hi = m; else lo = m; } e.style.fontSize = lo + "rem"; }

/* ---- Pictures: kept here, so that they are still there after a power cut ---- */
var urls = {}, base = new Promise(function (ok) { try { var r = indexedDB.open("midhana", 1); r.onupgradeneeded = function () { r.result.createObjectStore("pics"); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); }; } catch (e) { ok(null); } });
function kind(b) { return b[0] === 0x89 ? "image/png" : b[0] === 0x52 ? "image/webp" : "image/jpeg"; }
async function keep(id, bytes) { var b = new Blob([bytes], { type: kind(bytes) }); urls[id] = URL.createObjectURL(b); var d = await base; if (d) try { d.transaction("pics", "readwrite").objectStore("pics").put(b, id); } catch (e) { } }
function picture(id, then) {
  if (!id) return then(""); if (urls[id] !== undefined) return then(urls[id]);
  base.then(function (d) { if (!d) return then(""); var r = d.transaction("pics").objectStore("pics").get(id); r.onsuccess = function () { urls[id] = r.result ? URL.createObjectURL(r.result) : ""; then(urls[id]); }; r.onerror = function () { then(""); }; });
}
function tidy() { var used = [C.logo, C.photo]; C.notices.forEach(function (n) { used = used.concat(n.images || []); }); base.then(function (d) { if (!d) return; var s = d.transaction("pics", "readwrite").objectStore("pics"), r = s.getAllKeys(); r.onsuccess = function () { r.result.forEach(function (k) { if (used.indexOf(k) < 0 && String(k).indexOf("adhan:")) s.delete(k); }); }; }); }

/* ---- Words ---- */
var DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"], MONTHS = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
var MA = ["يناير", "فبراير", "مارس", "أبريل", "ماي", "يونيو", "يوليوز", "غشت", "شتنبر", "أكتوبر", "نونبر", "دجنبر"], DZ = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
var FARDS = ["الفجر", "الظهر", "العصر", "المغرب", "العشاء"];
function month(m) { return (C.spot && /DZ|TN/.test(C.spot.cc) ? DZ : MA)[m]; }
function hm(t) { return clock(t, place().zone); }
function left(ms) { var s = Math.floor((Math.max(0, ms) + 999) / 1000), h = Math.floor(s / 3600); return (h ? h + ":" : "") + two(Math.floor(s / 60) % 60) + ":" + two(s % 60); }
function mins(m) { return two(Math.floor(m / 60)) + ":" + two(m % 60); }
function money(n) { return "\u2066" + Math.abs(n).toString().replace(/\B(?=(\d{3})+$)/g, ",") + "\u2069"; }
function toDay(t) { var p = String(t).split("-"); return p.length === 3 ? Date.UTC(+p[0], p[1] - 1, +p[2]) : NaN; }
function mosque() { return C.mosque || (C.city ? "مسجد " + C.city : "المسجد"); }
function warm() { return C.weather && heat !== null ? "  ·  " + heat + "°" : ""; }
var heat = null, heatAt = 0;

/* ---- Notices ---- */
var peek = { id: "", until: 0 }, ahead = { what: "", until: 0 }, tara = null;
function sum(n) { if (!(n.goal > 0) && !(n.got > 0)) return ""; if (!(n.goal > 0)) return "جُمع " + money(n.got) + " " + n.coin; if (n.got >= n.goal) return "اكتمل المبلغ: " + money(n.got) + " " + n.coin + "، جزاكم الله خيرا"; return "جُمع " + money(n.got) + " من " + money(n.goal) + " " + n.coin; }
function line(n) { return [n.title, (n.text || "").replace(/\n/g, " ")].filter(Boolean).join(": "); }
function showing(now) {
  var z = place().zone, d = dayOf(now, z), bit = 1 << weekday(d), m = Math.floor((now + offset(z, now) - d) / MIN);
  return C.notices.filter(function (n) { return !n.hidden && n.from <= now && (!n.until || n.until > now) && (!n.days || n.days & bit) && (n.h1 === n.h2 || (n.h1 < n.h2 ? m >= n.h1 && m < n.h2 : m >= n.h1 || m < n.h2)) && (!n.halls || n.halls & 1) && (!n.tie || tieOn(now, n, place(), C)); });
}
function lessonsOf(now) { var p = place(), d = dayOf(now, p.zone), t = timesOf(d, p); return C.lessons.filter(function (l) { return l.day === weekday(d); }).map(function (l) { return [l, l.after >= 0 ? t[FARD[l.after]] : wall(d, l.at, p.zone)]; }).filter(function (x) { return x[1] > now; }); }
function lessonTime(l) { return l.after >= 0 ? "بعد صلاة " + FARDS[l.after] : "الساعة " + mins(l.at); }
function imam(d) { return ((C.imams.week || [])[weekday(d)]) || ""; }
function sermon(d) { while (weekday(d) !== 5) d += DAY; return (C.imams.khatib || []).filter(function (x) { return toDay(x.d) === d; })[0]; }
var KNOWN = [[9, 1, "رمضان"], [10, 1, "عيد الفطر"], [12, 9, "يوم عرفة"], [12, 10, "عيد الأضحى"], [1, 1, "رأس السنة الهجرية"], [1, 10, "عاشوراء"], [3, 12, "المولد النبوي"]], feastsKept = ["", []];
function feasts(d) {
  var key = [d, C.feasts, C.hijri, JSON.stringify(C.myfeasts)].join("/"); if (feastsKept[0] === key) return feastsKept[1];
  var l = [], on = KNOWN.filter(function (x, i) { return C.feasts >> i & 1; });
  if (on.length) for (var n = 0; n < 356; n++) { var h = hijri(d + n * DAY, C.hijri); on.forEach(function (x) { if (x[0] === h[1] && x[1] === h[0]) l.push([x[2], n]); }); }
  C.myfeasts.forEach(function (x) { var n = Math.round((toDay(x.d) - d) / DAY); if (n >= 0 && n <= 400) l.push([x.n, n]); });
  l.sort(function (a, b) { return a[1] - b[1]; }); feastsKept = [key, l]; return l;
}
function inDays(n) { return n === 0 ? "اليوم" : n === 1 ? "غدا" : n === 2 ? "بعد يومين" : n <= 10 ? "بعد " + n + " أيام" : "بعد " + n + " يوما"; }
function helpersOf(d) { return C.helpers.map(function (t) { return [t.t, (t.w || [])[weekday(d)]]; }).filter(function (x) { return x[1]; }); }
function bookOf(d) { if (!C.book.show) return null; var l = (C.book.l || []).filter(function (x) { return toDay(x.d) <= d; }); if (!l.length) return null; var last = new Date(Math.max.apply(null, l.map(function (x) { return toDay(x.d); }))); return { y: last.getUTCFullYear(), m: last.getUTCMonth(), l: l.filter(function (x) { var q = new Date(toDay(x.d)); return q.getUTCFullYear() === last.getUTCFullYear() && q.getUTCMonth() === last.getUTCMonth(); }) }; }

/* ---- Views. Each is drawn once and then only its moving parts change ---- */
var built = "", moving = [];
function show(key, make) { if (built === key) return; built = key; moving = []; V.textContent = ""; V.className = ""; make(); }
function live(e, f) { e.textContent = f(); moving.push([e, f]); return e; }
function clk() { return hm(now0()); }
function foot(st) { var r = el("div", "foot"); r.appendChild(live(el("span", "n"), clk)); r.appendChild(el("span", "t", (st.friday ? "الجمعة" : FARDS[st.i]) + " " + hm(st.at))); V.appendChild(r); }
function heading(d) {
  var h = el("header"), n = el("div", "name t"), t = el("span", "fitline", mosque());
  if (C.logo) { var g = el("img"); picture(C.logo, function (u) { if (u) { g.src = u; n.insertBefore(g, t); } }); }
  n.appendChild(t); h.appendChild(n); var x = hijri(d, C.hijri), q = new Date(d);
  h.appendChild(el("div", "dates s", x[0] + " " + MONTHS[x[1] - 1] + " " + x[2] + " هـ", el("small", "", DAYS[weekday(d)] + " " + q.getUTCDate() + " " + month(q.getUTCMonth()) + " " + q.getUTCFullYear() + warm()))); V.appendChild(h);
}
function big(text, cls, most, least) { var e = el("div", "big " + cls, text); V.appendChild(e); setTimeout(function () { fit(e, most, least || 3); }, 0); return e; }
function rows(l) { var b = el("div", "list"); l.forEach(function (x, i) { b.appendChild(el("div", "row" + (x[2] ? " on" : ""), null, el("span", "fitline", x[0]), el("span", "fitline", x[1]))); }); V.appendChild(b); }

function main(now, st, d, strip) {
  heading(d); var p = place(), t = timesOf(d, p), m = el("div", "mid"), c = el("div", "clock n"); m.appendChild(c);
  var a = el("span"), s = el("small"); c.appendChild(live(a, clk)); c.appendChild(live(s, function () { return two(Math.floor(now0() / 1000) % 60); }));
  m.appendChild(el("div", "left", "بقي على أذان " + (st.friday ? "الجمعة" : FARDS[st.i]), live(el("b", "n"), function () { return left(st.at - now0()); })));
  var f = d; while (weekday(f) !== 5) f += DAY; var side = el("div", "side"); side.appendChild(el("span", "", "الشروق", el("b", "n", hm(t[1]))));
  var fr = sermonsOf(f, timesOf(f, p), p, C);
  if (fr.length > 1) { var fn = el("i"), ft = el("b", "n"), turn = function () { return Math.floor(now0() / 6000) % fr.length; }; fn.style.fontStyle = "normal"; side.appendChild(el("span", "", null, live(fn, function () { return "الجمعة " + ["الأولى", "الثانية", "الثالثة", "الرابعة"][turn()]; }), live(ft, function () { return hm(fr[turn()]); }))); }
  else side.appendChild(el("span", "", "الجمعة", el("b", "n", C.jumua ? mins(C.jumua) : hm(timesOf(f, p)[2]))));
  if (C.ramadan && hijri(d, C.hijri)[1] === 9) side.appendChild(el("span", "", "الإمساك", el("b", "n", hm(t[0] - 10 * MIN))));
  m.appendChild(side); V.appendChild(m);
  var five = el("div", "five"); FARDS.forEach(function (n, i) { five.appendChild(el("div", "p" + (st.i === i ? " on" : ""), null, el("h3", "t", n), el("b", "n", hm(t[FARD[i]])), el("i", "", "الإقامة " + hm(iqamaOf(d, t, i, p, C))))); }); V.appendChild(five);
  if (strip) { var e = el("div", "strip", strip); V.appendChild(e); setTimeout(function () { fit(e, 5.4, 2.6); }, 0); }
}
function counting(label, until, words, who, d) {
  heading(d); var m = el("div", "mid"); if (who) m.appendChild(el("div", "s", who)).style.cssText = "font-size:4.8rem;color:var(--accent)";
  m.appendChild(el("div", "sub", label)).style.fontSize = "6.6rem"; m.appendChild(live(el("div", "count n"), function () { return left(until - now0()); })); m.appendChild(live(el("div", "n"), clk)).style.fontSize = "8rem"; V.appendChild(m);
  V.appendChild(el("div", "a", words)).style.cssText = "text-align:center;font-size:4.8rem;line-height:1.7;flex:none";
}
function notice(n, st) {
  if (n.kind === "nikah" || n.kind === "aqiqa") if (!(n.images || []).length && !n.qr) { var j = el("div", "joy"), z = el("div", "big s", n.text); if (n.title) j.appendChild(el("div", "t", n.title)); j.appendChild(z); V.appendChild(j); setTimeout(function () { fit(z, 11, 3); }, 0); foot(st); return; }
  var ids = n.images || [], said = n.text || sum(n) || n.qr;
  if (n.title && (said || !ids.length)) V.appendChild(el("div", "head t", n.title));
  var box = el("div", "shot" + (ids.length && !said ? " only" : "")), w = el("div", "words");
  if (ids.length) { var pic = el("div", "pic"); box.appendChild(pic); ids.forEach(function (i) { picture(i, function () { }); }); moving.push([pic, function () { var u = urls[ids[Math.floor(now0() / 6000) % ids.length]]; var v = u ? "url(" + u + ")" : ""; if (pic.style.backgroundImage !== v) pic.style.backgroundImage = v; return null; }]); }
  if (n.text) { var e = el("div", "big s", n.text); w.appendChild(e); setTimeout(function () { fit(e, 15, 3); }, 0); }
  var q = n.qr ? qr(n.qr) : null; if (q) { var c = el("canvas", "qr"); c.width = c.height = q.length + 8; var g = c.getContext("2d"); q.forEach(function (r, y) { r.forEach(function (b, x) { if (b) g.fillRect(x + 4, y + 4, 1, 1); }); }); w.appendChild(c); }
  if (sum(n)) { w.appendChild(el("div", "sub s", sum(n))); if (n.goal > 0) { var b = el("div"); b.style.width = Math.min(100, 100 * n.got / n.goal) + "%"; w.appendChild(el("div", "gauge", null, b)); } }
  if (said) box.appendChild(w); V.appendChild(box); foot(st);
}
var PAGES = {
  hadith: function (now, st) { var x = DATA.hadith[Math.floor(now / 300000) % DATA.hadith.length]; V.appendChild(el("div", "sub s", "قال رسول الله صلى الله عليه وسلم")).style.color = "var(--accent)"; big("«" + x[0] + "»", "a", 15); V.appendChild(el("div", "sub", x[1])); foot(st); },
  names: function (now, st, d) { var x = DATA.names[mod(Math.floor(d / DAY), DATA.names.length)]; V.appendChild(el("div", "sub s", "ولله الأسماء الحسنى فادعوه بها")).style.color = "var(--accent)"; big(x[0], "a", 32); V.appendChild(el("div", "sub s", x[1])).style.fontSize = "6rem"; foot(st); },
  feasts: function (now, st, d) { V.appendChild(el("div", "head t", "المناسبات القادمة")); rows(feasts(d).slice(0, 5).map(function (x, i) { return [x[0], inDays(x[1]), i === 0]; })); foot(st); },
  imams: function (now, st, d) { V.appendChild(el("div", "head t", "إمامة المسجد")); var l = [], s = sermon(d); if (imam(d)) l.push(["إمام اليوم", imam(d)]); if (s) { l.push(["خطيب الجمعة", s.n || s.t]); if (s.n && s.t) l.push(["موضوع الخطبة", s.t]); } rows(l); foot(st); },
  helpers: function (now, st, d) { V.appendChild(el("div", "head t", "في خدمة بيت الله اليوم")); rows(helpersOf(d)); V.appendChild(el("div", "sub a", "جزاهم الله خيرا")); foot(st); },
  week: function (now, st, d) { V.appendChild(el("div", "head t", "دروس الأسبوع")); rows(C.lessons.slice(0, 7).map(function (l) { return [DAYS[l.day] + ": " + l.title + (l.who ? "، " + l.who : ""), lessonTime(l), l.day === weekday(d)]; })); foot(st); },
  book: function (now, st, d) {
    var b = bookOf(d); if (!b) return foot(st); var c = C.book.c || "", into = 0, out = 0, by = {}; b.l.forEach(function (x) { if (x.s > 0) into += x.s; else out -= x.s; var k = (x.s > 0 ? "+" : "−") + (x.t || (x.s > 0 ? "تبرعات" : "مصاريف أخرى")); by[k] = (by[k] || 0) + x.s; });
    V.appendChild(el("div", "head t", "حساب المسجد، " + month(b.m) + " " + b.y)); V.appendChild(el("div", "cells", null, el("div", "", "المداخيل", el("b", "s", money(into) + " " + c)), el("div", "", "المصاريف", el("b", "s", money(out) + " " + c)), el("div", "on", "الباقي", el("b", "s", (into < out ? "−" : "") + money(into - out) + " " + c))));
    rows(Object.keys(by).sort(function (x, y) { return Math.abs(by[y]) - Math.abs(by[x]); }).slice(0, 4).map(function (k) { return [k.slice(1), k[0] + " " + money(by[k]) + " " + c]; })); foot(st);
  },
  khatma: function (now, st) {
    var l = C.khatma.l || [], done = l.filter(function (x) { return x.s === 2; }).length, free = l.filter(function (x) { return !x.s; }).length; V.appendChild(el("div", "head t", C.khatma.t || "ختمة المسجد"));
    V.appendChild(el("div", "sub s", done === 60 ? "تمت الختمة بحمد الله، تقبل الله منا ومنكم" : "قُرئ " + done + " من 60 حزبا" + (free ? "  ·  بقي " + free + " لمن يريد أن يأخذ حزبا" : "  ·  أُخذت كل الأحزاب")));
    var g = el("div", "grid"); l.forEach(function (x, i) { g.appendChild(el("div", "n k" + (x.s || 0), i + 1, x.n ? el("small", "fitline", x.n) : null)); }); V.appendChild(g); foot(st);
  }
};
function extras(d) { var l = []; if (imam(d) || sermon(d)) l.push("imams"); if (C.khatma.l) l.push("khatma"); if (helpersOf(d).length) l.push("helpers"); if (bookOf(d)) l.push("book"); if (C.names) l.push("names"); if (feasts(d).length) l.push("feasts"); return l; }

function draw(now) {
  var p = place(), d = dayOf(now, p.zone), st = stageOf(now, p, C), pk = now < peek.until ? C.notices.filter(function (n) { return n.id === peek.id; })[0] : null;
  announce(now, st); film(now, st, d);
  if (pk && pk.kind === "now" && st.is !== "praying" && st.is !== "adhan") return show("now/" + pk.id, function () { var f = el("div", "full urgent"); f.appendChild(el("div", "t", pk.title)).style.fontSize = "15rem"; f.appendChild(el("div", "s", pk.text)).style.cssText = "font-size:9rem;white-space:pre-line"; f.appendChild(live(el("div", "n"), clk)).style.fontSize = "8rem"; V.appendChild(f); });
  if (st.is === "adhan") return show("adhan/" + st.at, function () { V.appendChild(el("div", "full", null, el("div", "", "حان الآن وقت صلاة"), el("div", "t", FARDS[st.i]), live(el("div", "n"), clk))); var k = V.firstChild.children; k[0].style.fontSize = "7rem"; k[1].style.fontSize = "26rem"; k[2].style.fontSize = "15rem"; });
  if (st.is === "before") return show("before/" + st.iqama, function () { var s = st.friday ? sermon(d) : null; counting(st.turn ? "الخطبة " + ["الأولى", "الثانية", "الثالثة", "الرابعة"][st.turn - 1] + " بعد" : st.friday ? "خطبة الجمعة بعد" : "إقامة صلاة " + FARDS[st.i] + " بعد", st.iqama, DATA.dua, st.friday ? (s ? [s.n, s.t].filter(Boolean).join("  ·  ") : "") : imam(d) ? "الإمام: " + imam(d) : "", d); });
  if (st.is === "praying") {
    var first = !st.friday && now - st.since < 40000;
    return show("praying/" + st.since + first, function () {
      var f = el("div", first ? "full" : "dark"); V.appendChild(f);
      if (first) { f.appendChild(el("div", "t", "أقيمت الصلاة")).style.fontSize = "20rem"; f.appendChild(el("div", "s", "المرجو إغلاق الهواتف")).style.fontSize = "10rem"; f.appendChild(el("div", "a", "«سوّوا صفوفكم، فإن تسوية الصفوف من تمام الصلاة»")).style.fontSize = "7rem"; }
      else { f.appendChild(el("div", st.friday ? "a" : "t", st.friday ? "«إذا قلت لصاحبك يوم الجمعة أنصت والإمام يخطب فقد لغوت»" : "المرجو إغلاق الهواتف")).style.fontSize = "10rem"; f.appendChild(live(el("div", "n dim"), clk)).style.cssText = "font-size:9rem;margin-top:6rem"; }
    });
  }
  if (st.is === "adhkar") { var l = DATA.adhkar, k = Math.floor((now - st.since) / 20000) % l.length; return show("adhkar/" + k, function () { V.appendChild(el("div", "head t", "أذكار بعد الصلاة")); big(l[k][0], "a", 15); V.appendChild(el("div", "sub", (l[k][1] > 1 ? l[k][1] + " مرة  ·  " : "") + l[k][2])); V.appendChild(live(el("div", "n"), clk)).style.cssText = "text-align:center;font-size:9rem"; }); }
  if (tara && now < tara.until) return show("tara/" + JSON.stringify(tara), function () { var f = el("div", "dark"); f.appendChild(el("div", "t dim", "صلاة التراويح")).style.fontSize = "8rem"; f.appendChild(el("div", "n", tara.r)).style.cssText = "font-size:36rem;line-height:1.1"; f.appendChild(el("div", "s", "من " + tara.of + " ركعة")).style.fontSize = "8rem"; if (tara.h) f.appendChild(el("div", "dim", tara.h)).style.fontSize = "6rem"; f.appendChild(live(el("div", "n dim"), clk)).style.fontSize = "7rem"; V.appendChild(f); });
  if (night(now) && now > ahead.until && !pk) { var m = Math.floor(now / MIN); return show("sleep/" + m, function () { var f = el("div", "dark"), c = el("div", "n", clk()); c.style.cssText = "position:absolute;color:#3a3a36;font-size:8rem;left:" + (20 + m * 7 % 11 * 5) + "%;top:" + (20 + m * 5 % 13 * 4) + "%"; f.appendChild(c); V.appendChild(f); }); }
  var ls = lessonsOf(now), list = showing(now), full = list.filter(function (n) { return n.full; }).concat(ls.filter(function (x) { return x[1] - now < 30 * MIN; }).map(function (x) { return { id: "l" + x[1], title: "بعد قليل", text: [x[0].title, x[0].who, lessonTime(x[0])].filter(Boolean).join("\n") }; }));
  if (now < ahead.until && PAGES[ahead.what]) return show("a/" + ahead.what, function () { PAGES[ahead.what](now, st, d); });
  if (pk && pk.full) return show("n/" + pk.id, function () { notice(pk, st); });
  var fast = C.ramadan && hijri(dayOf(st.at, p.zone), C.hijri)[1] === 9;
  if (fast && st.i === 3 && st.at - now < 60 * MIN) return show("iftar/" + st.at, function () { counting("بقي على الإفطار", st.at, "ذهب الظمأ وابتلّت العروق وثبت الأجر إن شاء الله", "", d); });
  if (fast && st.i === 0 && st.at - 10 * MIN > now && st.at - now < 100 * MIN) return show("suhoor/" + st.at, function () { counting("بقي على الإمساك", st.at - 10 * MIN, "«تسحّروا فإن في السحور بركة»", "", d); });
  if (!pk && st.at - now > 3 * MIN) {
    var more = extras(d), s = Math.floor(now / 1000);
    if (full.length) { var turn = Math.floor(s / 45) % (full.length + more.length); if (s % 45 < 30) return turn < full.length ? show("n/" + full[turn].id + st.at, function () { notice(full[turn], st); }) : show("p/" + more[turn - full.length] + d + st.at, function () { PAGES[more[turn - full.length]](now, st, d); }); }
    else {
      if (more.length && s % 150 >= 110 && s % 150 < 135) { var x = more[Math.floor(s / 150) % more.length]; return show("p/" + x + d + st.at, function () { PAGES[x](now, st, d); }); }
      if (C.lessons.length && s % 300 >= 210 && s % 300 < 235) return show("p/week" + d + st.at, function () { PAGES.week(now, st, d); });
      if (C.hadith && s % 300 < 25) return show("p/hadith" + Math.floor(s / 300), function () { PAGES.hadith(now, st, d); });
    }
  }
  var strips = pk ? [line(pk)] : list.filter(function (n) { return !n.full && line(n); }).map(line).concat(ls.map(function (x) { return "درس اليوم: " + x[0].title + (x[0].who ? "، " + x[0].who : "") + "، " + lessonTime(x[0]); }));
  var strip = strips.length ? strips[Math.floor(now / 12000) % strips.length] : "";
  show("main/" + d + "/" + st.at + "/" + strip + warm(), function () { main(now, st, d, strip); });
}
function night(now) { return C.night && asleep(now, place(), C, C.nightAfter, C.nightBefore); }

/* ---- Sound ---- */
var player = new Audio(), sounding = "", awake = false, ctx = null, rung = 0, called = 0, SOUNDS = [{ id: "fajr", name: "أذان الفجر (الدوحة)", url: "tv-fajr.mp3" }];
player.preload = "auto"; player.onended = function () { sounding = ""; };
fetch("adhans.json").then(function (r) { return r.json(); }).then(function (l) { l.forEach(function (a) { SOUNDS.push({ id: a.key, name: a.name, url: a.url, db: a.db || 0, from: a.from || 0 }); }); hoard(); }).catch(function () { });
/* The chosen adhans are kept here too: they have to sound also on the day there is no internet. */
var hoarding = false;
async function hoard() {
  if (hoarding) return; hoarding = true;
  for (var i = 0; i < 5; i++) {
    var s = SOUNDS.filter(function (x) { return x.id === C.chosen[i]; })[0]; if (!s || s.mine) continue;
    try { var d = await base, key = "adhan:" + s.id, b = d && await new Promise(function (ok) { var r = d.transaction("pics").objectStore("pics").get(key); r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); }; });
      if (!b) { var r = await fetch(s.url); if (!r.ok) continue; b = await r.blob(); if (d && b.size < 3e7) d.transaction("pics", "readwrite").objectStore("pics").put(b, key); }
      s.url = URL.createObjectURL(b); s.mine = true; } catch (e) { }
  }
  hoarding = false;
}
function play(id) {
  var s = SOUNDS.filter(function (x) { return x.id === id; })[0] || SOUNDS[0]; sounding = s.id; player.src = s.url; player.volume = Math.min(1, Math.pow(10, Math.min(0, s.db || 0) / 20)); if (s.from) player.currentTime = s.from;
  var r = player.play(); if (r) r.catch(function () { if (sounding) { sounding = ""; bell(); } if (!awake) $("hint").style.display = "block"; });
}
function hush() { player.pause(); sounding = ""; }
function bell() { if (!ctx) return; [523.25, 659.25, 783.99].forEach(function (hz, i) { var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + 0.05 + i * 0.42; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.28, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 2); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 2.1); }); }
/* The sound only comes on its minute: never when the page is opened in the middle of it. */
function announce(now, st) {
  if (st.is === "adhan" && called !== st.at) { called = st.at; if (now - st.at < 20000) play(C.chosen[st.i]); }
  if (st.is === "praying" && !st.friday && rung !== st.since) { rung = st.since; if (C.bell && now - st.since < 5000) bell(); }
}
function wake() {
  awake = true; $("hint").style.display = "none"; $("pair").style.display = "none"; pairing(false);
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch (e) { }
  // A breath of silence with the finger still on the button, and the adhan is allowed later.
  try { player.muted = true; player.src = "tv-fajr.mp3"; var r = player.play(); var off = function () { player.pause(); player.muted = false; }; if (r) r.then(off, off); else off(); } catch (e) { }
  var f = document.documentElement; try { if (!document.fullscreenElement && f.requestFullscreen) { var q = f.requestFullscreen(); if (q) q.catch(function () { }); } } catch (e) { }
  light();
}
function light() { try { if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(function () { }); } catch (e) { } }
document.addEventListener("visibilitychange", function () { if (!document.hidden) light(); });

/* ---- YouTube ---- */
var tube = null, liveId = "", tubeLost = "", nextAt = 0, fresh = false, againAt = 0, clipWait = "", api = null;
function film(now, st, d) {
  var c = C.clip.file ? C.clip : null, due = c && (tube && !tube.live || now >= nextAt);
  if (c && !nextAt) { nextAt = now + c.every * MIN; due = false; }
  clipWait = !due ? "" : st.is === "adhan" || sounding ? "adhan" : st.is !== "waiting" || (tara && now < tara.until) ? "prayer" : st.at - now <= MIN ? "adhan" : fresh ? "now" : liveId ? "camera" : night(now) ? "night" : "now";
  var want = clipWait === "now" ? c.file.slice(3) : liveId && now >= againAt && /waiting|adhkar|praying/.test(st.is) && !(tara && now < tara.until) ? liveId : "", isLive = clipWait !== "now";
  if (tube && tube.id === want && tube.live === isLive) { if (tube.still && now - tube.still > 100000) lose("late"); return; }
  if (tube && !tube.live) played(); shut(); if (want) start(want, isLive, isLive || c.sound);
}
function played() { fresh = false; if (C.clip.every > 0) nextAt = now0() + C.clip.every * MIN; else { C.clip = {}; save(); } }
function shut() { if (!tube) return; try { if (tube.p) tube.p.destroy(); } catch (e) { } tube = null; $("film").style.display = "none"; $("film").textContent = ""; }
function lose(why) { var t = tube; if (why) tubeLost = why; shut(); if (!t) return; if (!t.live) played(); else if (why === "late" || why === "net") againAt = now0() + MIN; else liveId = ""; }
function start(id, isLive, sound) {
  var t = tube = { id: id, live: isLive, still: now0() }, box = el("div"); $("film").appendChild(box); $("film").style.display = "block";
  if (!api) api = new Promise(function (ok, no) { window.onYouTubeIframeAPIReady = ok; var s = el("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = function () { api = null; no(); }; document.head.appendChild(s); });
  api.then(function () {
    if (tube !== t) return;
    t.p = new YT.Player(box, { width: "100%", height: "100%", videoId: id, playerVars: { autoplay: 1, controls: 0, rel: 0, fs: 0, disablekb: 1, playsinline: 1, iv_load_policy: 3, hl: "ar", mute: sound && awake ? 0 : 1, origin: location.origin }, events: {
      onReady: function (e) { if (sound && awake) { e.target.unMute(); e.target.setVolume(100); } e.target.playVideo(); },
      onStateChange: function (e) { if (tube !== t) return; if (e.data === 0) lose(""); else if (e.data === 1) { t.still = 0; tubeLost = ""; } else if (!t.still) t.still = now0(); },
      onError: function (e) { if (tube === t) lose(e.data === 100 || e.data === 2 ? "gone" : e.data === 101 || e.data === 150 ? "owner" : "web"); } } });
  }, function () { if (tube === t) lose("net"); });
}

/* ---- Orders ---- */
function text(t, n) { return String(t || "").replace(/\r/g, "").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, n || 600); }
function within(n, a, b) { n = Math.round(+n || 0); return Math.min(b, Math.max(a, n)); }
function numbers(v, k, size, a, b) { if (Array.isArray(v[k]) && v[k].length === size) C[k] = v[k].map(function (x) { return within(x, a, b); }); }
function set(v) {
  if ("mosque" in v) C.mosque = text(v.mosque, 60).replace(/\n/g, " ");
  if (v.method === "auto" || DATA.methods[v.method]) C.method = v.method;
  numbers(v, "iqama", 5, 0, 90); numbers(v, "iqamaAt", 5, 0, 1439); numbers(v, "lasts", 5, 1, 90); numbers(v, "adj", 6, -60, 60);
  if (Array.isArray(v.jumuas)) C.jumuas = v.jumuas.slice(0, 3).map(function (x) { return within(x, 0, 1439); }).filter(Boolean).sort(function (a, b) { return a - b; });
  if (Array.isArray(v.seasons)) C.seasons = v.seasons.slice(0, 6).filter(function (s) { return s && Array.isArray(s.a) && s.a.length === 5 && Array.isArray(s.h) && s.h.length === 5; }).map(function (s) { return { n: text(s.n, 30), r: !!s.r, f: within(s.f, 0, 1231), t: within(s.t, 0, 1231), a: s.a.map(function (x) { return within(x, 0, 90); }), h: s.h.map(function (x) { return within(x, 0, 1439); }) }; });
  if ("tableYear" in v) C.tableYear = within(v.tableYear, 0, 2200);
  [["jumua", 0, 1439], ["eid", 0, 1439], ["jumuaLasts", 5, 180], ["adhkarLasts", 0, 60], ["theme", 0, 8], ["accent", 0, 6], ["services", 0, 4095], ["hijri", -3, 3], ["feasts", 0, 127], ["nightAfter", 0, 300], ["nightBefore", 0, 180], ["tarawih", 0, 1439]].forEach(function (x) { if (x[0] in v) C[x[0]] = within(v[x[0]], x[1], x[2]); });
  ["hadith", "weather", "ramadan", "night", "bell", "names"].forEach(function (k) { if (k in v) C[k] = !!v[k]; });
  if ("info" in v) C.info = text(v.info, 400); if ("tarawihNote" in v) C.tarawihNote = text(v.tarawihNote, 80);
  ["logo", "photo"].forEach(function (k) { if (k in v && /^([0-9a-f]{12})?$/.test(v[k])) C[k] = v[k]; });
  if (v.place && Math.abs(v.place.lat) <= 90 && Math.abs(v.place.lng) <= 180) {
    if (C.spot && !("table" in v) && (Math.abs(C.spot.lat - v.place.lat) > 0.3 || Math.abs(C.spot.lng - v.place.lng) > 0.3)) C.table = "";
    C.spot = { lat: +v.place.lat, lng: +v.place.lng, zone: text(v.place.zone, 60), cc: text(v.place.cc, 2) }; C.city = text(v.place.city, 60);
  }
  if ("table" in v) C.table = writeTable(readTable(v.table)); if (v.tableAdd) C.table = writeTable(readTable(v.tableAdd, readTable(C.table) || {}));
  if (Array.isArray(v.myfeasts)) C.myfeasts = v.myfeasts.slice(0, 20).map(function (x) { return { n: text(x.n, 60), d: String(x.d) }; }).filter(function (x) { return x.n && !isNaN(toDay(x.d)); });
  if (v.imams) C.imams = { week: (v.imams.week || []).slice(0, 7).map(function (x) { return text(x, 50); }), khatib: (v.imams.khatib || []).slice(0, 60).map(function (x) { return { d: String(x.d), n: text(x.n, 50), t: text(x.t, 80) }; }) };
  if (v.khatma) C.khatma = v.khatma.l ? { t: text(v.khatma.t, 60), l: v.khatma.l.slice(0, 60).map(function (x) { return { n: text(x.n, 40), s: within(x.s, 0, 2) }; }) } : {};
  if (v.book) C.book = { c: text(v.book.c, 12), show: !!v.book.show, l: (v.book.l || []).slice(0, 200).map(function (x) { return { d: String(x.d), t: text(x.t, 60), s: within(x.s, -1e9, 1e9) }; }).filter(function (x) { return x.s && !isNaN(toDay(x.d)); }) };
  if (Array.isArray(v.helpers)) C.helpers = v.helpers.slice(0, 8).map(function (x) { return { t: text(x.t, 40), w: (x.w || []).slice(0, 7).map(function (n) { return text(n, 40); }) }; }).filter(function (x) { return x.t; });
  P = null; heatAt = 0; dress();
}
async function obey(o, code) {
  var now = now0(), l = C.notices, old = l.filter(function (n) { return n.id === o.id; })[0];
  switch (o.cmd) {
    case "state": case "ping": return true;
    case "shot": return true;
    case "set": set(o.values || {}); tidy(); return true;
    case "notice": {
      var im = (o.images || []).slice(0, 10), title = text(o.title, 80).replace(/\n/g, " "), body = text(o.text), keepOld = o.keep && old, wait = within(o.wait, 0, 576000) * MIN, m = within(o.minutes, 0, 576000);
      if (!title && !body && !im.length) return false;
      var n = { id: text(o.id, 32) || secret(6), text: body, title: title, kind: String(o.kind || "").replace(/[^a-z]/g, "").slice(0, 12), images: im, image: im[0] || "", qr: text(o.qr, 300), days: o.days & 127, h1: within(o.h1, 0, 1439), h2: within(o.h2, 0, 1439), goal: within(o.goal, 0, 1e9), got: within(o.got, 0, 1e9), coin: text(o.coin, 12), hidden: !!(keepOld && old.hidden), by: text(o.by, 40) || (old ? old.by : ""), from: keepOld ? old.from : wait ? now + wait : 0, until: keepOld ? old.until : m ? now + wait + m * MIN : 0 };
      n.full = !!o.full || im.length > 0 || !!n.qr || n.goal > 0;
      C.notices = (old ? l.map(function (x) { return x.id === n.id ? n : x; }) : [n].concat(l)).slice(0, 40); if (n.from <= now && !n.hidden) { peek = { id: n.id, until: now + 30000 }; ahead.until = 0; } tidy(); return true;
    }
    case "hide": if (old) old.hidden = !!o.on; return true;
    case "got": if (old) { old.got = within(o.got, 0, 1e9); peek = { id: old.id, until: now + 20000 }; } return true;
    case "move": if (!old) return false; l = l.filter(function (x) { return x !== old; }); l.splice(within(o.to, 0, l.length), 0, old); C.notices = l; return true;
    case "show": if (!old) return false; peek = { id: old.id, until: now + within(o.seconds || 60, 5, 1800) * 1000 }; ahead.until = 0; return true;
    case "unshow": peek.until = 0; return true;
    case "unnotice": C.notices = l.filter(function (x) { return x !== old; }); tidy(); return true;
    case "clear": C.notices = []; tidy(); return true;
    case "lessons": C.lessons = (o.list || []).slice(0, 30).map(function (x) { return { day: within(x.day, 0, 6), after: within(x.after, -1, 4), at: within(x.at, 0, 1439), title: text(x.title, 80), who: text(x.who, 60) }; }).filter(function (x) { return x.title; }).sort(function (a, b) { return a.day - b.day; }); return true;
    case "ahead": ahead = { what: PAGES[o.what] ? o.what : "feasts", until: now + 30000 }; return true;
    case "bell": bell(); return true;
    case "tara": tara = o.on ? { r: within(o.r, 0, 40), of: within(o.of, 2, 40), h: text(o.h, 60), until: now + 7200000 } : null; return true;
    case "hizb": if (!C.khatma.l || !C.khatma.l[o.i]) return false; C.khatma.l[o.i] = { n: text(o.n, 40), s: within(o.s, 0, 2) }; return true;
    case "sound": if (!SOUNDS.some(function (s) { return s.id === o.id; })) return false; for (var i = 0; i < 5; i++) if (o.fard === undefined || o.fard < 0 || o.fard === i) C.chosen[i] = o.id; hoard(); return true;
    case "test": play(o.id || C.chosen[1]); return true;
    case "silence": hush(); return true;
    case "tube": if (!/^[\w-]{11}$/.test(o.v)) return false; tubeLost = ""; againAt = 0; if (o.live) liveId = o.v; else { liveId = ""; if (tube) shut(); C.clip = { file: "yt:" + o.v, every: within(o.every, 0, 1440), sound: !!o.sound, title: text(o.title, 120) }; nextAt = now; fresh = true; } return true;
    case "unclip": if (tube && !tube.live) shut(); C.clip = {}; return true;
    case "camera": { var y = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|live\/|shorts\/|embed\/))([\w-]{11})/i.exec(o.url || ""); if (!o.url) { liveId = ""; return true; } if (!y) return false; liveId = y[1]; tubeLost = ""; againAt = 0; return true; }
    case "say": { if (!o.url || !awake || sounding) return false; var st = stageOf(now, place(), C).is; if (st === "adhan" || st === "praying") return false; var b = await fetched(o.url, code), a = new Audio(URL.createObjectURL(new Blob([b], { type: "audio/mp4" }))), times = within(o.times || 1, 1, 3); a.onended = function () { if (--times > 0) a.play(); }; a.play().catch(function () { }); return true; }
  }
  return false;
}
function state() {
  var s = { ok: true, id: C.id, web: true, board: 3, tubes: true, extras: 3, clock: { sure: true, wrong: Math.round(wrongBy / 1000) }, now: now0(), camera: liveId ? "yt:" + liveId : "", tubeLost: tubeLost, clipLost: "", clipWait: clipWait, clip: C.clip, phones: [], tara: tara && now0() < tara.until ? { on: true, r: tara.r, of: tara.of, h: tara.h } : {}, spot: C.spot || {}, mosque: mosque(), sounds: SOUNDS.map(function (x) { return { id: x.id, name: x.name, own: false, key: x.id }; }) };
  ["city", "method", "adj", "iqama", "iqamaAt", "lasts", "jumua", "jumuas", "seasons", "tableYear", "jumuaLasts", "adhkarLasts", "theme", "accent", "hijri", "eid", "info", "hadith", "weather", "ramadan", "tarawih", "tarawihNote", "night", "nightAfter", "nightBefore", "bell", "names", "feasts", "myfeasts", "imams", "khatma", "helpers", "book", "logo", "photo", "services", "table", "notices", "lessons", "chosen"].forEach(function (k) { s[k] = C[k]; });
  var t = readTable(C.table) || {}, months = {}; s.tableDays = Object.keys(t).length; Object.keys(t).forEach(function (i) { months[Math.floor(i / 31) + 1] = 1; }); s.tableMonths = Object.keys(months).map(Number); return s;
}
async function fetched(url, code) { if (url.indexOf(HOST + "file/") !== 0) throw new Error("not from the relay"); var r = await fetch(url); if (!r.ok) throw new Error("relay"); return open(code, new Uint8Array(await r.arrayBuffer())); }

/* ---- The line ---- */
var lines = {};
function listen(name, topic, code, since) {
  hang(name); var e = new EventSource(HOST + topic + "/sse?since=" + since); lines[name] = e;
  e.addEventListener("open", function (m) { if (m.data) heard(m); }); e.addEventListener("keepalive", heard);
  e.onmessage = function (m) { chain = chain.then(function () { return take(name, topic, code, m.data); }).catch(function () { }); };
}
function hang(name) { if (lines[name]) { lines[name].close(); delete lines[name]; } }
var chain = Promise.resolve();
async function take(name, topic, code, data) {
  var m = JSON.parse(data); if (m.event !== "message") return; if (name === "main") { C.since = m.id; }
  var t = m.attachment ? await (await fetch(m.attachment.url)).text() : m.message, o; try { o = JSON.parse(new TextDecoder().decode(await open(code, unb64(t)))); } catch (e) { return; }
  // Each phone numbers its orders with the time, so an old one cannot be played again.
  if (!o.from || o.t <= (C.seen[o.from] || 0) || !o.order) return; C.seen[o.from] = o.t; var ok = false, q = o.order;
  try { for (var i = 0; i < (q.files || []).length && i < 10; i++) if (/^[0-9a-f]{12}$/.test(q.files[i].id)) await keep(q.files[i].id, await fetched(q.files[i].url, code)); ok = await obey(q, code); } catch (e) { ok = false; }
  save(); draw(now0()); if (!o.re) return;
  var a = { ok: ok, re: o.re }; if (!ok && q.cmd === "say") a.why = "salat"; if (q.cmd !== "ping") a.state = state();
  // Whoever has the short code gets the long one, and the short one is of no use any more.
  if (name === "pair") { a.state.relay = { topic: C.topic, code: C.code }; C.paired = true; save(); }
  await fetch(HOST + topic + "-r", { method: "POST", body: await sealPacked(code, a) });
  if (name === "pair") { pairing(false); $("say").textContent = "تم الربط بهاتفك."; $("code").textContent = "✓"; $("how").textContent = "الآن تتحكم في الشاشة من تطبيق المئذنة."; $("go").focus(); }
}
var pairFor = 0;
async function pairing(on) {
  hang("pair"); clearTimeout(pairFor); if (!on) return; var c = shortCode(), l = await pairLine(c);
  $("say").textContent = "شاشة المسجد. اربطها بهاتفك لتكتب عليها من أي مكان:"; $("code").textContent = c.match(/.{4}/g).join("-"); $("how").textContent = "في الهاتف: تطبيق المئذنة ← المسجد ← «ربط شاشة بالمتصفح» ← اكتب هذا الرمز. ثم اضغط OK هنا مرة واحدة لتشغيل صوت الأذان.";
  listen("pair", l.topic, l.code, "1m"); pairFor = setTimeout(function () { pairing(true); }, 15 * MIN);
}
function menu() { $("pair").style.display = "flex"; pairing(true); $("go").focus(); }

/* ---- Life ---- */
$("go").onclick = wake; $("hint").onclick = wake;
document.addEventListener("keydown", function (e) { if ($("pair").style.display === "flex") return; if (e.key === "Enter" || e.keyCode === 13 || e.key === " ") { e.preventDefault(); if (sounding) hush(); else if (!awake) wake(); else menu(); } });
document.addEventListener("click", function (e) { if (e.target.id === "go" || e.target.id === "hint" || $("pair").style.display === "flex") return; if (sounding) hush(); else if (!awake) wake(); else menu(); });
document.addEventListener("mousemove", function () { document.body.className = "touch"; clearTimeout(document.idle); document.idle = setTimeout(function () { document.body.className = ""; }, 4000); });
function weather(now) { if (!C.weather || !C.spot || now - heatAt < 1800000) return; heatAt = now; fetch("https://api.open-meteo.com/v1/forecast?latitude=" + C.spot.lat.toFixed(2) + "&longitude=" + C.spot.lng.toFixed(2) + "&current=temperature_2m").then(function (r) { return r.json(); }).then(function (o) { heat = Math.round(o.current.temperature_2m); }).catch(function () { }); }
function tick() {
  var now = now0(); try { draw(now); moving.forEach(function (x) { var t = x[1](); if (t !== null && x[0].textContent !== t) x[0].textContent = t; }); weather(now); } catch (e) { if (window.console) console.error(e); built = ""; }
  setTimeout(tick, 1000 - now0() % 1000);
}
size(); dress(); save(); listen("main", C.topic, C.code, C.since); tick();
if (C.paired) { $("hint").style.display = "block"; } else menu();
// More or less where we are, until the phone says it exactly.
if (!C.spot) fetch("https://get.geojs.io/v1/ip/geo.json").then(function (r) { return r.json(); }).then(function (o) { if (!C.spot && +o.latitude) { C.spot = { lat: +o.latitude, lng: +o.longitude, zone: o.timezone, cc: o.country_code }; C.city = text(o.city, 60); P = null; save(); } }).catch(function () { });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () { });
setInterval(function () { var e = lines.main; if (!e || e.readyState === 2) listen("main", C.topic, C.code, C.since); }, 60000);
