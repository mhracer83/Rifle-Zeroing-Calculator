// @ts-check
/** The shooter's own ammo, typed in from the box and kept in the browser's localStorage. */
import { findCartridgeProblem } from '../domain/cartridgePresets.js';
import { isDragModel } from '../domain/dragTables.js';
import { isPlainObject, readJson, writeJson } from './jsonStorage.js';

/** @typedef {import('../domain/cartridgePresets.js').CartridgePreset} CartridgePreset */

const STORAGE_KEY = 'zc.ammo';

/**
 * @param {Record<string, unknown>} saved
 * @param {string} key
 * @returns {number}
 */
const readSavedNumber = (saved, key) => (typeof saved[key] === 'number' ? saved[key] : NaN);

/**
 * Rebuilds one saved cartridge, rejecting anything edited by hand into an unusable state.
 * @param {unknown} saved
 * @returns {CartridgePreset | null}
 */
export function parseSavedCartridge(saved) {
  if (!isPlainObject(saved) || typeof saved.name !== 'string') return null;
  const { dragModel } = saved;
  if (typeof dragModel !== 'string' || !isDragModel(dragModel)) return null;
  /** @type {CartridgePreset} */
  const cartridge = {
    name: saved.name.trim(),
    muzzleVelocityFps: readSavedNumber(saved, 'muzzleVelocityFps'),
    bulletWeightGrains: readSavedNumber(saved, 'bulletWeightGrains'),
    ballisticCoefficient: readSavedNumber(saved, 'ballisticCoefficient'),
    dragModel,
    testBarrelLengthIn: readSavedNumber(saved, 'testBarrelLengthIn'),
    fpsPerInch: readSavedNumber(saved, 'fpsPerInch'),
  };
  return findCartridgeProblem(cartridge) ? null : cartridge;
}

/**
 * @param {unknown} saved
 * @returns {CartridgePreset[]} Saved ammo; unusable entries are dropped.
 */
export function parseSavedAmmo(saved) {
  if (!Array.isArray(saved)) return [];
  return saved.map(parseSavedCartridge).filter((cartridge) => cartridge !== null);
}

/** @returns {CartridgePreset[]} */
export const loadCustomAmmo = () => parseSavedAmmo(readJson(STORAGE_KEY));

/**
 * @param {ReadonlyArray<CartridgePreset>} cartridges
 * @returns {boolean} Whether it was saved.
 */
export const saveCustomAmmo = (cartridges) => writeJson(STORAGE_KEY, cartridges);
