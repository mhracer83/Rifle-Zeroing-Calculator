// @ts-check
/** Small DOM helpers. Lookups fail loudly so a renamed id shows up at once instead of as a silent no-op. */

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/**
 * @param {string} id
 * @returns {HTMLElement}
 * @throws {Error} If no element has that id.
 */
export function getElement(id) {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element;
}

/**
 * @template {abstract new (...args: any) => Element} T
 * @param {string} id
 * @param {T} type
 * @returns {InstanceType<T>}
 * @throws {TypeError} If the element is not of that type.
 */
function getTypedElement(id, type) {
  const element = getElement(id);
  if (!(element instanceof type)) throw new TypeError(`#${id} is not a ${type.name}`);
  return /** @type {InstanceType<T>} */ (element);
}

/** @param {string} id */
export const getInput = (id) => getTypedElement(id, HTMLInputElement);

/** @param {string} id */
export const getSelect = (id) => getTypedElement(id, HTMLSelectElement);

/** @param {string} id */
export const getButton = (id) => getTypedElement(id, HTMLButtonElement);

/** @param {string} id */
export const getSvg = (id) => getTypedElement(id, SVGSVGElement);

/** @typedef {HTMLInputElement | HTMLSelectElement} FormControl */

/**
 * @param {string} id
 * @returns {FormControl}
 */
export function getFormControl(id) {
  const element = getElement(id);
  if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement) return element;
  throw new TypeError(`#${id} is not a form control`);
}

/**
 * @typedef {object} ElementOptions
 * @property {string} [className]
 * @property {string} [text]
 * @property {Record<string, string>} [attributes]
 */

/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tagName
 * @param {ElementOptions} [options]
 * @param {(Node | string)[]} [children]
 * @returns {HTMLElementTagNameMap[K]}
 */
export function createElement(tagName, options = {}, children = []) {
  const element = document.createElement(tagName);
  if (options.className) element.className = options.className;
  if (options.text !== undefined) element.textContent = options.text;
  for (const [name, value] of Object.entries(options.attributes ?? {})) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

/**
 * @param {string} tagName
 * @param {Record<string, string | number>} attributes
 * @param {string} [text]
 * @returns {SVGElement}
 */
export function createSvgElement(tagName, attributes, text) {
  const element = /** @type {SVGElement} */ (document.createElementNS(SVG_NAMESPACE, tagName));
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  if (text !== undefined) element.textContent = text;
  return element;
}

/**
 * @param {string} text
 * @returns {HTMLElement} Bold text, used for figures inside sentences.
 */
export const createBold = (text) => createElement('b', { text });
