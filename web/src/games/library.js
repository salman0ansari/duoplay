import { additions } from "./catalog";
import { extra } from "./registry";
export const games = {
  ludo: {
    title: "Ludo",
    time: "15–30 min",
    rules:
      "Roll a six to bring a pawn out. Tap a glowing pawn to move. Land on rivals to send them back, except on stars and starts. Sixes, captures and reaching home give another roll. A third consecutive six ends your turn. Get all four home by exact rolls.",
  },
  snakes: {
    title: "Snakes & Ladders",
    time: "5–10 min",
    rules:
      "Start off the board. Roll to move automatically. Climb from the foot of a ladder or slide down from a snake’s head. Six earns another roll. Reach 100 exactly to win.",
  },
  ...additions,
  ...extra,
};
