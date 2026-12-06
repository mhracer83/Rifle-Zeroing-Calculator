// @ts-check
import { feetToMeters } from './units.js';

/** Temperature of the ICAO standard atmosphere at sea level. */
export const STANDARD_TEMPERATURE_F = 59;

const KELVIN_AT_FREEZING = 273.15;
const FAHRENHEIT_AT_FREEZING = 32;
const CELSIUS_PER_FAHRENHEIT_DEGREE = 5 / 9;
const STANDARD_SEA_LEVEL_PRESSURE_PA = 101325;
const PASCALS_PER_INHG = 3386.389;
// Barometric formula constants for the troposphere (ICAO standard atmosphere).
const BAROMETRIC_LAPSE_PER_METER = 2.25577e-5;
const BAROMETRIC_EXPONENT = 5.25588;
const DRY_AIR_GAS_CONSTANT = 287.058;
const WATER_VAPOR_GAS_CONSTANT = 461.495;
// Magnus formula constants for saturation vapor pressure over water.
const MAGNUS_BASE_PRESSURE_PA = 610.78;
const MAGNUS_COEFFICIENT = 7.5;
const MAGNUS_TEMPERATURE_OFFSET_C = 237.3;
const SPEED_OF_SOUND_AT_FREEZING_MPS = 331.3;
const MAX_HUMIDITY_PERCENT = 100;

/**
 * @typedef {object} Weather
 * @property {number} temperatureF
 * @property {number} altitudeFt
 * @property {number} humidityPercent
 * @property {number | null} stationPressureInHg Measured station pressure; when set it replaces the altitude estimate.
 */

/** @param {number} fahrenheit @returns {number} kelvin */
export function fahrenheitToKelvin(fahrenheit) {
  return (fahrenheit - FAHRENHEIT_AT_FREEZING) * CELSIUS_PER_FAHRENHEIT_DEGREE + KELVIN_AT_FREEZING;
}

/**
 * Air pressure where the shooter stands, measured if available, otherwise estimated from altitude.
 * @param {Weather} weather
 * @returns {number} pascals
 */
export function computeStationPressurePa(weather) {
  if (weather.stationPressureInHg !== null && weather.stationPressureInHg > 0) {
    return weather.stationPressureInHg * PASCALS_PER_INHG;
  }
  const altitudeM = feetToMeters(weather.altitudeFt);
  return STANDARD_SEA_LEVEL_PRESSURE_PA * Math.pow(1 - BAROMETRIC_LAPSE_PER_METER * altitudeM, BAROMETRIC_EXPONENT);
}

/**
 * @param {number} temperatureC
 * @param {number} humidityPercent
 * @returns {number} partial pressure of water vapor, pascals
 */
function computeVaporPressurePa(temperatureC, humidityPercent) {
  const relativeHumidity = Math.min(Math.max(humidityPercent, 0), MAX_HUMIDITY_PERCENT) / MAX_HUMIDITY_PERCENT;
  const saturationPressure =
    MAGNUS_BASE_PRESSURE_PA * 10 ** ((MAGNUS_COEFFICIENT * temperatureC) / (temperatureC + MAGNUS_TEMPERATURE_OFFSET_C));
  return relativeHumidity * saturationPressure;
}

/**
 * Density of moist air, treating dry air and water vapor as separate ideal gases.
 * @param {Weather} weather
 * @returns {number} kg/m³
 */
export function computeAirDensity(weather) {
  const temperatureK = fahrenheitToKelvin(weather.temperatureF);
  const totalPressure = computeStationPressurePa(weather);
  const vaporPressure = computeVaporPressurePa(temperatureK - KELVIN_AT_FREEZING, weather.humidityPercent);
  const dryAirDensity = (totalPressure - vaporPressure) / (DRY_AIR_GAS_CONSTANT * temperatureK);
  const vaporDensity = vaporPressure / (WATER_VAPOR_GAS_CONSTANT * temperatureK);
  return dryAirDensity + vaporDensity;
}

/**
 * @param {number} temperatureF
 * @returns {number} meters per second
 */
export function computeSpeedOfSound(temperatureF) {
  return SPEED_OF_SOUND_AT_FREEZING_MPS * Math.sqrt(fahrenheitToKelvin(temperatureF) / KELVIN_AT_FREEZING);
}
