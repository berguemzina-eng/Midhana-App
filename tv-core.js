/*! © 2026 Ahmed Karachi (قراشي أحمد). All rights reserved. https://berguemzina-eng.github.io/Midhana-App/rights.html */
/* The arithmetic of the screen: times, iqama, secrets and codes. The same as in the app, for browsers of televisions from 2018 on. */
"use strict";
var MIN = 60000, DAY = 86400000;
function mod(a, b) { return a - b * Math.floor(a / b); }
function rad(a) { return a * Math.PI / 180; }
function deg(a) { return a * 180 / Math.PI; }

/* ---- Hours of the place ---- */
var zones = {};
function offset(zone, at) {
  // Morocco left summer time for good in September 2026, and many televisions do not know.
  if ((zone === "Africa/Casablanca" || zone === "Africa/El_Aaiun") && at >= 1789866000000) return 0;
  var z = zones[zone] || (zones[zone] = { f: null, k: {} }), h = Math.floor(at / 900000);
  if (h in z.k) return z.k[h];
  try {
    if (!z.f) z.f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
    var p = {}; z.f.formatToParts(new Date(at)).forEach(function (x) { p[x.type] = +x.value; });
    var o = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(at / MIN) * MIN;
  } catch (e) { o = -new Date(at).getTimezoneOffset() * MIN; }
  return (z.k[h] = o);
}
function rawOffset(zone, at) { var y = new Date(at).getUTCFullYear(); return Math.min(offset(zone, Date.UTC(y, 0, 5)), offset(zone, Date.UTC(y, 6, 5))); }
/* A day is midnight UTC of its date. */
function dayOf(at, zone) { return Math.floor((at + offset(zone, at)) / DAY) * DAY; }
function weekday(d) { return mod(Math.floor(d / DAY) + 4, 7); }
function wall(d, minutes, zone) { var g = d + minutes * MIN; return g - offset(zone, g - offset(zone, g)); }
function clock(at, zone) { var t = mod(Math.floor((at + offset(zone, at)) / MIN), 1440); return two(Math.floor(t / 60)) + ":" + two(t % 60); }
function two(n) { return (n < 10 ? "0" : "") + n; }

/* ---- Times ---- */
function sun(jd) {
  var d = jd - 2451545, g = mod(357.529 + 0.98560028 * d, 360), q = mod(280.459 + 0.98564736 * d, 360);
  var l = mod(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)), 360), e = 23.439 - 0.00000036 * d;
  var ra = mod(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(l)), Math.cos(rad(l)))) / 15, 24), eq = q / 15 - ra;
  if (eq > 12) eq -= 24; if (eq < -12) eq += 24;
  return [deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(l)))), eq];
}
/* p: lat, lng, zone, method, adj[6], table */
function timesOf(day, p) {
  var said = p.table && p.table[tableSlot(day)], M = DATA.methods[p.method] || DATA.methods.mwl;
  if (said && said[1] !== null) return said.map(function (m) { return day + m * MIN - rawOffset(p.zone, day); });
  var h = [5, 6, 12, 15, 18, 20], jd = day / DAY + 2440587.5 - p.lng / 360;
  for (var n = 0; n < 3; n++) h = pass(h, jd, p, M);
  var night = 24 - (h[4] - h[1]);
  h[0] = fixNight(h[0], h[1], M[0], night, true);
  h[5] = M[2] > 0 ? h[4] + M[2] / 60 : fixNight(h[5], h[4], M[1], night, false);
  var t = h.map(function (x, i) { return day + (Math.floor((x - p.lng / 15) * 60 + 0.5) + M[3][i] + p.adj[i]) * MIN; });
  if (said) t = t.map(function (x, i) { return said[i] === null ? x : day + said[i] * MIN - rawOffset(p.zone, day); });
  return t;
}
function pass(h, jd, p, M) {
  function at(i) { return jd + h[i] / 24; }
  function noon(t) { return 12 - sun(t)[1]; }
  function angle(a, t, morning) {
    var dec = sun(t)[0], x = (-Math.sin(rad(a)) - Math.sin(rad(dec)) * Math.sin(rad(p.lat))) / (Math.cos(rad(dec)) * Math.cos(rad(p.lat)));
    if (x < -1 || x > 1) return NaN;
    var d = deg(Math.acos(x)) / 15; return noon(t) + (morning ? -d : d);
  }
  function safe(v, old) { return isNaN(v) ? old : v; }
  var dec = sun(at(3))[0], asr = deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(p.lat - dec))))));
  return [angle(M[0], jd + safe(h[0], 5) / 24, true), safe(angle(0.833, at(1), true), 6), noon(at(2)), safe(angle(-asr, at(3), false), 15), safe(angle(0.833, at(4), false), 18), angle(M[1], jd + safe(h[5], 20) / 24, false)];
}
function fixNight(t, base, angle, night, before) {
  var portion = angle / 60 * night, diff = before ? base - t : t - base;
  return isNaN(t) || diff > portion ? base + (before ? -portion : portion) : t;
}

