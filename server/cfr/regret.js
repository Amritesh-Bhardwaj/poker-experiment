'use strict';
// Shared CFR+ bookkeeping: cumulative regrets (floored at zero, "regret matching+") and a
// weighted running average of the strategy. The average, not the current strategy, is what
// converges to a Nash equilibrium.
class InfoSet {
  constructor(n) {
    this.n = n;
    this.regret = new Float64Array(n);
    this.stratSum = new Float64Array(n);
    this.delta = null; // this iteration's regrets, for full-traversal CFR+
  }

  // Full-traversal CFR+: add up an iteration's regrets over every deal first, then floor.
  addDelta(i, v) {
    if (!this.delta) this.delta = new Float64Array(this.n);
    this.delta[i] += v;
  }

  // Current strategy from positive regrets; uniform if none are positive.
  strategy(out = new Float64Array(this.n)) {
    let sum = 0;
    for (let i = 0; i < this.n; i++) sum += this.regret[i] > 0 ? this.regret[i] : 0;
    for (let i = 0; i < this.n; i++) out[i] = sum > 0 ? (this.regret[i] > 0 ? this.regret[i] / sum : 0) : 1 / this.n;
    return out;
  }

  average() {
    let sum = 0;
    for (let i = 0; i < this.n; i++) sum += this.stratSum[i];
    const out = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) out[i] = sum > 0 ? this.stratSum[i] / sum : 1 / this.n;
    return out;
  }
}

class Table {
  constructor() {
    this.map = new Map();
  }
  get(key, n) {
    let s = this.map.get(key);
    if (!s) {
      s = new InfoSet(n);
      this.map.set(key, s);
    }
    return s;
  }
  get size() {
    return this.map.size;
  }
  // End of a CFR+ pass: fold the pending regrets in, floored at zero.
  commit() {
    for (const s of this.map.values()) {
      if (!s.delta) continue;
      for (let i = 0; i < s.n; i++) s.regret[i] = Math.max(0, s.regret[i] + s.delta[i]);
      s.delta.fill(0);
    }
  }
}

module.exports = { InfoSet, Table };
