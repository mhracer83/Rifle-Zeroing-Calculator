// @ts-check
/**
 * Standard projectile drag curves as [Mach number, drag coefficient] pairs.
 * A bullet's ballistic coefficient is quoted against one of these reference shapes.
 */

/** @typedef {'G1' | 'G7'} DragModel */
/** @typedef {ReadonlyArray<readonly [number, number]>} DragTable */

/** @type {DragTable} */
const G1_TABLE = [[0,.2629],[.05,.2558],[.1,.2487],[.15,.2413],[.2,.2344],[.25,.2278],[.3,.2214],[.35,.2155],[.4,.2104],[.45,.2061],[.5,.2032],[.55,.202],[.6,.2034],[.7,.2165],[.725,.223],[.75,.2313],[.775,.2417],[.8,.2546],[.825,.2706],[.85,.2901],[.875,.3136],[.9,.3415],[.925,.3734],[.95,.4084],[.975,.4448],[1,.4805],[1.025,.5136],[1.05,.5427],[1.075,.5677],[1.1,.5883],[1.125,.6053],[1.15,.6191],[1.2,.6393],[1.25,.6518],[1.3,.6589],[1.35,.6621],[1.4,.6625],[1.45,.6607],[1.5,.6573],[1.55,.6528],[1.6,.6474],[1.65,.6413],[1.7,.6347],[1.75,.628],[1.8,.621],[1.85,.6141],[1.9,.6072],[1.95,.6003],[2,.5934],[2.05,.5867],[2.1,.5804],[2.15,.5743],[2.2,.5685],[2.25,.563],[2.3,.5577],[2.35,.5527],[2.4,.5481],[2.45,.5438],[2.5,.5397],[2.6,.5325],[2.7,.5264],[2.8,.5211],[2.9,.5168],[3,.5133],[3.2,.5084],[3.4,.5054],[3.6,.503],[3.8,.5016],[4,.5006],[4.5,.4993],[5,.4988]];

/** @type {DragTable} */
const G7_TABLE = [[0,.1198],[.1,.1196],[.2,.1193],[.3,.1194],[.4,.1193],[.5,.1194],[.6,.1194],[.65,.1197],[.7,.1202],[.725,.1207],[.75,.1215],[.775,.1226],[.8,.1242],[.825,.1266],[.85,.1306],[.875,.1368],[.9,.1464],[.925,.166],[.95,.2054],[.975,.2993],[1,.3803],[1.025,.4015],[1.05,.4043],[1.075,.4034],[1.1,.4014],[1.125,.3987],[1.15,.3955],[1.2,.3884],[1.25,.381],[1.3,.3732],[1.35,.3657],[1.4,.358],[1.5,.344],[1.6,.3315],[1.7,.3209],[1.8,.3117],[1.9,.3042],[2,.298],[2.1,.2922],[2.2,.2864],[2.3,.2807],[2.4,.2752],[2.5,.2697],[2.6,.2643],[2.7,.2588],[2.8,.2533],[2.9,.2479],[3,.2424],[3.2,.2313],[3.4,.2205],[3.6,.2106],[3.8,.2017],[4,.1935],[4.5,.1765],[5,.1618]];

/** @type {Readonly<Record<DragModel, DragTable>>} */
export const DRAG_TABLES = Object.freeze({ G1: G1_TABLE, G7: G7_TABLE });

/**
 * @param {string} model
 * @returns {model is DragModel}
 */
export function isDragModel(model) {
  return Object.hasOwn(DRAG_TABLES, model);
}

/**
 * Drag coefficient at a Mach number, linearly interpolated and clamped to the table's ends.
 * @param {DragTable} table
 * @param {number} mach
 * @returns {number}
 */
export function lookupDragCoefficient(table, mach) {
  const lastIndex = table.length - 1;
  if (mach <= table[0][0]) return table[0][1];
  if (mach >= table[lastIndex][0]) return table[lastIndex][1];

  let lowIndex = 0;
  let highIndex = lastIndex;
  while (highIndex - lowIndex > 1) {
    const middleIndex = (lowIndex + highIndex) >> 1;
    if (table[middleIndex][0] > mach) highIndex = middleIndex;
    else lowIndex = middleIndex;
  }
  const [lowMach, lowDrag] = table[lowIndex];
  const [highMach, highDrag] = table[highIndex];
  return lowDrag + ((highDrag - lowDrag) * (mach - lowMach)) / (highMach - lowMach);
}