/* The timetable of the mosque, as the phone writes it. */
var LETTERS64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function tableSlot(day) { var d = new Date(day), s = d.getUTCMonth() * 31 + d.getUTCDate() - 1; return s; }
function readTable(t, into) {
  var out = into || {}, n = 0;
  (t || "").split(";").forEach(function (run) {
    var k = run.indexOf(":"), at = parseInt(run, 10); if (k < 0 || isNaN(at)) return;
    var b = run.slice(k + 1);
    for (var i = 0; i + 12 <= b.length; i += 12, at++) {
      var v = []; for (var j = 0; j < 6; j++) { var x = LETTERS64.indexOf(b[i + 2 * j]) * 64 + LETTERS64.indexOf(b[i + 2 * j + 1]) - 120; v.push(x === 3975 ? null : x); }
      if (at < 372) out[at] = v;
    }
  });
  for (var q in out) n++;
  if (out[59 - 1 + 1] === undefined && out[31 + 27]) out[31 + 28] = out[31 + 27];
  return n ? out : null;
}
function writeTable(t) {
  if (!t) return ""; var s = "", last = -2;
  for (var i = 0; i < 372; i++) if (t[i]) {
    if (last !== i - 1) s += (s ? ";" : "") + i + ":";
    t[i].forEach(function (x) { var y = (x === null ? 3975 : x) + 120; s += LETTERS64[y >> 6] + LETTERS64[y & 63]; }); last = i;
  }
  return s;
}

