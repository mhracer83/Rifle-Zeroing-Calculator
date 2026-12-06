/** Shared test inputs: the page's defaults, a .308 Win 168 gr load with a 100 yd zero. */

/**
 * @param {Partial<import('../js/domain/zeroSolution.js').RifleInputs>} [overrides]
 * @returns {import('../js/domain/zeroSolution.js').RifleInputs}
 */
export function createRifleInputs(overrides = {}) {
  return {
    ratedVelocityFps: 2650,
    bulletWeightGrains: 168,
    ballisticCoefficient: 0.462,
    dragModel: 'G1',
    velocitySource: 'box',
    barrelLengthIn: 24,
    testBarrelLengthIn: 24,
    fpsPerInch: 25,
    sightHeightIn: 1.5,
    zeroRangeYards: 100,
    turret: { unit: 'moa', clickValue: 0.25 },
    weather: { temperatureF: 59, altitudeFt: 0, humidityPercent: 50, stationPressureInHg: null },
    windSpeedMph: 0,
    windClockHour: 3,
    inclinationDeg: 0,
    checkRangeYards: 25,
    chartRangeYards: 500,
    vitalZoneIn: 8,
    ...overrides,
  };
}
