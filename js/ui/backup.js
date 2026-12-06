// @ts-check
/**
 * Backup files holding saved rifles and the shooter's own ammo, so they can be moved to
 * another device or browser. Pure functions; the download and upload live in backupPanel.js.
 */
import { upsertCartridge } from '../domain/cartridgePresets.js';
import { parseSavedAmmo } from './ammoStorage.js';
import { isPlainObject } from './jsonStorage.js';
import { parseProfiles } from './profileStorage.js';

/** @typedef {import('../domain/cartridgePresets.js').CartridgePreset} CartridgePreset */
/** @typedef {import('./profileStorage.js').ProfileMap} ProfileMap */
/** @typedef {{ profiles: ProfileMap, ammo: CartridgePreset[] }} BackupContents */

// Marks a file as ours, so an unrelated JSON file is rejected instead of half-read.
const BACKUP_FORMAT = 'rifle-zero-calculator-backup';
const BACKUP_VERSION = 1;
const ISO_DATE_LENGTH = 'YYYY-MM-DD'.length;
const BACKUP_FILE_PREFIX = 'rifle-zero-backup-';

/**
 * @param {BackupContents} contents
 * @param {Date} exportedAt
 * @returns {string} The backup file's text.
 */
export function serializeBackup(contents, exportedAt) {
  const backup = { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: exportedAt.toISOString(), ...contents };
  return JSON.stringify(backup, null, 2);
}

/**
 * @param {Date} exportedAt
 * @returns {string} e.g. "rifle-zero-backup-2026-12-06.json"
 */
export const nameBackupFile = (exportedAt) => `${BACKUP_FILE_PREFIX}${exportedAt.toISOString().slice(0, ISO_DATE_LENGTH)}.json`;

/**
 * Reads a backup file's text. Unusable rifles or ammo inside it are dropped.
 * @param {string} text
 * @returns {BackupContents | null} Null if the text isn't a backup from this calculator, or is from a newer version of it.
 */
export function parseBackup(text) {
  /** @type {unknown} */
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    console.warn('Backup file is not valid JSON', error);
    return null;
  }
  if (!isPlainObject(data) || data.format !== BACKUP_FORMAT) return null;
  // A newer layout could mean something different by the same fields, so it isn't guessed at.
  if (typeof data.version !== 'number' || data.version > BACKUP_VERSION) return null;
  return { profiles: parseProfiles(data.profiles), ammo: parseSavedAmmo(data.ammo) };
}

/**
 * Adds a backup's rifles and ammo to what's already saved. Items with the same name are
 * replaced by the backup's version; nothing else is removed.
 * @param {{ profiles: ProfileMap, ammo: ReadonlyArray<CartridgePreset> }} current
 * @param {BackupContents} imported
 * @param {(name: string) => boolean} isReservedAmmoName Names that belong to built-in loads and can't be reused.
 * @returns {BackupContents}
 */
export function mergeBackup(current, imported, isReservedAmmoName) {
  const usableAmmo = imported.ammo.filter((cartridge) => !isReservedAmmoName(cartridge.name));
  return {
    profiles: { ...current.profiles, ...imported.profiles },
    ammo: usableAmmo.reduce((ammo, cartridge) => upsertCartridge(ammo, cartridge), [...current.ammo]),
  };
}