/* ---- What the wall has to show ---- */
var FARD = [0, 2, 3, 4, 5], NAMES = ["الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"];
/* q: iqama[5], iqamaAt[5], lasts[5], jumua, jumuas[], seasons[], jumuaLasts, adhkarLasts, hijri */
/* The part of the year with an iqama of its own: Ramadan comes before any other. */
function seasonOf(day, q) {
  var l = q.seasons || [], x = new Date(day), n = (x.getUTCMonth() + 1) * 100 + x.getUTCDate(), r = l.filter(function (s) { return s.r; })[0];
  if (r && (hijri(day, q.hijri) || [])[1] === 9) return r;
  return l.filter(function (s) { return !s.r && (s.f <= s.t ? n >= s.f && n <= s.t : n >= s.f || n <= s.t); })[0] || null;
}
/* All the sermons of a Friday. Those too close to another, or when it is time for Asr, are left out. */
function sermonsOf(day, t, p, q) {
  var l = [iqamaOf(day, t, 1, p, q)];
  (q.jumuas || []).slice().sort(function (a, b) { return a - b; }).forEach(function (m) { var x = wall(day, m, p.zone); if (x >= l[l.length - 1] + q.jumuaLasts * MIN && x < t[3]) l.push(x); });
  return l;
}
function iqamaOf(day, t, i, p, q) {
  var a = t[FARD[i]];
  if (i === 1 && weekday(day) === 5 && q.jumua > 0) return Math.max(a, wall(day, q.jumua, p.zone));
  var s = seasonOf(day, q), at = (s ? s.h : q.iqamaAt)[i];
  if (at > 0) { var f = wall(i === 4 && at < 240 ? day + DAY : day, at, p.zone); if (f > a && f - a <= 180 * MIN) return f; }
  return a + (s ? s.a : q.iqama)[i] * MIN;
}
function stageOf(now, p, q) {
  var today = dayOf(now, p.zone);
  for (var k = 0; k < 2; k++) {
    var day = today - k * DAY, t = timesOf(day, p);
    for (var i = 0; i < 5; i++) {
      var adhan = t[FARD[i]]; if (now < adhan) continue;
      var friday = i === 1 && weekday(day) === 5, iq = iqamaOf(day, t, i, p, q), ends = iq + (friday ? q.jumuaLasts : q.lasts[i]) * MIN;
      if (now < adhan + 3 * MIN && now < Math.max(iq, adhan + MIN)) return { is: "adhan", i: i, at: adhan };
      if (friday && (q.jumuas || []).length && now >= iq - 20 * MIN) {
        var all = sermonsOf(day, t, p, q);
        for (var z = 0; z < all.length; z++) {
          var at = all[z], over = at + q.jumuaLasts * MIN, turn = all.length > 1 ? z + 1 : 0;
          if (now < at && (z === 0 || now >= at - 20 * MIN)) return { is: "before", i: i, iqama: at, friday: true, turn: turn };
          if (now >= at && now < over) return { is: "praying", i: i, friday: true, since: at, turn: turn };
          if (now >= over && now < Math.min(over + q.adhkarLasts * MIN, z + 1 < all.length ? all[z + 1] - 20 * MIN : Infinity)) return { is: "adhkar", i: i, since: over };
        }
      }
      if (now < iq) return { is: "before", i: i, iqama: iq, friday: friday };
      if (now < ends) return { is: "praying", i: i, friday: friday, since: iq };
      if (now < ends + q.adhkarLasts * MIN) return { is: "adhkar", i: i, since: ends };
    }
  }
  for (var d = -1; d < 3; d++) { var u = timesOf(today + d * DAY, p); for (var j = 0; j < 5; j++) if (u[FARD[j]] > now) return { is: "waiting", i: j, at: u[FARD[j]], friday: j === 1 && weekday(today + d * DAY) === 5 }; }
}
/* When a notice that goes with a prayer has its moment: 1 before the adhan, 2 after the salam, 3 after the adhkar. */
function tieOn(now, n, p, q) {
  var today = dayOf(now, p.zone), len = (n.tieFor || 10) * MIN, mask = n.ties || 31;
  for (var k = -1; k < 2; k++) {
    var day = today + k * DAY, t = timesOf(day, p);
    for (var i = 0; i < 5; i++) {
      if (!((mask >> i) & 1)) continue; var a = t[FARD[i]];
      if (n.tie === 1) { if (now >= a - len && now < a) return true; continue; }
      var friday = i === 1 && weekday(day) === 5, l = friday ? sermonsOf(day, t, p, q) : [iqamaOf(day, t, i, p, q)];
      for (var z = 0; z < l.length; z++) { var f = l[z] + ((friday ? q.jumuaLasts : q.lasts[i]) + (n.tie === 3 ? q.adhkarLasts : 0)) * MIN; if (now >= f && now < f + len) return true; }
    }
  }
  return false;
}
function asleep(now, p, q, after, before) {
  var today = dayOf(now, p.zone);
  for (var k = 0; k < 2; k++) {
    var d = today - k * DAY, from = iqamaOf(d, timesOf(d, p), 4, p, q) + (q.lasts[4] + q.adhkarLasts + after) * MIN;
    if (now >= from && now < timesOf(d + DAY, p)[0] - before * MIN) return true;
  }
  return false;
}
var hijriMaker = null, hijriKept = {};
function hijri(day, shift) {
  var d = day + (shift || 0) * DAY; if (hijriKept[d]) return hijriKept[d];
  try {
    if (!hijriMaker) hijriMaker = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { timeZone: "UTC", day: "numeric", month: "numeric", year: "numeric" });
    var p = {}; hijriMaker.formatToParts(new Date(d + DAY / 2)).forEach(function (x) { if (/day|month|year/.test(x.type)) p[x.type] = parseInt(x.value, 10); });
    if (p.year > 1300 && p.year < 1600) return (hijriKept[d] = [p.day, p.month, p.year]);
  } catch (e) { }
  // Without that calendar: the civil one, which may be a day away.
  var j = Math.floor(d / DAY) + 2440588, l = j - 1948440 + 10632, n = Math.floor((l - 1) / 10631); l = l - 10631 * n + 354;
  var a = Math.floor((10985 - l) / 5316) * Math.floor(50 * l / 17719) + Math.floor(l / 5670) * Math.floor(43 * l / 15238);
  l = l - Math.floor((30 - a) / 15) * Math.floor(17719 * a / 50) - Math.floor(a / 16) * Math.floor(15238 * a / 43) + 29;
  var m = Math.floor(24 * l / 709); return (hijriKept[d] = [l - Math.floor(709 * m / 24), m, 30 * n + a - 30]);
}

