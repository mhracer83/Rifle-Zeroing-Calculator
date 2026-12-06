// @ts-check
/** Download and load buttons for backups of saved rifles and the shooter's own ammo. */
import { loadCustomAmmo, saveCustomAmmo } from './ammoStorage.js';
import { mergeBackup, nameBackupFile, parseBackup, serializeBackup } from './backup.js';
import { getSelectedCartridgeName, isBuiltInCartridge, setCustomCartridges } from './cartridgeSelection.js';
import { createElement, getButton, getElement, getInput } from './dom.js';
import { STORAGE_FAILURE_MESSAGE } from './jsonStorage.js';
import { loadProfiles, saveProfiles } from './profileStorage.js';
import { renderProfileList } from './profilesPanel.js';

/** @typedef {import('./backup.js').BackupContents} BackupContents */

// A real backup is a few kilobytes; this stops a wrong, huge file from freezing the page.
const MAX_BACKUP_BYTES = 1_000_000;
// Freeing the download link straight after clicking it can cancel the download in some browsers.
const REVOKE_LINK_DELAY_MS = 1000;
const BACKUP_MIME_TYPE = 'application/json';
const MESSAGES = Object.freeze({
  NOTHING_TO_BACK_UP: 'Nothing to back up yet: save a rifle or your own ammo first.',
  NOT_A_BACKUP: 'That file isn’t a backup from this calculator.',
  TOO_LARGE: 'That file is too big to be a backup from this calculator.',
  UNREADABLE: 'Couldn’t read that file. Try downloading the backup again.',
});

/** @param {string} message */
const showStatus = (message) => {
  getElement('backup-status').textContent = message;
};

/**
 * @param {number} count
 * @param {string} singular
 * @param {string} plural
 * @returns {string} e.g. "2 rifles"
 */
const countItems = (count, singular, plural) => `${count} ${count === 1 ? singular : plural}`;

/**
 * @param {BackupContents} contents
 * @returns {string} e.g. "2 rifles and 1 ammo type"
 */
const describeContents = (contents) =>
  `${countItems(Object.keys(contents.profiles).length, 'rifle', 'rifles')} and ${countItems(contents.ammo.length, 'ammo type', 'ammo types')}`;

/**
 * @param {string} text
 * @param {string} fileName
 */
function downloadTextFile(text, fileName) {
  const url = URL.createObjectURL(new Blob([text], { type: BACKUP_MIME_TYPE }));
  const link = createElement('a', { attributes: { href: url, download: fileName } });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_LINK_DELAY_MS);
}

/** @returns {BackupContents} Everything saved in this browser. */
const loadSavedContents = () => ({ profiles: loadProfiles(), ammo: loadCustomAmmo() });

function downloadBackup() {
  const contents = loadSavedContents();
  if (!Object.keys(contents.profiles).length && !contents.ammo.length) {
    showStatus(MESSAGES.NOTHING_TO_BACK_UP);
    return;
  }
  const now = new Date();
  downloadTextFile(serializeBackup(contents, now), nameBackupFile(now));
  showStatus(`Downloaded ${describeContents(contents)}. Load this file on your other device.`);
}

/**
 * Adds a backup's rifles and ammo to what's saved here and refreshes both lists.
 * @param {BackupContents} imported
 * @returns {boolean} Whether it was saved.
 */
function storeImportedBackup(imported) {
  const merged = mergeBackup(loadSavedContents(), imported, isBuiltInCartridge);
  if (!saveProfiles(merged.profiles) || !saveCustomAmmo(merged.ammo)) return false;
  renderProfileList('');
  setCustomCartridges(merged.ammo, getSelectedCartridgeName());
  return true;
}

/**
 * @param {File} file
 * @param {() => void} onRestored
 */
async function restoreBackup(file, onRestored) {
  if (file.size > MAX_BACKUP_BYTES) {
    showStatus(MESSAGES.TOO_LARGE);
    return;
  }
  const imported = parseBackup(await file.text());
  if (!imported) {
    showStatus(MESSAGES.NOT_A_BACKUP);
    return;
  }
  if (!storeImportedBackup(imported)) {
    showStatus(STORAGE_FAILURE_MESSAGE);
    return;
  }
  showStatus(`Loaded ${describeContents(imported)} from the backup.`);
  onRestored();
}

/**
 * @param {HTMLInputElement} fileInput
 * @param {() => void} onRestored
 */
function loadChosenBackup(fileInput, onRestored) {
  const file = fileInput.files?.[0];
  // Cleared so choosing the same file again still fires a change.
  fileInput.value = '';
  if (!file) return;
  restoreBackup(file, onRestored).catch((error) => {
    console.error('Could not load the backup', error);
    showStatus(MESSAGES.UNREADABLE);
  });
}

/**
 * Wires up downloading and loading backups.
 * @param {() => void} onRestored Runs after a backup is loaded, to recalculate.
 */
export function setUpBackupPanel(onRestored) {
  const fileInput = getInput('backup-file');
  getButton('download-backup').addEventListener('click', downloadBackup);
  getButton('restore-backup').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => loadChosenBackup(fileInput, onRestored));
}
