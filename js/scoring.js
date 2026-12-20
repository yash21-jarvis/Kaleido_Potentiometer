/**
 * Kaleido Potentiometer — Scoring, Pearl Stars & Attempts Tracker
 */

export class ScoreTracker {
  constructor() {
    this.reset(5);
  }

  reset(attemptsAllowed = 5) {
    this.attemptsAllowed = attemptsAllowed;
    this.attemptsUsed = 0;
    this.samples = 0;
    this.voltageAccSum = 0;
    this.alignmentAccSum = 0;
    this.elapsed = 0;
  }

  /**
   * Record per-frame accuracy sample.
   * @param {number} dt
   * @param {Array} networks
   * @param {number} alignmentPct
   */
  recordSample(dt, networks, alignmentPct) {
    this.elapsed += dt;
    if (!networks || networks.length === 0) return;

    let netAccSum = 0;
    for (const net of networks) {
      if (!net.reading) continue;
      const vTotal = net.vTotal || 100;
      const errA = net.reading.diffA / vTotal;
      const errB = net.reading.diffB / vTotal;
      const acc = Math.max(0, 100 - ((errA + errB) * 0.5) * 100);
      netAccSum += acc;
    }

    this.voltageAccSum += netAccSum / networks.length;
    this.alignmentAccSum += alignmentPct;
    this.samples += 1;
  }

  useAttempt() {
    this.attemptsUsed += 1;
    return Math.max(0, this.attemptsAllowed - this.attemptsUsed);
  }

  getAttemptsRemaining() {
    return Math.max(0, this.attemptsAllowed - this.attemptsUsed);
  }

  /**
   * Compute final level summary, score, and 1..3 pearl stars.
   */
  computeSummary(stabilityPct, reversalsSurvived) {
    const avgVoltageAcc = this.samples > 0 ? Math.round(this.voltageAccSum / this.samples) : 100;
    const avgAlignAcc = this.samples > 0 ? Math.round(this.alignmentAccSum / this.samples) : 100;
    const stabilityScore = Math.round(stabilityPct);

    const timeBonus = Math.max(0, Math.round(400 - this.elapsed * 3));
    const score = Math.round(
      avgVoltageAcc * 6 +
      avgAlignAcc * 3 +
      stabilityScore * 4 +
      reversalsSurvived * 120 +
      timeBonus
    );

    let stars = 1;
    if (avgVoltageAcc >= 82 && stabilityScore >= 65) stars = 2;
    if (avgVoltageAcc >= 90 && avgAlignAcc >= 88 && stabilityScore >= 80) stars = 3;

    return {
      score,
      stars,
      voltageAccuracy: avgVoltageAcc,
      alignmentAccuracy: avgAlignAcc,
      time: this.elapsed,
      reversalsSurvived,
      stabilityScore,
    };
  }
}
