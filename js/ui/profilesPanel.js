// @ts-check
import { createElement, getButton, getElement, getInput, getSelect } from './dom.js';
import { applyFormValues, readFormValues } from './formInputs.js';
import { deleteProfile, loadProfiles, saveProfile } from './profileStorage.js';

const NO_PROFILE_LABEL = '—';
const STORAGE_FAILURE_MESSAGE = 'Couldn’t save: this browser isn’t allowing saved data.';

/**
 * Refreshes the saved-rifle dropdown and the section summary.
 * @param {string} selectedName
 */
function renderProfileList(selectedName) {
  const names = Object.keys(loadProfiles()).sort();
  getElement('profiles-summary').textContent = names.length ? `${names.length} saved` : 'Keep settings for each of your rifles';
  const options = names.map((name) => {
    const option = createElement('option', { text: name });
    option.value = name;
    option.selected = name === selectedName;
    return option;
  });
  const placeholder = createElement('option', { text: NO_PROFILE_LABEL });
  placeholder.value = '';
  getSelect('saved-profile').replaceChildren(placeholder, ...options);
}

/** @param {string} message */
const showStatus = (message) => {
  getElement('profile-status').textContent = message;
};

/** @typedef {{ onValuesChanged: () => void, defaultValues: import('./formInputs.js').FormValues, onBeforeReset: () => void }} ProfileActions */

/** @param {ProfileActions} actions */
function loadSelectedProfile(actions) {
  const name = getSelect('saved-profile').value;
  const values = loadProfiles()[name];
  if (!values) return;
  applyFormValues(values);
  getInput('profile-name').value = name;
  actions.onValuesChanged();
}

function saveCurrentProfile() {
  const nameInput = getInput('profile-name');
  const name = nameInput.value.trim();
  if (!name) {
    nameInput.focus();
    return;
  }
  if (!saveProfile(name, readFormValues())) {
    showStatus(STORAGE_FAILURE_MESSAGE);
    return;
  }
  renderProfileList(name);
  showStatus(`Saved “${name}”.`);
}

function deleteSelectedProfile() {
  const name = getSelect('saved-profile').value;
  if (!name) return;
  if (!deleteProfile(name)) showStatus(STORAGE_FAILURE_MESSAGE);
  renderProfileList('');
  getInput('profile-name').value = '';
}

/** @param {ProfileActions} actions */
function resetToDefaults(actions) {
  applyFormValues(actions.defaultValues);
  actions.onBeforeReset();
  getSelect('saved-profile').value = '';
  getInput('profile-name').value = '';
  showStatus('Back to default values.');
  actions.onValuesChanged();
}

/**
 * Wires up saving, loading, deleting and resetting rifle profiles.
 * @param {ProfileActions} actions onValuesChanged runs after the form is refilled; defaultValues are restored by
 *   "Start over"; onBeforeReset clears selections that saved values don't cover.
 */
export function setUpProfilesPanel(actions) {
  getSelect('saved-profile').addEventListener('change', () => loadSelectedProfile(actions));
  getButton('save-profile').addEventListener('click', saveCurrentProfile);
  getButton('delete-profile').addEventListener('click', deleteSelectedProfile);
  getButton('reset-defaults').addEventListener('click', () => resetToDefaults(actions));
  renderProfileList('');
}
