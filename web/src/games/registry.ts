import type { Meta, Props } from "./types";
import { lazy, type ComponentType } from "react";
const list: Record<string, [string, string, string, string, string]> = {
  cricket: [
    "Gully Cricket",
    "🏏",
    "#16886b",
    "Sports",
    "Bat and bowl in secret. Matching numbers mean out. Each innings ends after six balls or one wicket. Chase the first score.",
  ],
  racing: [
    "Mini Racing",
    "🏎️",
    "#d83f69",
    "Arcade",
    "Tap a lane to dodge barriers and collect lightning boosts. Race to 1,000 m.",
  ],
  golf: [
    "Mini Golf",
    "⛳",
    "#239d80",
    "Sports",
    "Aim at a spot on the green, then putt. Longer shots travel farther. Sink in eight shots or fewer. Score 9 minus strokes on each of three holes.",
  ],
  color: [
    "Color Clash",
    "🎴",
    "#e84c74",
    "Board",
    "Match the colour or number. Reverse gives another turn. Stack +2 cards or draw the penalty. Empty your hand first.",
  ],
  badminton: [
    "Badminton",
    "🏸",
    "#4a6add",
    "Sports",
    "Tap or drag on your half to run under the shuttle. Returns are automatic. First to five wins.",
  ],
  penalty: [
    "Penalty Shootout",
    "⚽",
    "#199a75",
    "Sports",
    "Shoot or dive in secret. Equal directions mean a save. Five kicks per player.",
  ],
  blocks: [
    "Falling Blocks",
    "🧱",
    "#655ae0",
    "Arcade",
    "Rotate, slide and drop. Clear a full row to send a broken row to your partner. Survive longer.",
  ],
  mystery: [
    "Murder Mystery",
    "🔎",
    "#944177",
    "Together",
    "Inspect evidence in turns. Compare two clues against four alibis and accuse the culprit together.",
  ],
  city: [
    "City Builder",
    "🏙️",
    "#3384c0",
    "Together",
    "Take turns zoning 25 lots. Markets earn 4 coins. Power stations support four homes. Reach 30 residents and three parks.",
  ],
  jigsaw: [
    "Jigsaw",
    "🧩",
    "#ad58bf",
    "Together",
    "Tap two pieces to swap. Solve the picture together. Before the first move either player can choose a photo.",
  ],
  archery: [
    "Archery Arcade",
    "🎯",
    "#e06843",
    "Sports",
    "Tap the moving bullseye. The centre earns ten points. Highest score after 45 seconds wins.",
  ],
  snake: [
    "Snake Duel",
    "🐍",
    "#439847",
    "Arcade",
    "Steer, collect fruit, avoid walls and both trails. Last snake alive wins.",
  ],
  mines: [
    "Minesweeper Duel",
    "💎",
    "#3974c2",
    "Brain",
    "Race on the same field. Numbers count adjacent mines. Safe tiles earn one point and mines cost three.",
  ],
  categories: [
    "Name Place Animal Thing",
    "✍️",
    "#d49132",
    "Social",
    "Enter four distinct words for the letter. Two points for each unique answer, one for a match and a bonus for finishing first. Review categories together. Five rounds.",
  ],
  charades: [
    "Dumb Charades",
    "🎭",
    "#9a55d1",
    "Social",
    "Act out a film using your camera or in person. Your partner types the title. Switch after a correct guess or skip. Six films.",
  ],
};
export const extra: Record<string, Meta> = {};
export const groups: Record<string, string> = {};
for (const [id, [title, symbol, color, category, rules]] of Object.entries(
  list,
)) {
  groups[id] = category;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><defs><linearGradient id="a" x2="0.75" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#171633"/></linearGradient></defs><rect width="180" height="180" rx="32" fill="url(#a)"/><g fill="none" stroke="white" opacity=".15"><circle cx="90" cy="90" r="76"/><circle cx="90" cy="90" r="61"/><path d="M0 90H180M90 0V180"/></g><text x="90" y="122" text-anchor="middle" font-size="91">${symbol}</text></svg>`;
  extra[id] = {
    title,
    color,
    rules,
    art: "data:image/svg+xml," + encodeURIComponent(svg),
    time: category === "Arcade" ? "1–3 min" : "3–8 min",
  };
}
export const views: Partial<Record<string, ComponentType<Props>>> = {};
function register(
  ids: string[],
  load: () => Promise<{ default: ComponentType<Props> }>,
) {
  const view = lazy(load);
  for (const id of ids) views[id] = view;
}
register(["cricket", "penalty", "categories"], () => import("./duels/Duels"));
register(["city"], () => import("./tabletop/City"));
register(["color"], () => import("./tabletop/ColorClash"));
register(["jigsaw"], () => import("./tabletop/Jigsaw"));
register(["mystery"], () => import("./tabletop/Mystery"));
register(["mines"], () => import("./tabletop/Mines"));

register(["golf"], () => import("./golf/Golf"));
register(["charades"], () => import("./charades/Charades"));
register(
  ["snake", "blocks", "racing", "badminton", "archery"],
  () => import("./arena/Arena"),
);
