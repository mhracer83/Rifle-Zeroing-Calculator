// @ts-check

/**
 * @typedef {object} CartridgePreset
 * @property {string} name
 * @property {number} muzzleVelocityFps Typical published figure.
 * @property {number} bulletWeightGrains
 * @property {number} ballisticCoefficient
 * @property {import('./dragTables.js').DragModel} dragModel
 * @property {number} testBarrelLengthIn Barrel the published velocity was measured in.
 * @property {number} fpsPerInch Typical velocity change per inch of barrel.
 */

/** @type {ReadonlyArray<CartridgePreset>} */
export const CARTRIDGE_PRESETS = Object.freeze([
  {
    name: '.22 LR 40 gr (rifle)',
    muzzleVelocityFps: 1200,
    bulletWeightGrains: 40,
    ballisticCoefficient: 0.125,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 5,
  },
  {
    name: '.223 Rem 55 gr FMJ',
    muzzleVelocityFps: 3240,
    bulletWeightGrains: 55,
    ballisticCoefficient: 0.243,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 25,
  },
  {
    name: '5.56 NATO 62 gr M855',
    muzzleVelocityFps: 3020,
    bulletWeightGrains: 62,
    ballisticCoefficient: 0.304,
    dragModel: 'G1',
    testBarrelLengthIn: 20,
    fpsPerInch: 25,
  },
  {
    name: '.300 Blackout 110 gr',
    muzzleVelocityFps: 2350,
    bulletWeightGrains: 110,
    ballisticCoefficient: 0.29,
    dragModel: 'G1',
    testBarrelLengthIn: 16,
    fpsPerInch: 20,
  },
  {
    name: '7.62×39 123 gr',
    muzzleVelocityFps: 2350,
    bulletWeightGrains: 123,
    ballisticCoefficient: 0.295,
    dragModel: 'G1',
    testBarrelLengthIn: 20,
    fpsPerInch: 20,
  },
  {
    name: '.243 Win 95 gr',
    muzzleVelocityFps: 3100,
    bulletWeightGrains: 95,
    ballisticCoefficient: 0.4,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 30,
  },
  {
    name: '6.5 Creedmoor 140 gr ELD-M',
    muzzleVelocityFps: 2710,
    bulletWeightGrains: 140,
    ballisticCoefficient: 0.326,
    dragModel: 'G7',
    testBarrelLengthIn: 24,
    fpsPerInch: 25,
  },
  {
    name: '.270 Win 130 gr',
    muzzleVelocityFps: 3060,
    bulletWeightGrains: 130,
    ballisticCoefficient: 0.4,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 30,
  },
  {
    name: '7mm Rem Mag 162 gr ELD-X',
    muzzleVelocityFps: 2940,
    bulletWeightGrains: 162,
    ballisticCoefficient: 0.631,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 35,
  },
  {
    name: '.308 Win 168 gr BTHP',
    muzzleVelocityFps: 2650,
    bulletWeightGrains: 168,
    ballisticCoefficient: 0.462,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 25,
  },
  {
    name: '.30-06 150 gr',
    muzzleVelocityFps: 2910,
    bulletWeightGrains: 150,
    ballisticCoefficient: 0.4,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 25,
  },
  {
    name: '.300 Win Mag 180 gr',
    muzzleVelocityFps: 2960,
    bulletWeightGrains: 180,
    ballisticCoefficient: 0.5,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 35,
  },
  {
    name: '.45-70 300 gr',
    muzzleVelocityFps: 1880,
    bulletWeightGrains: 300,
    ballisticCoefficient: 0.29,
    dragModel: 'G1',
    testBarrelLengthIn: 24,
    fpsPerInch: 15,
  },
  {
    name: '9mm 124 gr (carbine)',
    muzzleVelocityFps: 1250,
    bulletWeightGrains: 124,
    ballisticCoefficient: 0.15,
    dragModel: 'G1',
    testBarrelLengthIn: 16,
    fpsPerInch: 10,
  },
  {
    name: '12 ga 1 oz rifled slug',
    muzzleVelocityFps: 1600,
    bulletWeightGrains: 437.5,
    ballisticCoefficient: 0.07,
    dragModel: 'G1',
    testBarrelLengthIn: 26,
    fpsPerInch: 5,
  },
]);
