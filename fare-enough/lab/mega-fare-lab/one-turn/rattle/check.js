// Generated from src/lib.rt by generate.py. The AnTT obligations are separate.
(function () {
'use strict';
function short(x) { return Number.isInteger(x) && x >= 0 && x <= 65535; }
function uint(x) { return Number.isInteger(x) && x >= 0 && x <= 4294967295; }
function finish(pulses, error, blocked, fault, age, settled) {
  if (![pulses,error,blocked,fault,age,settled].every(short)) return 0;
  if (pulses !== 1) return 0;
  if (error > 5) return 0;
  if (blocked !== 0) return 0;
  if (fault !== 0) return 0;
  if (age >= 900) return 0;
  if (settled < 1000) return 0;
  return 1;
}
function pocket(d, shortest, diagonal2, diameter2, stroke, span) {
  if (![d,shortest,diagonal2,diameter2,stroke,span].every(uint)) return 0;
  if (d === 0) return 0;
  if (shortest <= d) return 0;
  if (diagonal2 >= diameter2) return 0;
  if (stroke < span) return 0;
  return 1;
}
// Dimensions in 0.1 mm. The two apertures are each length l along travel.
function fits(d,w,l,h,stroke) {
  if (![d,w,l,h,stroke].every(uint)) return 0;
  return pocket(d, Math.min(w,l,h), (w-d)**2 + (l-d)**2 + (h-d)**2, d*d, stroke, 2*l);
}
const api = Object.freeze({finish,pocket,fits});
if (typeof module !== 'undefined' && module.exports) module.exports = api;
globalThis.VendContract = api;
})();
