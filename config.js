"use strict";
// Everything a parent may want to change. Reload the page after editing; a running session keeps its old times.
// work/play = number of drawings; workMin/playMin = minutes each drawing lasts.
const PRESETS = [
  { name: "20 min y jugamos 5", work: 4, workMin: 5, play: 1, playMin: 5, rounds: 1 },
  { name: "Espera corta: 15 y 15", work: 3, workMin: 5, play: 1, playMin: 15, rounds: 1 },
  { name: "1 hora: 40 y 20", work: 4, workMin: 10, play: 2, playMin: 10, rounds: 1 },
  { name: "3 horas: 40 y 20, tres veces", work: 4, workMin: 10, play: 2, playMin: 10, rounds: 3 },
];
// Photos of the child's drawings, in order, e.g. ["drawings/1.jpg", "drawings/2.jpg"]. Empty = simple shapes.
const DRAWINGS = [];
