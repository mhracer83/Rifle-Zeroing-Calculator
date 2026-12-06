import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ANGULAR_UNITS, angularUnitsToClicks, inchesPerAngularUnit } from '../js/domain/angularUnits.js';
import { CARTRIDGE_PRESETS, MAX_CARTRIDGE_NAME_LENGTH, findCartridgeProblem, upsertCartridge } from '../js/domain/cartridgePresets.js';
import { buildDopeCardRows, computeEnergyFtLb, listDopeCardRanges } from '../js/domain/dopeCard.js';
import { computeSightInCorrection } from '../js/domain/sightIn.js';
import { calculateZeroSolution } from '../js/domain/zeroSolution.js';
import { parseSavedCartridge } from '../js/ui/ammoStorage.js';
import { mergeBackup, nameBackupFile, parseBackup, serializeBackup } from '../js/ui/backup.js';
import { DEFAULT_CARTRIDGE_NAME, describeBoxFigures, findCartridgePreset, isCartridgeEdited } from '../js/ui/cartridgeSelection.js';
import { parseTurret } from '../js/ui/formInputs.js';
import { normalizeFormValues } from '../js/ui/profileStorage.js';
import { chooseNiceStep } from '../js/ui/trajectoryChart.js';
import { createRifleInputs, requirePresent } from './fixtures.js';

const QUARTER_MOA = { unit: ANGULAR_UNITS.MOA, clickValue: 0.25 };

describe('angular units', () => {
  it('uses true MOA and milliradians', () => {
    assert.equal(inchesPerAngularUnit(100, ANGULAR_UNITS.MOA), 1.047);
    assert.ok(Math.abs(inchesPerAngularUnit(100, ANGULAR_UNITS.MIL) - 3.6) < 1e-12);
  });

  it('rounds to whole clicks', () => {
    assert.equal(angularUnitsToClicks(1.1, QUARTER_MOA), 4);
    assert.equal(angularUnitsToClicks(-0.6, QUARTER_MOA), -2);
  });
});

describe('sight-in correction', () => {
  it('dials up and left for a group that is low and right', () => {
    const correction = computeSightInCorrection({
      distanceYards: 100,
      expectedHeightIn: 0,
      groupVerticalIn: -1.047,
      groupHorizontalIn: 2.094,
      turret: QUARTER_MOA,
    });
    assert.equal(correction.elevationClicks, 4);
    assert.equal(correction.windageClicks, -8);
  });

  it('aims for the expected low impact when zeroing short', () => {
    const correction = computeSightInCorrection({
      distanceYards: 25,
      expectedHeightIn: -0.63,
      groupVerticalIn: -0.63,
      groupHorizontalIn: 0,
      turret: QUARTER_MOA,
    });
    assert.equal(correction.elevationClicks, 0);
  });

  it('rejects a zero distance', () => {
    assert.throws(
      () => computeSightInCorrection({ distanceYards: 0, expectedHeightIn: 0, groupVerticalIn: 0, groupHorizontalIn: 0, turret: QUARTER_MOA }),
      RangeError,
    );
  });
});

describe('dope card', () => {
  it('lists evenly spaced ranges plus the zero and check distances', () => {
    assert.deepEqual(listDopeCardRanges(50, 200, 100, 25), [25, 50, 100, 150, 200]);
    assert.deepEqual(listDopeCardRanges(100, 300, 175, 0), [100, 175, 200, 300]);
  });

  it('computes kinetic energy in ft-lb', () => {
    // Standard published formula: grains × fps² / 450,240 → 168 × 2650² / 450240 ≈ 2620.3.
    assert.ok(Math.abs(computeEnergyFtLb(168, 2650) - 2620.3) < 0.1);
  });

  it('marks the zero and check rows and dials nothing at the zero', () => {
    const solution = calculateZeroSolution(createRifleInputs());
    if (!solution.isSolved) assert.fail(solution.message);
    const rows = buildDopeCardRows({
      yardSamples: solution.fieldSamples,
      rangesYards: [25, 100, 300],
      turret: QUARTER_MOA,
      bulletWeightGrains: 168,
      zeroRangeYards: 100,
      checkRangeYards: 25,
    });
    assert.deepEqual(rows.map((row) => [row.isCheckRange, row.isZeroRange]), [[true, false], [false, true], [false, false]]);
    assert.equal(rows[1].elevationClicks, 0);
    assert.ok(rows[2].elevationClicks > 0);
  });
});

describe('form parsing', () => {
  it('reads turret options', () => {
    assert.deepEqual(parseTurret('mil:0.1'), { unit: 'mil', clickValue: 0.1 });
    assert.throws(() => parseTurret('inch:1'));
  });
});

describe('saved profiles', () => {
  it('renames field ids saved by the first version of the page', () => {
    assert.deepEqual(normalizeFormValues({ mv: '2700', zr: '200', 'zero-range': '300' }), { 'muzzle-velocity': '2700', 'zero-range': '300' });
  });

  it('ignores corrupt data', () => {
    assert.equal(normalizeFormValues('nonsense'), null);
    assert.deepEqual(normalizeFormValues({ mv: 2700 }), {});
  });
});

describe('chart axis steps', () => {
  it('picks 1, 2, 5 or 10 times a power of ten', () => {
    assert.equal(chooseNiceStep(500, 8), 50);
    assert.equal(chooseNiceStep(30, 6), 5);
    assert.equal(chooseNiceStep(1.2, 6), 0.2);
  });
});

