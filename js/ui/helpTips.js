// @ts-check
import { createElement } from './dom.js';
import { DISABLED_REASONS, HELP_TEXT } from './helpText.js';

const HELP_ATTRIBUTE = 'data-help';
const HELP_OPEN_CLASS = 'is-help-open';
const DISABLED_CLASS = 'is-disabled';

/**
 * @param {string} fieldId
 * @returns {HTMLButtonElement}
 */
function createHelpButton(fieldId) {
  return createElement('button', {
    className: 'help-button',
    text: '?',
    attributes: { type: 'button', 'aria-label': 'What is this?', 'aria-expanded': 'false', 'aria-controls': `help-${fieldId}` },
  });
}

/**
 * Adds a "?" button and its explanation to one field wrapper.
 * @param {HTMLElement} wrapper
 */
function attachHelpTip(wrapper) {
  const fieldId = wrapper.getAttribute(HELP_ATTRIBUTE) ?? '';
  const label = wrapper.querySelector('label');
  const helpText = HELP_TEXT[fieldId];
  if (!label || !helpText) return;

  const button = createHelpButton(fieldId);
  const labelRow = createElement('div', { className: 'label-row' });
  label.before(labelRow);
  labelRow.append(label, button);

  const explanation = createElement('p', { className: 'help-text', text: helpText, attributes: { id: `help-${fieldId}` } });
  explanation.hidden = true;
  wrapper.append(explanation);

  const disabledReason = DISABLED_REASONS[fieldId];
  if (disabledReason) wrapper.append(createElement('div', { className: 'disabled-reason', text: disabledReason }));

  button.addEventListener('click', () => {
    const isOpening = explanation.hidden;
    explanation.hidden = !isOpening;
    button.setAttribute('aria-expanded', String(isOpening));
    wrapper.classList.toggle(HELP_OPEN_CLASS, isOpening);
  });
}

/**
 * Adds help tips to every field marked with data-help.
 * @param {ParentNode} root
 */
export function attachHelpTips(root) {
  for (const wrapper of root.querySelectorAll(`[${HELP_ATTRIBUTE}]`)) {
    if (wrapper instanceof HTMLElement) attachHelpTip(wrapper);
  }
}

/**
 * Grays out a field that the current choices make irrelevant, and shows why.
 * @param {import('./dom.js').FormControl} control
 * @param {boolean} isDisabled
 */
export function setFieldDisabled(control, isDisabled) {
  control.disabled = isDisabled;
  control.closest(`[${HELP_ATTRIBUTE}]`)?.classList.toggle(DISABLED_CLASS, isDisabled);
}
