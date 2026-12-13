(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ErrLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function fin(x) { return typeof x === 'number' && isFinite(x); }
  function bad(m) { return { ok: false, reason: m }; }
  function chk(a, da, b, db) {
    if (![a, da, b, db].every(fin)) return 'كل قيمة يجب أن تكون رقمًا.';
    if (da < 0 || db < 0) return 'الخطأ لا يكون سالبًا.';
    return null;
  }
  function pack(value, quad, lin) {
    return { ok: true, value: value, quad: quad, linear: lin, relQuad: value === 0 ? null : Math.abs(quad / value) * 100, relLinear: value === 0 ? null : Math.abs(lin / value) * 100 };
  }
  function add(a, da, b, db) { var e = chk(a, da, b, db); if (e) return bad(e); return pack(a + b, Math.hypot(da, db), da + db); }
  function sub(a, da, b, db) { var e = chk(a, da, b, db); if (e) return bad(e); return pack(a - b, Math.hypot(da, db), da + db); }
  function mul(a, da, b, db) {
    var e = chk(a, da, b, db); if (e) return bad(e);
    if (a === 0 || b === 0) return bad('القيمة الصفر ليس لها خطأ نسبي؛ استخدم قاعدة الجمع على القيم المطلقة بدلًا من ذلك.');
    var v = a * b, ra = da / Math.abs(a), rb = db / Math.abs(b);
    return pack(v, Math.abs(v) * Math.hypot(ra, rb), Math.abs(v) * (ra + rb));
  }
  function div(a, da, b, db) {
    var e = chk(a, da, b, db); if (e) return bad(e);
    if (b === 0) return bad('لا يمكن القسمة على صفر.');
    if (a === 0) return bad('البسط الصفري ليس له خطأ نسبي.');
    var v = a / b, ra = da / Math.abs(a), rb = db / Math.abs(b);
    return pack(v, Math.abs(v) * Math.hypot(ra, rb), Math.abs(v) * (ra + rb));
  }
  // x^n, n any real number (x must be positive for non-integer n)
  function power(x, dx, n) {
    if (![x, dx, n].every(fin)) return bad('كل قيمة يجب أن تكون رقمًا.');
    if (dx < 0) return bad('الخطأ لا يكون سالبًا.');
    if (x === 0) return bad('x = 0 ليس له خطأ نسبي.');
    if (x < 0 && Math.floor(n) !== n) return bad('العدد السالب يحتاج أسًا صحيحًا.');
    var v = Math.pow(x, n), rel = dx / Math.abs(x);
    var u = Math.abs(n) * rel * Math.abs(v);
    return pack(v, u, u);
  }
  function scale(k, x, dx) {
    if (![k, x, dx].every(fin)) return bad('كل قيمة يجب أن تكون رقمًا.');
    if (dx < 0) return bad('الخطأ لا يكون سالبًا.');
    return pack(k * x, Math.abs(k) * dx, Math.abs(k) * dx);
  }
  function percentError(measured, accepted) {
    if (!fin(measured) || !fin(accepted)) return bad('كلتا القيمتين يجب أن تكونا رقمين.');
    if (accepted === 0) return bad('القيمة المقبولة لا تكون صفرًا.');
    return { ok: true, error: measured - accepted, percent: (measured - accepted) / Math.abs(accepted) * 100, absPercent: Math.abs((measured - accepted) / accepted) * 100 };
  }
  // list of repeated readings -> mean, sample sd, standard error
  function mean(values) {
    if (!values.length || !values.every(fin)) return bad('أدخل قراءة رقمية واحدة على الأقل.');
    var n = values.length, m = values.reduce(function (s, v) { return s + v; }, 0) / n;
    if (n === 1) return { ok: true, n: 1, mean: m, sd: null, se: null, halfRange: 0 };
    var ss = values.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0);
    var sd = Math.sqrt(ss / (n - 1));
    return { ok: true, n: n, mean: m, sd: sd, se: sd / Math.sqrt(n), halfRange: (Math.max.apply(null, values) - Math.min.apply(null, values)) / 2 };
  }
  function parseList(str) {
    var parts = String(str).replace(/−/g, '-').split(/[\s,;]+/).filter(function (p) { return p !== ''; }), out = [];
    for (var i = 0; i < parts.length; i++) { var v = Number(parts[i]); if (!fin(v)) return { ok: false, reason: '«' + parts[i] + '» ليس رقمًا.' }; out.push(v); }
    return { ok: true, values: out };
  }
  // round the uncertainty to 1 significant figure (2 if it starts with 1), round the value to match
  function report(value, unc) {
    if (!fin(value) || !fin(unc) || unc < 0) return null;
    if (unc === 0) return { value: String(value), unc: '0', text: String(value) + ' ± 0' };
    var exp = Math.floor(Math.log10(unc)), lead = Math.floor(unc / Math.pow(10, exp));
    var sig = lead === 1 ? 2 : 1, dp = sig - 1 - exp;
    var rounded = Number(unc.toFixed(Math.max(0, Math.min(dp, 100))));
    if (dp < 0) { var p = Math.pow(10, -dp); rounded = Math.round(unc / p) * p; }
    var shown = dp >= 0 ? value.toFixed(Math.min(dp, 100)) : String(Math.round(value / Math.pow(10, -dp)) * Math.pow(10, -dp));
    var uText = dp >= 0 ? rounded.toFixed(Math.min(dp, 100)) : String(rounded);
    return { value: shown, unc: uText, text: shown + ' ± ' + uText };
  }
  return { add: add, sub: sub, mul: mul, div: div, power: power, scale: scale, percentError: percentError, mean: mean, parseList: parseList, report: report };
});