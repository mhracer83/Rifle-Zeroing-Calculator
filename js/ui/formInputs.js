// @ts-check
import { isAngularUnit } from '../domain/angularUnits.js';
import { STANDARD_TEMPERATURE_F } from '../domain/atmosphere.js';
import { isDragModel } from '../domain/dragTables.js';
import { VELOCITY_SOURCES } from '../domain/muzzleVelocity.js';
import { getElement, getFormControl, getInput, getSelect } from './dom.js';
import { setFieldDisabled } from './helpTips.js';

/** Fields saved with a rifle profile and remembered between visits. */
export const PERSISTED_FIELD_IDS = Object.freeze([
  'cartridge-preset', 'muzzle-velocity', 'bullet-weight', 'ballistic-coefficient', 'drag-model', 'velocity-source',
  'barrel-length', 'test-barrel-length', 'fps-per-inch', 'sight-setup', 'sight-height', 'zero-range',
  'turret', 'temperature', 'altitude', 'humidity', 'station-pressure', 'wind-speed', 'wind-clock',
  'inclination', 'check-range', 'chart-range', 'row-step', 'vital-zone',
]);

/** @typedef {Record<string, string>} FormValues */

// Values assumed when an optional field is left blank.
const BLANK_FALLBACK = Object.freeze({
  altitudeFt: 0,
  humidityPercent: 0,
  windSpeedMph: 0,
  inclinationDeg: 0,
  fpsPerInch: 0,
  checkRangeYards: 0,
  chartRangeYards: 100,
  vitalZoneIn: 6,
});

const TURRET_VALUE_SEPARATOR = ':';
const BARREL_FIELD_IDS = ['barrel-length', 'test-barrel-length', 'fps-per-inch'];

/**
 * @param {string} id
 * @param {number} [fallback] Used when the field is blank or not a number.
 * @returns {number}
 */
export function readNumber(id, fallback = NaN) {
  const value = parseFloat(getFormControl(id).value);
  return Number.isFinite(value) ? value : fallback;
}

/**
 * @param {string} value e.g. "moa:0.25"
 * @returns {import('../domain/angularUnits.js').Turret}
 * @throws {Error} If the option value is malformed.
 */
export function parseTurret(value) {
  const [unit, clickText] = value.split(TURRET_VALUE_SEPARATOR);
  const clickValue = Number(clickText);
  if (!isAngularUnit(unit) || !(clickValue > 0)) throw new Error(`Unrecognized turret option "${value}"`);
  return { unit, clickValue };
}

/**
 * @returns {import('../domain/dragTables.js').DragModel}
 * @throws {Error} If the BC type is not one the calculator knows.
 */
export function readDragModel() {
  const model = getSelect('drag-model').value;
  if (!isDragModel(model)) throw new Error(`Unrecognized drag model "${model}"`);
  return model;
}

/** @returns {number | null} */
function readStationPressure() {
  const pressure = readNumber('station-pressure');
  return pressure > 0 ? pressure : null;
}

/**
 * Reads the calculator form into typed inputs.
 * @returns {import('../domain/zeroSolution.js').RifleInputs}
 */
export function readRifleInputs() {
  return {
    ratedVelocityFps: readNumber('muzzle-velocity'),
    bulletWeightGrains: readNumber('bullet-weight'),
    ballisticCoefficient: readNumber('ballistic-coefficient'),
    dragModel: readDragModel(),
    velocitySource: getSelect('velocity-source').value,
    barrelLengthIn: readNumber('barrel-length'),
    testBarrelLengthIn: readNumber('test-barrel-length'),
    fpsPerInch: readNumber('fps-per-inch', BLANK_FALLBACK.fpsPerInch),
    sightHeightIn: readNumber('sight-height'),
    zeroRangeYards: readNumber('zero-range'),
    turret: parseTurret(getSelect('turret').value),
    weather: {
      temperatureF: readNumber('temperature', STANDARD_TEMPERATURE_F),
      altitudeFt: readNumber('altitude', BLANK_FALLBACK.altitudeFt),
      humidityPercent: readNumber('humidity', BLANK_FALLBACK.humidityPercent),
      stationPressureInHg: readStationPressure(),
    },
    windSpeedMph: readNumber('wind-speed', BLANK_FALLBACK.windSpeedMph),
    windClockHour: readNumber('wind-clock'),
    inclinationDeg: readNumber('inclination', BLANK_FALLBACK.inclinationDeg),
    checkRangeYards: readNumber('check-range', BLANK_FALLBACK.checkRangeYards),
    chartRangeYards: readNumber('chart-range', BLANK_FALLBACK.chartRangeYards),
    vitalZoneIn: readNumber('vital-zone', BLANK_FALLBACK.vitalZoneIn),
  };
}

