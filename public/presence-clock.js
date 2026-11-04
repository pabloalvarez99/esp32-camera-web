export class PresenceClock {
  constructor(total = 0) {
    this.total = Number.isFinite(total) && total >= 0 ? total : 0;
    this.present = false;
    this.observedAt = -Infinity;
    this.previousTick = null;
  }
  tick(now) {
    const delta = this.previousTick === null ? 0 : now - this.previousTick;
    if (this.present && now - this.observedAt < 15000 && delta > 0 && delta < 2000) this.total += delta;
    this.previousTick = now;
    return this.total;
  }
  observe(present, now) {
    this.tick(now);
    this.present = present;
    this.observedAt = now;
  }
  stop(now) {
    this.tick(now);
    this.present = false;
  }
}
