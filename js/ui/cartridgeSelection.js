// @ts-check
import { CARTRIDGE_PRESETS } from '../domain/cartridgePresets.js';
import { createElement, getButton, getElement, getFormControl, getSelect } from './dom.js';
import { INCH_MARK } from './formatting.js';

/** @typedef {import('../domain/cartridgePresets.js').CartridgePreset} CartridgePreset */
/** @typedef {import('./formInputs.js').FormValues} FormValues */

/** The page's starting values are this load, so it starts selected. */
export const DEFAULT_CARTRIDGE_NAME = '.308 Win 168 gr BTHP';
const EDITED_SUFFIX = ' (edited)';
const SELECT_ID = 'cartridge-preset';

/**
 * Form field holding each preset figure. Changing any of these marks the cartridge as edited.
 * @type {ReadonlyArray<{ fieldId: string, readPresetValue: (preset: CartridgePreset) => string | number }>}
 */
const CARTRIDGE_FIELDS = Object.freeze([
  { fieldId: 'muzzle-velocity', readPresetValue: (preset) => preset.muzzleVelocityFps },
  { fieldId: 'bullet-weight', readPresetValue: (preset) => preset.bulletWeightGrains },
  { fieldId: 'ballistic-coefficient', readPresetValue: (preset) => preset.ballisticCoefficient },
  { fieldId: 'drag-model', readPresetValue: (preset) => preset.dragModel },
  { fieldId: 'test-barrel-length', readPresetValue: (preset) => preset.testBarrelLengthIn },
  { fieldId: 'fps-per-inch', readPresetValue: (preset) => preset.fpsPerInch },
]);

const OPTION_GROUP_LABELS = Object.freeze({ CUSTOM: 'My ammo', BUILT_IN: 'Common loads' });

/**
 * Ammo the shooter saved themselves, listed above the built-in loads.
 * @type {ReadonlyArray<CartridgePreset>}
 */
let customCartridges = [];

/**
 * @param {ReadonlyArray<CartridgePreset>} cartridges
 * @param {string} name
 * @returns {CartridgePreset | null}
 */
const findByName = (cartridges, name) => cartridges.find((cartridge) => cartridge.name === name) ?? null;

/**
 * @param {string} name
 * @returns {CartridgePreset | null} The shooter's own ammo or a built-in load with that name.
 */
export function findCartridgePreset(name) {
  return findByName(customCartridges, name) ?? findByName(CARTRIDGE_PRESETS, name);
}

/**
 * @param {string} name
 * @returns {boolean}
 */
export const isBuiltInCartridge = (name) => findByName(CARTRIDGE_PRESETS, name) !== null;

/**
 * @param {string} name
 * @returns {boolean}
 */
export const isCustomCartridge = (name) => findByName(customCartridges, name) !== null;

/** @returns {ReadonlyArray<CartridgePreset>} */
export const getCustomCartridges = () => customCartridges;

/** @returns {string} Name of the cartridge chosen in the dropdown, or "" for none. */
export const getSelectedCartridgeName = () => getSelect(SELECT_ID).value;

/**
 * Compares as numbers where the preset holds a number, so "0.40" still matches 0.4.
 * @param {string} fieldValue
 * @param {string | number} presetValue
 * @returns {boolean}
 */
function isSameValue(fieldValue, presetValue) {
  if (typeof presetValue === 'string') return fieldValue === presetValue;
  if (fieldValue.trim() === '') return false;
  return Number(fieldValue) === presetValue;
}

/**
 * @param {CartridgePreset} preset
 * @param {FormValues} values Current form values, keyed by field id.
 * @returns {boolean} Whether any cartridge figure differs from the preset.
 */
export function isCartridgeEdited(preset, values) {
  return CARTRIDGE_FIELDS.some(({ fieldId, readPresetValue }) => !isSameValue(values[fieldId] ?? '', readPresetValue(preset)));
}

/**
 * @param {CartridgePreset} preset
 * @returns {string} e.g. "Box figures: 2650 fps · 168 gr · BC 0.462 (G1) · 24″ test barrel"
 */
