// @ts-check
import { getAngularUnitLabel } from '../domain/angularUnits.js';
import { createElement } from './dom.js';
import { formatRightLeft, formatSigned, formatUpDown, formatWhole, isDeadOn, WHOLE_NUMBER_DECIMALS } from './formatting.js';

/** @typedef {import('../domain/dopeCard.js').DopeCardRow} DopeCardRow */

const NO_CORRECTION_TEXT = '0.0';
const TIME_DECIMALS = 3;
const PATH_DECIMALS = 1;

/**
 * @param {string} unitLabel e.g. "MOA"
 * @returns {Array<[string, string]>} Two-line column headings.
 */
const buildHeadings = (unitLabel) => [
  ['Range', 'yd'],
  ['Path', 'in'],
  ['Elevation', unitLabel],
  ['Elevation', 'clicks'],
  ['Wind drift', 'in'],
  ['Wind dial', unitLabel],
  ['Velocity', 'fps'],
  ['Energy', 'ft-lb'],
  ['Time', 's'],
];

/**
 * @param {number} value
 * @param {(value: number) => string} format
 * @returns {string}
 */
const formatUnlessNegligible = (value, format) => (isDeadOn(value) ? NO_CORRECTION_TEXT : format(value));

/**
 * @param {DopeCardRow} row
 * @returns {string[]}
 */
function formatRowCells(row) {
  return [
    String(row.rangeYards),
    formatSigned(row.pathIn, PATH_DECIMALS),
    formatUpDown(row.elevationUnits),
    formatUpDown(row.elevationClicks, WHOLE_NUMBER_DECIMALS),
    formatUnlessNegligible(row.driftIn, (value) => formatRightLeft(value)),
    formatUnlessNegligible(row.windageUnits, (value) => formatRightLeft(value)),
    formatWhole(row.velocityFps),
    formatWhole(row.energyFtLb),
    row.timeS.toFixed(TIME_DECIMALS),
  ];
}

/**
 * @param {DopeCardRow} row
 * @returns {string}
 */
function getRowClass(row) {
  if (row.isZeroRange) return 'row--zero';
  if (row.isCheckRange) return 'row--check';
  return '';
}

/**
 * @param {[string, string]} heading
 * @returns {HTMLTableCellElement}
 */
function createHeadingCell([title, unit]) {
  return createElement('th', {}, [title, createElement('br'), unit]);
}

/**
 * @param {HTMLElement} table
 * @param {DopeCardRow[]} rows
 * @param {import('../domain/angularUnits.js').AngularUnit} unit
 */
export function renderDopeCard(table, rows, unit) {
  const headingRow = createElement('tr', {}, buildHeadings(getAngularUnitLabel(unit)).map(createHeadingCell));
  const bodyRows = rows.map((row) =>
    createElement('tr', { className: getRowClass(row) }, formatRowCells(row).map((text) => createElement('td', { text }))),
  );
  table.replaceChildren(createElement('thead', {}, [headingRow]), createElement('tbody', {}, bodyRows));
}
