export const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.25; // clamp to avoid spiral-of-death after tab-switch stalls

export class FixedStepClock {
  constructor() {
    this.lastMs = performance.now();
    this.accumulator = 0;
  }

  // Advances the accumulator and invokes onFixedStep(FIXED_DT) as many times
  // as needed to catch up, keeping gameplay/physics deterministic regardless
  // of the render frame rate. Returns the real (unclamped) delta for the
  // render-only systems (e.g. camera smoothing) that want per-frame dt.
  advance(nowMs, onFixedStep) {
    const realDtMs = nowMs - this.lastMs;
    this.lastMs = nowMs;
    const realDt = Math.min(realDtMs / 1000, MAX_FRAME_DT);

    this.accumulator += realDt;
    while (this.accumulator >= FIXED_DT) {
      onFixedStep(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }

    return realDt;
  }
}
