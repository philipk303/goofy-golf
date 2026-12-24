import snack from './snack.js';
import sea from './sea.js';
import space from './space.js';
import monster from './monster.js';
import park from './park.js';
import wizard from './wizard.js';
export const COURSES = [park, wizard, snack, sea, space, monster];
export const courseById = id => COURSES.find(c => c.id === id);
export const parOf = c => c.holes.reduce((s, h) => s + h.par, 0);