/** @returns {number} Row spacing for the dope card, in yards. */
export const readRowStepYards = () => readNumber('row-step');

/** @returns {FormValues} Raw values of every persisted field. */
export function readFormValues() {
  return Object.fromEntries(PERSISTED_FIELD_IDS.map((id) => [id, getFormControl(id).value]));
}

/**
 * Picks the sight setup whose typical height matches a saved sight height,
 * for profiles saved before the sight setup field existed.
 * @param {string} sightHeight
 */
function inferSightSetup(sightHeight) {
  const sightSetup = getSelect('sight-setup');
  const match = [...sightSetup.options].find((option) => option.value && Number(option.value) === Number(sightHeight));
  sightSetup.value = match ? match.value : '';
}

/**
 * Fills the form from saved values. Fields missing from the saved values keep their current value.
 * @param {FormValues | null} values
 */
export function applyFormValues(values) {
  if (!values) return;
  for (const id of PERSISTED_FIELD_IDS) {
    if (values[id] != null) getFormControl(id).value = values[id];
  }
  if (values['sight-setup'] == null && values['sight-height'] != null) inferSightSetup(values['sight-height']);
  // Saves from before the cartridge was remembered can't say which load they started from.
  if (values['cartridge-preset'] == null) getSelect('cartridge-preset').value = '';
}

/** @returns {string} e.g. "59°F · sea level · no wind" */
function describeWeather() {
  const pressure = readNumber('station-pressure');
  const altitude = readNumber('altitude');
  const windSpeed = readNumber('wind-speed');
  const inclination = readNumber('inclination');
  const airText = pressure > 0 ? `${pressure} inHg` : altitude ? `${altitude} ft` : 'sea level';
  const windText = windSpeed > 0 ? `${windSpeed} mph wind from ${getSelect('wind-clock').value} o'clock` : 'no wind';
  const angleText = inclination ? ` · ${inclination}° angle` : '';
  return `${readNumber('temperature')}°F · ${airText} · ${windText}${angleText}`;
}

/** @returns {string} */
function describeChartSettings() {
  return `Target at ${readNumber('check-range')} yd · ${readNumber('vital-zone')}″ vital zone · chart to ${readNumber('chart-range')} yd`;
}

/** Copies the chosen sight setup's typical height into the sight height field. */
function syncSightHeight() {
  const typicalHeight = getSelect('sight-setup').value;
  if (typicalHeight) getInput('sight-height').value = typicalHeight;
  setFieldDisabled(getInput('sight-height'), Boolean(typicalHeight));
}

/** Grays out fields the current choices make irrelevant and refreshes the section summaries. */
export function updateDependentFields() {
  const isMeasuredSpeed = getSelect('velocity-source').value === VELOCITY_SOURCES.CHRONOGRAPH;
  for (const id of BARREL_FIELD_IDS) setFieldDisabled(getFormControl(id), isMeasuredSpeed);
  syncSightHeight();
  setFieldDisabled(getInput('altitude'), readNumber('station-pressure') > 0);
  setFieldDisabled(getSelect('wind-clock'), !(readNumber('wind-speed') > 0));
  getElement('weather-summary').textContent = describeWeather();
  getElement('chart-settings-summary').textContent = describeChartSettings();
}
