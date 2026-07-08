// Generic "buildup" status meter (used for bleed; reusable for future
// effects). Both player and enemies hold one instance each; combat.js is the
// only thing that calls addBuildup and reacts to a proc — the owner just
// advances its own decay every tick.
export function createBuildupMeter({ max = 100, decayPerSecond = 12, decayDelay = 2.5 } = {}) {
  return {
    value: 0,
    _delayTimer: 0,

    // Returns true (and resets to 0) if this hit filled the meter — the proc.
    addBuildup(amount) {
      if (amount <= 0) return false;
      this.value = Math.min(max, this.value + amount);
      this._delayTimer = decayDelay;
      if (this.value >= max) {
        this.value = 0;
        this._delayTimer = 0;
        return true;
      }
      return false;
    },

    update(dt) {
      if (this._delayTimer > 0) {
        this._delayTimer -= dt;
        return;
      }
      this.value = Math.max(0, this.value - decayPerSecond * dt);
    },
  };
}
