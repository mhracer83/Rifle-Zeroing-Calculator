import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { computeAirDensity, computeSpeedOfSound } from '../js/domain/atmosphere.js';
import { DRAG_TABLES, lookupDragCoefficient } from '../js/domain/dragTables.js';
import { VELOCITY_SOURCES, computeEffectiveMuzzleVelocity } from '../js/domain/muzzleVelocity.js';
import { findZeroAngle, simulateTrajectory } from '../js/domain/trajectory.js';
import { findHighestSample, findZeroCrossingsYards, getSampleAtYards } from '../js/domain/trajectoryAnalysis.js';
import { buildShotConditions } from '../js/domain/zeroSolution.js';
import { METERS_PER_YARD, metersToInches, yardsToMeters } from '../js/domain/units.js';
import { createRifleInputs, requirePresent } from './fixtures.js';

const SEA_LEVEL_DRY_AIR = { temperatureF: 59, altitudeFt: 0, humidityPercent: 0, stationPressureInHg: null };

describe('atmosphere', () => {
  it('gives standard sea-level density for dry air at 59°F', () => {
    assert.ok(Math.abs(computeAirDensity(SEA_LEVEL_DRY_AIR) - 1.225) < 0.001);
  });

  it('thins the air with altitude', () => {
    assert.ok(computeAirDensity({ ...SEA_LEVEL_DRY_AIR, altitudeFt: 5000 }) < computeAirDensity(SEA_LEVEL_DRY_AIR));
  });

  it('uses station pressure instead of altitude when given', () => {
    const measured = { ...SEA_LEVEL_DRY_AIR, stationPressureInHg: 29.92 };
    const atAltitude = computeAirDensity({ ...measured, altitudeFt: 8000 });
    assert.equal(atAltitude, computeAirDensity(measured));
  });

  it('computes the speed of sound at 59°F', () => {
    assert.ok(Math.abs(computeSpeedOfSound(59) - 340.3) < 0.5);
  });
});

describe('drag tables', () => {
  it('returns table values exactly at table points', () => {
    assert.equal(lookupDragCoefficient(DRAG_TABLES.G1, 1), 0.4805);
  });

  it('interpolates between points', () => {
    assert.ok(Math.abs(lookupDragCoefficient(DRAG_TABLES.G7, 0.05) - 0.1197) < 1e-9);
  });

  it('clamps outside the table', () => {
    assert.equal(lookupDragCoefficient(DRAG_TABLES.G1, -1), 0.2629);
    assert.equal(lookupDragCoefficient(DRAG_TABLES.G1, 9), 0.4988);
  });
});

describe('muzzle velocity', () => {
  const boxLoad = { ratedVelocityFps: 2650, velocitySource: VELOCITY_SOURCES.BOX, barrelLengthIn: 20, testBarrelLengthIn: 24, fpsPerInch: 25 };

  it('slows a published velocity for a shorter barrel', () => {
    assert.deepEqual(computeEffectiveMuzzleVelocity(boxLoad), { velocityFps: 2550, adjustmentFps: -100 });
  });

  it('leaves a chronographed velocity alone', () => {
    const measured = { ...boxLoad, velocitySource: VELOCITY_SOURCES.CHRONOGRAPH };
    assert.deepEqual(computeEffectiveMuzzleVelocity(measured), { velocityFps: 2650, adjustmentFps: 0 });
  });

  it('skips the adjustment when a barrel length is missing', () => {
    assert.equal(computeEffectiveMuzzleVelocity({ ...boxLoad, barrelLengthIn: NaN }).adjustmentFps, 0);
  });
});

describe('trajectory', () => {
  const conditions = buildShotConditions(createRifleInputs());
  const zeroRangeM = yardsToMeters(100);

  it('finds a bore angle that crosses the sight line at the zero range', () => {
    const angle = findZeroAngle(conditions, zeroRangeM);
    assert.ok(angle !== null);
    const { heightAtRangeM } = simulateTrajectory(conditions, angle, zeroRangeM);
    assert.ok(Math.abs(heightAtRangeM ?? Infinity) < 1e-6);
  });

  it('reports an unreachable zero as null', () => {
    const slug = buildShotConditions(createRifleInputs({ ratedVelocityFps: 1600, ballisticCoefficient: 0.07 }));
    assert.equal(findZeroAngle(slug, yardsToMeters(1500)), null);
  });

  it('samples at each requested interval', () => {
    const angle = requirePresent(findZeroAngle(conditions, zeroRangeM), 'a zero angle');
    const { samples } = simulateTrajectory(conditions, angle, yardsToMeters(50), { sampleIntervalM: METERS_PER_YARD });
    assert.equal(samples.length, 50);
    assert.ok(Math.abs(samples[9].rangeM - yardsToMeters(10)) < 1e-9);
  });

  it('starts one sight height below the line of sight and crosses it twice', () => {
    const angle = requirePresent(findZeroAngle(conditions, zeroRangeM), 'a zero angle');
    const { samples } = simulateTrajectory(conditions, angle, yardsToMeters(300), { sampleIntervalM: METERS_PER_YARD });
    const crossings = findZeroCrossingsYards(samples);
    assert.equal(crossings.length, 2);
    assert.ok(Math.abs(crossings[1] - 100) < 0.01);
    assert.ok(metersToInches(requirePresent(getSampleAtYards(samples, 1), 'a sample at 1 yd').heightM) < 0);
    assert.ok(requirePresent(findHighestSample(samples), 'a highest sample').heightM > 0);
  });
});