export function describeBoxFigures(preset) {
  return (
    `Box figures: ${preset.muzzleVelocityFps} fps · ${preset.bulletWeightGrains} gr · ` +
    `BC ${preset.ballisticCoefficient} (${preset.dragModel}) · ${preset.testBarrelLengthIn}${INCH_MARK} test barrel`
  );
}

/** @returns {FormValues} */
function readCartridgeFieldValues() {
  return Object.fromEntries(CARTRIDGE_FIELDS.map(({ fieldId }) => [fieldId, getFormControl(fieldId).value]));
}

/** Fills the ammo fields with the selected cartridge's box figures. */
export function applySelectedCartridge() {
  const preset = findCartridgePreset(getSelect(SELECT_ID).value);
  if (!preset) return;
  for (const { fieldId, readPresetValue } of CARTRIDGE_FIELDS) getFormControl(fieldId).value = String(readPresetValue(preset));
}

/**
 * Adds "(edited)" to the selected cartridge's name, and restores the plain name on the others.
 * @param {HTMLSelectElement} select
 * @param {boolean} isEdited
 */
function labelCartridgeOptions(select, isEdited) {
  for (const option of select.options) {
    if (option.value) option.textContent = option.value + (option.selected && isEdited ? EDITED_SUFFIX : '');
  }
}

/**
 * Shows the selected cartridge's box figures, and marks it "(edited)" once the
 * shooter has typed in their own numbers.
 */
export function refreshCartridgeSelection() {
  const select = getSelect(SELECT_ID);
  const preset = findCartridgePreset(select.value);
  const isEdited = preset !== null && isCartridgeEdited(preset, readCartridgeFieldValues());

  labelCartridgeOptions(select, isEdited);
  getElement('cartridge-note').hidden = preset === null;
  getElement('cartridge-note-text').textContent = preset ? describeBoxFigures(preset) : '';
  getButton('restore-cartridge').hidden = !isEdited;
  getButton('delete-ammo').hidden = !isCustomCartridge(select.value);
}

/**
 * @param {string} label
 * @param {ReadonlyArray<CartridgePreset>} cartridges
 * @returns {HTMLOptGroupElement} One option per cartridge, valued by name so saved choices survive list changes.
 */
function createCartridgeGroup(label, cartridges) {
  const group = createElement('optgroup', { attributes: { label } });
  group.append(
    ...cartridges.map((cartridge) => {
      const option = createElement('option', { text: cartridge.name });
      option.value = cartridge.name;
      return option;
    }),
  );
  return group;
}

/**
 * Rebuilds the dropdown below its "Choose a load…" placeholder.
 * @param {string} selectedName Selected afterwards; a name no longer listed selects the placeholder.
 */
function renderCartridgeOptions(selectedName) {
  const select = getSelect(SELECT_ID);
  for (const group of select.querySelectorAll('optgroup')) group.remove();
  if (customCartridges.length) select.append(createCartridgeGroup(OPTION_GROUP_LABELS.CUSTOM, customCartridges));
  select.append(createCartridgeGroup(OPTION_GROUP_LABELS.BUILT_IN, CARTRIDGE_PRESETS));
  select.value = findCartridgePreset(selectedName) ? selectedName : '';
}

/**
 * Replaces the shooter's own ammo in the dropdown.
 * @param {ReadonlyArray<CartridgePreset>} cartridges
 * @param {string} selectedName
 */
export function setCustomCartridges(cartridges, selectedName) {
  customCartridges = cartridges;
  renderCartridgeOptions(selectedName);
}

/**
 * Fills the dropdown with the shooter's own ammo and the built-in loads, and selects the default load.
 * @param {ReadonlyArray<CartridgePreset>} savedCartridges The shooter's own ammo.
 * @throws {Error} If the default cartridge is missing from the list.
 */
export function populateCartridgeOptions(savedCartridges) {
  if (!isBuiltInCartridge(DEFAULT_CARTRIDGE_NAME)) throw new Error(`Default cartridge "${DEFAULT_CARTRIDGE_NAME}" is not in the list`);
  setCustomCartridges(savedCartridges, DEFAULT_CARTRIDGE_NAME);
}