/* ---- Secrets: what goes through the relay is only for this screen and its phones ---- */
var HOST = "https://ntfy.sh/", LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function hex(b) { return Array.prototype.map.call(b, function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); }
function secret(n) { var b = new Uint8Array(n); crypto.getRandomValues(b); return hex(b); }
function unhex(t) { var b = new Uint8Array(t.length / 2); for (var i = 0; i < b.length; i++) b[i] = parseInt(t.substr(2 * i, 2), 16); return b; }
function b64(b) { var s = ""; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }
function unb64(t) { var s = atob(t.trim()), b = new Uint8Array(s.length); for (var i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b; }
function shortCode() { var b = new Uint8Array(12), s = ""; crypto.getRandomValues(b); for (var i = 0; i < 12; i++) s += LETTERS[b[i] & 31]; return s; }
async function hash(t) { return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))); }
async function pairLine(code) { return { topic: "midhana-w-" + (await hash("topic " + code)).slice(0, 32), code: await hash("code " + code) }; }
async function aes(mode, code, iv, body) {
  var k = await crypto.subtle.importKey("raw", unhex(code), "AES-GCM", false, [mode]);
  return new Uint8Array(await crypto.subtle[mode]({ name: "AES-GCM", iv: iv }, k, body));
}
async function open(code, b) { return aes("decrypt", code, b.subarray(0, 12), b.subarray(12)); }
/* The phone expects zlib. It may be uncompressed, and then no library is needed. */
function zlib(b) {
  var parts = Math.max(1, Math.ceil(b.length / 65535)), o = new Uint8Array(2 + b.length + 5 * parts + 4), k = 2, a = 1, c = 0; o[0] = 0x78; o[1] = 1;
  for (var i = 0; i < parts; i++) { var p = b.subarray(i * 65535, (i + 1) * 65535), n = p.length; o[k++] = i === parts - 1 ? 1 : 0; o[k++] = n & 255; o[k++] = n >> 8; o[k++] = ~n & 255; o[k++] = (~n >> 8) & 255; o.set(p, k); k += n; }
  for (var j = 0; j < b.length; j++) { a = (a + b[j]) % 65521; c = (c + a) % 65521; }
  o[k++] = c >> 8; o[k++] = c & 255; o[k++] = a >> 8; o[k++] = a & 255; return o;
}
async function sealPacked(code, o) {
  var iv = new Uint8Array(12); crypto.getRandomValues(iv);
  var c = await aes("encrypt", code, iv, zlib(new TextEncoder().encode(JSON.stringify(o)))), b = new Uint8Array(12 + c.length); b.set(iv); b.set(c, 12); return b64(b);
}

