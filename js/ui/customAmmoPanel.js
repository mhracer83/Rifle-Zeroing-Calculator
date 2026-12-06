// @ts-check
/** Lets the shooter save ammo that isn't in the list, from the figures on their box, and delete it again. */
import { MAX_CARTRIDGE_NAME_LENGTH, findCartridgeProblem, upsertCartridge } from '../domain/cartridgePresets.js';
import { saveCustomAmmo } from './ammoStorage.js';
import {
  getCustomCartridges,
  getSelectedCartridgeName,
  isBuiltInCartridge,
  isCustomCartridge,
  setCustomCartridges,
} from './cartridgeSelection.js';
import { getButton, getElement, getInput, getSelect } from './dom.js';
import { readDragModel, readNumber } from './formInputs.js';
import { STORAGE_FAILURE_MESSAGE } from './jsonStorage.js';

/** @typedef {import('../domain/cartridgePresets.js').CartridgePreset} CartridgePreset */

const BUILT_IN_NAME_MESSAGE = 'That name is already a common load in the list. Pick a different name.';

/** @param {string} message */
const showStatus = (message) => {
  getElement('ammo-status').textContent = message;
};

/**
 * @param {string} name
 * @returns {CartridgePreset} The ammo fields as they are now, under that name.
 */
function readCartridgeFromForm(name) {
  return {
    name,
    muzzleVelocityFps: readNumber('muzzle-velocity'),
    bulletWeightGrains: readNumber('bullet-weight'),
    ballisticCoefficient: readNumber('ballistic-coefficient'),
    dragModel: readDragModel(),
    testBarrelLengthIn: readNumber('test-barrel-length'),
    fpsPerInch: readNumber('fps-per-inch'),
  };
}

/**
 * @param {ReadonlyArray<CartridgePreset>} cartridges
 * @param {string} selectedName
 * @returns {boolean} Whether it was saved; the dropdown only changes if so.
 */
function storeCustomCartridges(cartridges, selectedName) {
  if (!saveCustomAmmo(cartridges)) {
    showStatus(STORAGE_FAILURE_MESSAGE);
    return false;
  }
  setCustomCartridges(cartridges, selectedName);
  return true;
}

/** @param {() => void} onCartridgeChanged */
function saveAmmoFromForm(onCartridgeChanged) {
  const nameInput = getInput('ammo-name');
  const name = nameInput.value.trim();
  if (isBuiltInCartridge(name)) {
    showStatus(BUILT_IN_NAME_MESSAGE);
    return;
  }
  const cartridge = readCartridgeFromForm(name);
  const problem = findCartridgeProblem(cartridge);
  if (problem) {
    showStatus(problem);
    nameInput.focus();
    return;
  }
  const isUpdate = isCustomCartridge(name);
  if (!storeCustomCartridges(upsertCartridge(getCustomCartridges(), cartridge), name)) return;
  nameInput.value = '';
  showStatus(`${isUpdate ? 'Updated' : 'Saved'} “${name}”. It’s at the top of the list.`);
  onCartridgeChanged();
}

/** @param {() => void} onCartridgeChanged */
function deleteSelectedAmmo(onCartridgeChanged) {
  const name = getSelectedCartridgeName();
  if (!isCustomCartridge(name)) return;
  const remaining = getCustomCartridges().filter((cartridge) => cartridge.name !== name);
  if (!storeCustomCartridges(remaining, '')) return;
  showStatus(`Deleted “${name}”.`);
  onCartridgeChanged();
}

/** Offers the selected ammo's own name, so re-saving after edits updates it in place. */
function prefillAmmoName() {
  const name = getSelectedCartridgeName();
  getInput('ammo-name').value = isCustomCartridge(name) ? name : '';
}

/**
 * Wires up saving and deleting the shooter's own ammo.
 * @param {() => void} onCartridgeChanged Runs after the dropdown changes, to recalculate.
 */
export function setUpCustomAmmoPanel(onCartridgeChanged) {
  getInput('ammo-name').maxLength = MAX_CARTRIDGE_NAME_LENGTH;
  getSelect('cartridge-preset').addEventListener('change', prefillAmmoName);
  getButton('save-ammo').addEventListener('click', () => saveAmmoFromForm(onCartridgeChanged));
  getButton('delete-ammo').addEventListener('click', () => deleteSelectedAmmo(onCartridgeChanged));
}
