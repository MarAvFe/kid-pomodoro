"use strict";
// Everything a parent may want to change. Reload the page after editing; a running session keeps its old times.
// Minutes: wait, play, and how long each drawing lasts (block). rounds = how many wait + play pairs are on screen.
const PRESETS = [
  { name: "20 y jugamos 5", wait: 20, play: 5, block: 5, rounds: 1 },
  { name: "15 y jugamos 15", wait: 15, play: 15, block: 5, rounds: 1 },
  { name: "40 y jugamos 20", wait: 40, play: 20, block: 10, rounds: 1 },
  { name: "40 y 20, tres veces", wait: 40, play: 20, block: 10, rounds: 3 },
];
// Photos of the child's drawings, in order, e.g. ["drawings/1.jpg", "drawings/2.jpg"]. Empty = simple shapes.
const DRAWINGS = [];