/* ---- QR: bytes, correction M, versions 1 to 10 ---- */
function qr(text) {
  var ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5], data = new TextEncoder().encode(text), v = 1;
  function free(v) { var n = (16 * v + 128) * v + 64; if (v >= 2) { var m = Math.floor(v / 7) + 2; n -= (25 * m - 10) * m - 55; if (v >= 7) n -= 36; } return n; }
  function room(v) { return Math.floor(free(v) / 8) - ECC[v - 1] * BLOCKS[v - 1]; }
  while (v <= 10 && 4 + (v < 10 ? 8 : 16) + data.length * 8 > room(v) * 8) v++;
  if (v > 10) return null;
  var bits = []; function put(x, n) { for (var i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); }
  put(4, 4); put(data.length, v < 10 ? 8 : 16); data.forEach(function (b) { put(b, 8); });
  var cap = room(v) * 8; put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
  for (var f = 0xEC; bits.length < cap; f ^= 0xEC ^ 0x11) put(f, 8);
  var words = []; for (var i = 0; i < cap; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >> 7) * 0x11D); z ^= ((y >> i) & 1) * x; } return z & 255; }
  var ecc = ECC[v - 1], nb = BLOCKS[v - 1], all = Math.floor(free(v) / 8), short = nb - all % nb, len = Math.floor(all / nb) - ecc, div = [], root = 1;
  for (i = 0; i < ecc; i++) div.push(i === ecc - 1 ? 1 : 0);
  for (i = 0; i < ecc; i++) { for (var j = 0; j < ecc; j++) { div[j] = mul(div[j], root); if (j + 1 < ecc) div[j] ^= div[j + 1]; } root = mul(root, 2); }
  var parts = [], fixes = [], k = 0;
  for (i = 0; i < nb; i++) { var p = words.slice(k, k + len + (i < short ? 0 : 1)); k += p.length; parts.push(p); var r = div.map(function () { return 0; }); p.forEach(function (b) { var q = b ^ r.shift(); r.push(0); for (var j = 0; j < ecc; j++) r[j] ^= mul(div[j], q); }); fixes.push(r); }
  var out = []; for (i = 0; i <= len; i++) parts.forEach(function (p) { if (i < p.length) out.push(p[i]); }); for (i = 0; i < ecc; i++) fixes.forEach(function (r) { out.push(r[i]); });
  var n = v * 4 + 17, dark = [], fixed = []; for (i = 0; i < n; i++) { dark.push(new Array(n).fill(false)); fixed.push(new Array(n).fill(false)); }
  function set(x, y, b) { dark[y][x] = !!b; fixed[y][x] = true; }
  for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var x = c[0] + dx, y = c[1] + dy; if (x < 0 || y < 0 || x >= n || y >= n) continue; var d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4); } });
  if (v > 1) {
    var m = Math.floor(v / 7) + 2, step = Math.floor((v * 4 + m * 2 + 1) / (m * 2 - 2)) * 2, pos = [6]; for (i = m - 1, k = v * 4 + 10; i >= 1; i--, k -= step) pos[i] = k;
    for (i = 0; i < m; i++) for (j = 0; j < m; j++) { if ((i === 0 && j === 0) || (i === 0 && j === m - 1) || (i === m - 1 && j === 0)) continue; for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) set(pos[i] + b, pos[j] + a, Math.max(Math.abs(a), Math.abs(b)) !== 1); }
  }
  // Mask 0. 00 is the mark of correction M.
  var fb = 0x5412; function fs(x, y, i) { set(x, y, (fb >> i) & 1); }
  for (i = 0; i < 6; i++) fs(8, i, i); fs(8, 7, 6); fs(8, 8, 7); fs(7, 8, 8); for (i = 9; i < 15; i++) fs(14 - i, 8, i);
  for (i = 0; i < 8; i++) fs(n - 1 - i, 8, i); for (i = 8; i < 15; i++) fs(8, n - 15 + i, i); set(8, n - 8, true);
  if (v >= 7) { r = v; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1F25); var vb = v << 12 | r; for (i = 0; i < 18; i++) { var t = (vb >> i) & 1; set(n - 11 + i % 3, Math.floor(i / 3), t); set(Math.floor(i / 3), n - 11 + i % 3, t); } }
  k = 0;
  for (var right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (var q = 0; q < n; q++) for (j = 0; j < 2; j++) { var x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - q : q; if (!fixed[y][x]) { var on = k < out.length * 8 && ((out[k >> 3] >> (7 - (k & 7))) & 1); k++; dark[y][x] = !!on !== ((x + y) % 2 === 0); } } }
  return dark;
}
if (typeof module !== "undefined") module.exports = { shortCode: shortCode, timesOf: timesOf, iqamaOf: iqamaOf, tieOn: tieOn, sermonsOf: sermonsOf, seasonOf: seasonOf, stageOf: stageOf, qr: qr, zlib: zlib, pairLine: pairLine, sealPacked: sealPacked, open: open, hijri: hijri, readTable: readTable, writeTable: writeTable, unb64: unb64 };