describe('cartridge selection', () => {
  const preset = requirePresent(findCartridgePreset(DEFAULT_CARTRIDGE_NAME), 'the default cartridge');
  const boxValues = {
    'muzzle-velocity': '2650',
    'bullet-weight': '168',
    'ballistic-coefficient': '0.462',
    'drag-model': 'G1',
    'test-barrel-length': '24',
    'fps-per-inch': '25',
  };

  it('is unedited while the fields hold the box figures, however they are written', () => {
    assert.equal(isCartridgeEdited(preset, boxValues), false);
    assert.equal(isCartridgeEdited(preset, { ...boxValues, 'ballistic-coefficient': '0.4620' }), false);
  });

  it('is edited once a figure changes or is cleared', () => {
    assert.equal(isCartridgeEdited(preset, { ...boxValues, 'muzzle-velocity': '2700' }), true);
    assert.equal(isCartridgeEdited(preset, { ...boxValues, 'drag-model': 'G7' }), true);
    assert.equal(isCartridgeEdited(preset, { ...boxValues, 'bullet-weight': '' }), true);
  });

  it('describes the box figures', () => {
    assert.equal(describeBoxFigures(preset), 'Box figures: 2650 fps · 168 gr · BC 0.462 (G1) · 24″ test barrel');
  });
});

describe('saving your own ammo', () => {
  /** @type {import('../js/domain/cartridgePresets.js').CartridgePreset} */
  const boxAmmo = {
    name: 'Hornady 6.5 CM 143 gr ELD-X',
    muzzleVelocityFps: 2700,
    bulletWeightGrains: 143,
    ballisticCoefficient: 0.625,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 25,
  };

  it('accepts complete box figures, including no speed change per inch', () => {
    assert.equal(findCartridgeProblem(boxAmmo), null);
    assert.equal(findCartridgeProblem({ ...boxAmmo, fpsPerInch: 0 }), null);
  });

  it('says what is missing', () => {
    assert.equal(findCartridgeProblem({ ...boxAmmo, name: '  ' }), 'Give your ammo a name.');
    assert.equal(findCartridgeProblem({ ...boxAmmo, muzzleVelocityFps: NaN }), 'Enter the bullet speed from the box.');
    assert.equal(findCartridgeProblem({ ...boxAmmo, ballisticCoefficient: 0 }), 'Enter the ballistic coefficient from the box.');
    const tooLongName = 'x'.repeat(MAX_CARTRIDGE_NAME_LENGTH + 1);
    assert.equal(findCartridgeProblem({ ...boxAmmo, name: tooLongName }), `Keep the name under ${MAX_CARTRIDGE_NAME_LENGTH} characters.`);
  });

  it('every built-in load passes the same checks', () => {
    for (const preset of CARTRIDGE_PRESETS) assert.equal(findCartridgeProblem(preset), null, preset.name);
  });

  it('adds new ammo in name order and replaces ammo saved under the same name', () => {
    const other = { ...boxAmmo, name: 'Federal .30-30 150 gr' };
    const list = upsertCartridge(upsertCartridge([], boxAmmo), other);
    assert.deepEqual(list.map((cartridge) => cartridge.name), [other.name, boxAmmo.name]);
    const updated = upsertCartridge(list, { ...boxAmmo, muzzleVelocityFps: 2650 });
    assert.equal(updated.length, 2);
    assert.equal(updated[1].muzzleVelocityFps, 2650);
  });

  it('reloads saved ammo and drops entries that are unusable', () => {
    assert.deepEqual(parseSavedCartridge(JSON.parse(JSON.stringify(boxAmmo))), boxAmmo);
    assert.equal(parseSavedCartridge({ ...boxAmmo, dragModel: 'G9' }), null);
    assert.equal(parseSavedCartridge({ ...boxAmmo, muzzleVelocityFps: '2700' }), null);
    assert.equal(parseSavedCartridge('nonsense'), null);
  });
});

describe('backups', () => {
  /** @type {import('../js/domain/cartridgePresets.js').CartridgePreset} */
  const ammo = {
    name: 'Federal .30-30 150 gr',
    muzzleVelocityFps: 2390,
    bulletWeightGrains: 150,
    ballisticCoefficient: 0.268,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 20,
  };
  const contents = { profiles: { 'Deer rifle': { 'muzzle-velocity': '2390' } }, ammo: [ammo] };
  const exportedAt = new Date('2026-12-06T12:00:00Z');

  it('round-trips rifles and ammo through the file text', () => {
    assert.deepEqual(parseBackup(serializeBackup(contents, exportedAt)), contents);
  });

  it('names the file by date', () => {
    assert.equal(nameBackupFile(exportedAt), 'rifle-zero-backup-2026-12-06.json');
  });

  it('rejects files that are not backups', () => {
    assert.equal(parseBackup('not json'), null);
    assert.equal(parseBackup(JSON.stringify({ profiles: {} })), null);
    const newerVersion = JSON.parse(serializeBackup(contents, exportedAt));
    newerVersion.version += 1;
    assert.equal(parseBackup(JSON.stringify(newerVersion)), null);
  });

  it('drops unusable entries but keeps the rest', () => {
    const text = serializeBackup({ profiles: contents.profiles, ammo: [ammo, { ...ammo, name: '' }] }, exportedAt);
    assert.deepEqual(parseBackup(text)?.ammo, [ammo]);
  });

  it('adds to what is saved, replacing same-named items and skipping built-in load names', () => {
    const current = { profiles: { 'AR-15': {}, 'Deer rifle': { 'muzzle-velocity': '2000' } }, ammo: [] };
    const builtInName = '.308 Win 168 gr BTHP';
    const imported = { ...contents, ammo: [ammo, { ...ammo, name: builtInName }] };
    const merged = mergeBackup(current, imported, (name) => name === builtInName);
    assert.deepEqual(Object.keys(merged.profiles).sort(), ['AR-15', 'Deer rifle']);
    assert.equal(merged.profiles['Deer rifle']['muzzle-velocity'], '2390');
    assert.deepEqual(merged.ammo, [ammo]);
  });
});
