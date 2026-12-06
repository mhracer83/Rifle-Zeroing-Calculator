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

/**
 * Wires up saving, loading, deleting and resetting rifle profiles.
 * @param {object} actions
 * @param {() => void} actions.onValuesChanged Called after the form is filled from saved values.
 * @param {import('./formInputs.js').FormValues} actions.defaultValues Values restored by "Start over".
 * @param {() => void} actions.onBeforeReset Clears selections that saved values don't cover.
 */
export function setUpProfilesPanel({ onValuesChanged, defaultValues, onBeforeReset }) {
  const profileSelect = getSelect('saved-profile');
  const nameInput = getInput('profile-name');

  profileSelect.addEventListener('change', () => {
    const values = loadProfiles()[profileSelect.value];
    if (!values) return;
    applyFormValues(values);
    nameInput.value = profileSelect.value;
    onValuesChanged();
  });

  getButton('save-profile').addEventListener('click', () => {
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
  });

  getButton('delete-profile').addEventListener('click', () => {
    const name = profileSelect.value;
    if (!name) return;
    if (!deleteProfile(name)) showStatus(STORAGE_FAILURE_MESSAGE);
    renderProfileList('');
    nameInput.value = '';
  });

  getButton('reset-defaults').addEventListener('click', () => {
    applyFormValues(defaultValues);
    onBeforeReset();
    profileSelect.value = '';
    nameInput.value = '';
    showStatus('Back to default values.');
    onValuesChanged();
  });

  renderProfileList('');
}
