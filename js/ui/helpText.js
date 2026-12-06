// @ts-check
/** Plain-language explanations shown behind each field's "?" button, keyed by field id. */

/** @type {Readonly<Record<string, string>>} */
export const HELP_TEXT = Object.freeze({
  'cartridge-preset': 'Choose the closest match to your ammo. It fills in typical numbers for speed, weight and BC, shown under this box. Then look at your ammo box: if its numbers are different, type them in. Your cartridge stays selected and is marked “edited”. If your ammo isn\'t listed, type in its box figures and use “Save your own ammo” to add it to the list.',
  'muzzle-velocity': 'How fast the bullet leaves the barrel, in feet per second. It\'s printed on most ammo boxes, often labeled “muzzle velocity” or “MV”. This number matters most for accurate results.',
  'bullet-weight': 'Printed on the box, for example “168 gr”. It\'s only used to work out hitting energy.',
  'ballistic-coefficient': 'Ballistic coefficient: how well the bullet cuts through the air, usually between 0.1 and 0.8. Higher means less drop and less wind drift. It\'s on the box or the maker\'s website.',
  'drag-model': 'BCs come in two kinds, G1 and G7. Most boxes list G1. If you see two numbers, the smaller one (about 0.2 to 0.35) is G7. Pick the type that matches the number you entered.',
  'velocity-source': 'Ammo makers measure speed in a long test barrel. A shorter barrel shoots slower, and the calculator adjusts for that. If you measured speed from your own rifle with a chronograph, choose that option and barrel length won\'t matter.',
  'barrel-length': 'Measure from the end of the muzzle to the closed bolt, or check the rifle maker\'s specs. Don\'t include a muzzle brake or suppressor.',
  'test-barrel-length': 'The barrel length the ammo maker tested with. It\'s usually 24″ for rifle ammo. Picking your cartridge above fills in a typical value.',
  'fps-per-inch': 'How much speed the bullet loses for each inch your barrel is shorter than the ammo maker\'s test barrel. It\'s about 25 for most rifles, 30 to 35 for magnums, and 5 for .22 LR. Very short barrels lose speed faster: under about 14.5″ (for example a 10.3″ or 11.5″ AR), use about 35. Leave it alone if you\'re not sure, or measure your speed with a chronograph and choose “I measured it from my rifle” above.',
  'sight-setup': 'How high the sight sits above the barrel changes where shots land up close. Pick your setup for a typical value, or choose to measure it yourself.',
  'sight-height': 'Measure from the center of the scope\'s front lens straight down to the center of the barrel. Pick “I\'ll measure it myself” above to type in your own number.',
  'zero-range': 'The distance where your bullet hits exactly where you aim. 100 yd is most common for scoped rifles, 50 yd for ARs and .22s, and hunters often use 200 yd. “Best Hunting Zero” at the bottom of the page suggests one.',
  turret: 'Printed on your scope\'s adjustment caps, for example “¼ MOA” or “1 click = ¼ in at 100 yd” (the same thing). “0.1 MRAD” means 0.1 MIL.',
  temperature: 'Air temperature where you\'re shooting. Cold air is thicker, so bullets drop a little more.',
  altitude: 'Height above sea level where you\'re shooting. Air is thinner up high, so bullets drop less. Many weather and compass apps show it.',
  'station-pressure': 'Leave this blank unless you have a weather meter such as a Kestrel. Use the raw station reading, not the sea-level pressure from a weather report. When this is filled in, altitude isn\'t needed.',
  humidity: 'Humidity has a tiny effect. 50% is fine if you\'re not sure.',
  'wind-speed': 'Wind pushes the bullet sideways. Leave it at 0 for calm days. The wind columns in the table show how much to adjust for it.',
  'wind-clock': 'Picture a clock with your target at 12. Wind blowing from your right is 3 o\'clock, and from your left is 9. Wind straight from 12 or 6 hardly moves the bullet sideways.',
  inclination: 'Shooting steeply up or down a hill makes bullets hit a little high. Leave it at 0 on flat ground. It only matters past about 15°.',
  'check-range': 'The distance of the target you\'re shooting at today. Many people zero at a short range like 25 yd. The big result shows where shots should land there so you end up zeroed at your zero distance.',
  'chart-range': 'How far out the chart and table go.',
  'row-step': 'The gap in yards between rows in the dope card.',
  'vital-zone': 'The size of the area you need to hit: about 8″ for deer, 10″ for elk, and 4″ for coyotes and varmints. It\'s used for point-blank range and the shaded strip on the chart.',
  'sight-in-distance': 'How far away the target you just shot at was.',
  'group-vertical': 'Measure straight up or down from where you aimed to the middle of your group, then choose whether the group was low or high.',
  'group-horizontal': 'Measure straight left or right from where you aimed to the middle of your group, then choose which side it was on.',
  'is-zeroing-short': 'Leave this on if you\'re shooting closer than your zero distance. At 25 yd, a 100 yd zero should hit a little low, so the clicks account for that. If your target is at your zero distance, it makes no difference.',
});

const MEASURED_SPEED_REASON = 'Not needed: speed was measured from your rifle';

/** Why a field is grayed out, keyed by field id. */
/** @type {Readonly<Record<string, string>>} */
export const DISABLED_REASONS = Object.freeze({
  'barrel-length': MEASURED_SPEED_REASON,
  'test-barrel-length': MEASURED_SPEED_REASON,
  'fps-per-inch': MEASURED_SPEED_REASON,
  'sight-height': 'Set by your sight setup',
  altitude: 'Not needed: using station pressure',
  'wind-clock': 'Not needed: no wind',
});
