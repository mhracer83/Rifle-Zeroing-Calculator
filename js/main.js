// @ts-check
/**
 * Entry point: wires the form to the ballistics solver and the result panels.
 *
 * Architecture: js/domain holds the ballistics as pure functions with no DOM access, so
 * it can be unit-tested in Node; js/ui reads the form and renders results; this file
 * composes the two.
 */
import { CARTRIDGE_PRESETS } from './domain/cartridgePresets.js';
import { buildDopeCardRows, listDopeCardRanges } from './domain/dopeCard.js';
import { calculateZeroSolution, clampChartRange } from './domain/zeroSolution.js';
import { renderBestZero } from './ui/bestZeroPanel.js';
import { createElement, getElement, getInput, getSelect, getSvg } from './ui/dom.js';
import { renderDopeCard } from './ui/dopeCardTable.js';
import { applyFormValues, readFormValues, readRifleInputs, readRowStepYards, updateDependentFields } from './ui/formInputs.js';
import { attachHelpTips } from './ui/helpTips.js';
import { loadLastValues, saveLastValues } from './ui/profileStorage.js';
import { setUpProfilesPanel } from './ui/profilesPanel.js';
import { renderHeadline, renderResultError, renderStats, renderVelocityNote } from './ui/resultsPanel.js';
import { setUpResultDock, updateResultDock } from './ui/resultDock.js';
import { SIGHT_IN_FIELD_IDS, renderSightIn } from './ui/sightInPanel.js';
import { buildChartData, renderTrajectoryChart } from './ui/trajectoryChart.js';

// Waits for a pause in typing so the solver doesn't run on every keystroke.
const RECALCULATE_DELAY_MS = 80;
// Typing in these doesn't change the calculation.
const NON_CALCULATING_FIELD_IDS = new Set(['cartridge-preset', 'profile-name', 'saved-profile']);
const UNEXPECTED_ERROR_MESSAGE = 'Something went wrong. Check your inputs and try again.';
const EMPTY_RESULT = '—';

/**
 * Latest calculation, kept so the chart can redraw on resize and the sight-in tool can
 * update without re-solving the trajectory.
 * @type {{ solution: import('./domain/zeroSolution.js').ZeroSolution | null, inputs: import('./domain/zeroSolution.js').RifleInputs | null }}
 */
const latest = { solution: null, inputs: null };

function drawChart() {
  renderTrajectoryChart(getSvg('trajectory-chart'), latest.solution && buildChartData(latest.solution));
}

function refreshSightIn() {
  if (latest.inputs) renderSightIn(latest.solution, latest.inputs.turret);
}

/** @param {string} message */
function showFailure(message) {
  latest.solution = null;
  renderResultError(message);
  getElement('dope-card').replaceChildren();
  drawChart();
  getElement('sight-in-result').textContent = EMPTY_RESULT;
  getElement('best-zero-result').textContent = EMPTY_RESULT;
}

/**
 * @param {import('./domain/zeroSolution.js').ZeroSolution} solution
 * @param {import('./domain/zeroSolution.js').RifleInputs} inputs
 */
function renderDopeCardFor(solution, inputs) {
  const rangesYards = listDopeCardRanges(readRowStepYards(), clampChartRange(inputs.chartRangeYards), inputs.zeroRangeYards, inputs.checkRangeYards);
  const rows = buildDopeCardRows({
    yardSamples: solution.fieldSamples,
    rangesYards,
    turret: inputs.turret,
    bulletWeightGrains: inputs.bulletWeightGrains,
    zeroRangeYards: inputs.zeroRangeYards,
    checkRangeYards: inputs.checkRangeYards,
  });
  renderDopeCard(getElement('dope-card'), rows, inputs.turret.unit);
}

function recalculate() {
  updateDependentFields();
  const inputs = readRifleInputs();
  latest.inputs = inputs;
  renderVelocityNote(inputs);

  const solution = calculateZeroSolution(inputs);
  if (!solution.isSolved) {
    showFailure(solution.message);
    return;
  }
  latest.solution = solution;
  updateResultDock(inputs.checkRangeYards, renderHeadline(solution, inputs));
  renderStats(solution, inputs);
  renderDopeCardFor(solution, inputs);
  drawChart();
  refreshSightIn();
  renderBestZero(solution, inputs);
  saveLastValues(readFormValues());
}

/** Recalculates, and shows a message instead of a half-updated page if anything throws. */
function recalculateSafely() {
  try {
    recalculate();
  } catch (error) {
    console.error(error);
    showFailure(UNEXPECTED_ERROR_MESSAGE);
  }
}

function populateCartridgePresets() {
  const options = CARTRIDGE_PRESETS.map((preset, index) => {
    const option = createElement('option', { text: preset.name });
    option.value = String(index);
    return option;
  });
  getSelect('cartridge-preset').append(...options);
}

/** Fills the ammo fields from the chosen cartridge. */
function applyCartridgePreset() {
  const preset = CARTRIDGE_PRESETS[Number(getSelect('cartridge-preset').value)];
  if (!preset) return;
  getInput('muzzle-velocity').value = String(preset.muzzleVelocityFps);
  getInput('bullet-weight').value = String(preset.bulletWeightGrains);
  getInput('ballistic-coefficient').value = String(preset.ballisticCoefficient);
  getSelect('drag-model').value = preset.dragModel;
  getInput('test-barrel-length').value = String(preset.testBarrelLengthIn);
  getInput('fps-per-inch').value = String(preset.fpsPerInch);
  recalculateSafely();
}

function bindFormEvents() {
  const form = getElement('calculator-form');
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let pendingRecalculation;

  form.addEventListener('input', (event) => {
    const target = /** @type {HTMLElement} */ (event.target);
    if (NON_CALCULATING_FIELD_IDS.has(target.id)) return;
    // Hand-edited values no longer match the chosen cartridge.
    getSelect('cartridge-preset').value = '';
    clearTimeout(pendingRecalculation);
    pendingRecalculation = setTimeout(recalculateSafely, RECALCULATE_DELAY_MS);
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  getSelect('cartridge-preset').addEventListener('change', applyCartridgePreset);

  for (const id of SIGHT_IN_FIELD_IDS) getElement(id).addEventListener('input', refreshSightIn);
}

function start() {
  populateCartridgePresets();
  attachHelpTips(document);
  const defaultValues = readFormValues();
  applyFormValues(loadLastValues());

  setUpProfilesPanel({
    defaultValues,
    onValuesChanged: recalculateSafely,
    onBeforeReset: () => {
      getSelect('cartridge-preset').value = '';
    },
  });
  setUpResultDock();
  bindFormEvents();

  const chartResizeObserver = new ResizeObserver(drawChart);
  chartResizeObserver.observe(getSvg('trajectory-chart'));
  recalculateSafely();
}

start();
