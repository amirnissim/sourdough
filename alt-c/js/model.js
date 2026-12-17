// The rise model: pure functions, no DOM, so it runs in the browser and in node tests.
//
// This is an ESTIMATE built from a published rule of thumb, not a fermentation science model.
// Source of the target table: The Sourdough Journey, "The mystery of percentage rise in bulk
// fermentation" (about 30% at 27°C, 75–100% at 21°C; warmer dough needs less rise; nudge the
// target by 10% after an over- or under-fermented loaf). The rates and lags below are our own
// assumptions, tuned so a 20% starter dough at 21–22°C is ready in about 6–7 hours.

export const HOUR = 60 * 60 * 1000;
export const MIN = 60 * 1000;

// Target rise (%) by dough temperature (°C). Linear between the points, flat beyond them.
export const TARGET_POINTS = [
  [18, 100],
  [21, 75],
  [24, 50],
  [27, 30],
  [29, 25],
];

export function targetRise(tempC, nudge = 0) {
  const pts = TARGET_POINTS;
  let base;
  if (tempC <= pts[0][0]) base = pts[0][1];
  else if (tempC >= pts[pts.length - 1][0]) base = pts[pts.length - 1][1];
  else {
    for (let i = 1; i < pts.length; i++) {
      const [t1, r1] = pts[i];
      const [t0, r0] = pts[i - 1];
      if (tempC <= t1) {
        base = r0 + ((r1 - r0) * (tempC - t0)) / (t1 - t0);
        break;
      }
    }
  }
  return Math.max(15, Math.round(base + nudge));
}

// Per phase: what "ready" means and the prior guess before any measurement.
//   rate21: rise per hour at 21°C after the lag; lag21: hours before the rise starts at 21°C.
//   Both scale with temperature: twice as fast for every 10°C warmer (Q10 = 2, an assumption).
export const PHASES = {
  starter: { rate21: 15, lag21: 1, target: () => 100 },
  bulk: { rate21: 14, lag21: 1, target: (temp, nudge) => targetRise(temp, nudge) },
};

const q10 = (tempC) => Math.pow(2, (tempC - 21) / 10);
export const priorRate = (phase, tempC) => PHASES[phase].rate21 * q10(tempC);
export const lagHours = (phase, tempC) => PHASES[phase].lag21 / q10(tempC);

// Percent rise from jar heights in cm.
export const risePct = (h0, h) => (h0 > 0 ? Math.round(((h - h0) / h0) * 100) : 0);

// Fit the rise rate (% per hour after the lag) from the measurements, starting from the prior.
// Weighted least squares through the lag point, with the prior as one pseudo-measurement at
// 3 hours. Later measurements weigh more: they are closer to the moment that matters.
// measurements: [{ at: ms, rise: % }], start: ms of mixing (or feeding).
export function fitRate({ phase, tempC, start, measurements }) {
  const lag = lagHours(phase, tempC);
  const prior = priorRate(phase, tempC);
  let sxx = 1 * 9; // prior pseudo point: x = 3 h, weight 1
  let sxy = 1 * 3 * (prior * 3);
  let used = 0;
  measurements.forEach((m, i) => {
    const x = (m.at - start) / HOUR - lag;
    if (x <= 0.25) return; // still in the lag: says nothing about the rate
    const w = 1 + i * 0.5;
    sxx += w * x * x;
    sxy += w * x * m.rise;
    used += 1;
  });
  return { rate: Math.max(1, sxy / sxx), lag, used };
}

// When will the rise reach the target? Returns times in ms, and a band that narrows with every
// measurement that tells us something about the rate.
export function predict({ phase, tempC, start, measurements, target, now }) {
  const { rate, lag, used } = fitRate({ phase, tempC, start, measurements });
  const last = measurements[measurements.length - 1];
  const current = last ? last.rise : 0;
  // Relative uncertainty of the rate: 35% with no data, down to about 10% with four or more points.
  const sigma = Math.max(0.1, 0.35 / Math.sqrt(1 + used));
  const at = (r) => start + (lag + target / r) * HOUR;
  const eta = at(rate);
  let early = at(rate * (1 + sigma));
  let late = at(rate * (1 - sigma));
  const reached = current >= target;
  const near = !reached && current >= target - 5;
  if (now != null && !reached) {
    // The dough isn't there yet, so it can't be ready in the past.
    early = Math.max(early, now + 10 * MIN);
    late = Math.max(late, early + 20 * MIN);
  }
  // Free until: 20 minutes before the earliest moment, to be back and check the jar.
  const freeUntil = floorTo(early - 20 * MIN, 5);
  // The rise expected right now from the fitted line, for the chart and the hint.
  const expectedAt = (t) => Math.max(0, rate * ((t - start) / HOUR - lag));
  return { rate, lag, used, sigma, eta, early, late, freeUntil, current, target, reached, near, expectedAt };
}

export function floorTo(ms, minutes) {
  const step = minutes * MIN;
  return Math.floor(ms / step) * step;
}

// After the bake: what the crumb says, and how the next bake's target moves (percentage points).
export const RESULTS = {
  under: { nudge: +10 },
  good: { nudge: 0 },
  over: { nudge: -10 },
};

// The next bake's nudge: the last result's nudge added to the one it was baked with,
// kept between −30 and +30 points.
export function nextNudge(prevNudge, result) {
  const n = (prevNudge || 0) + (RESULTS[result]?.nudge ?? 0);
  return Math.max(-30, Math.min(30, n));
}

// The poke test before the oven.
export const POKE = {
  fast: { verdict: 'wait', waitMin: [30, 60] },
  slow: { verdict: 'bake' },
  none: { verdict: 'bakeNow' },
};

// Recipe for one loaf, by flour grams. 70% water, 20% starter, 2% salt; 30% whole wheat.
export function recipe(flour = 350, water = 70) {
  const whole = Math.round(flour * 0.3);
  return {
    flour,
    white: flour - whole,
    whole,
    water: Math.round((flour * water) / 100),
    starter: Math.round(flour * 0.2),
    salt: Math.round(flour * 0.02),
    waterPct: water,
  };
}
