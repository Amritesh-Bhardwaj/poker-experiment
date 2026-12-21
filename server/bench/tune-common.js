'use strict';
// Search ranges for the strategy settings (see DEFAULTS in src/bots/strategy.js).
const RANGES = {
  openMul: [0.6, 1.5], bbRaise: [0.05, 0.25], threeBetMul: [0.08, 0.35], threeBetMin: [0.02, 0.07],
  lightThreeIP: [0, 0.4], lightThreeOOP: [0, 0.25], realizeBB: [0.65, 1], realizeIP: [0.75, 1.05], realizeOOP: [0.6, 0.95],
  cheapFrac: [0.06, 0.25], valueThr: [0.5, 0.72], valueMulti: [0.02, 0.12], betSmall: [0.33, 0.9], betBig: [0.5, 1.2],
  riverSmall: [0.33, 0.9], riverBig: [0.6, 1.4], semiBluff: [0, 0.9], cbetFreq: [0.2, 1], cbetSize: [0.25, 0.75],
  bluffBase: [0, 0.5], raiseThr: [0.65, 0.9], riverRaiseThr: [0.75, 0.97], raiseSize: [0.5, 1.2],
  postRealizeIP: [0.75, 1.05], postRealizeOOP: [0.65, 1], implied: [0, 0.12],
};
// The strategy needs the full spot; the harness already builds it, so this is a pass-through.
const spotFill = (s) => s;
module.exports = { RANGES, spotFill };
