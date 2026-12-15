import type { Meta, Props } from "./types";
import { lazy, type ComponentType } from "react";
const list: Record<string, [string, string, string, string, string]> = {
  chess: [
    "Chess",
    "♞",
    "#3289a8",
    "Board",
    "Pick a piece, then a highlighted square. Put the opposing king in checkmate. Choose a promotion when a pawn reaches the last rank.",
  ],
  checkers: [
    "Checkers",
    "🔴",
    "#a44aa4",
    "Board",
    "Move diagonally. Take mandatory jumps and continue a capture chain. Reach the far side to crown a king.",
  ],
  bowling: [
    "Mini Bowling",
    "🎳",
    "#278e70",
    "Sports",
    "Set aim and power. Knock down all ten pins in two rolls. Strikes earn two bonus points over five frames.",
  ],
  pingpong: [
    "Table Tennis",
    "🏓",
    "#e36054",
    "Sports",
    "Drag vertically to move your paddle. Deflect the ball at an angle by returning it near the edge.",
  ],
  foosball: [
    "Foosball",
    "🥅",
    "#585edb",
    "Sports",
    "Drag vertically to control both rods. Guide the ball into the opposing goal.",
  ],
  blink: [
    "Blinking Memory",
    "💡",
    "#3289a8",
    "Brain",
    "Watch four pads light up. Repeat the sequence in order. The pattern grows every round.",
  ],
  word: [
    "Word Duel",
    "🔤",
    "#a44aa4",
    "Brain",
    "Unscramble the word first to win a point. Five rounds.",
  ],
  hangman: [
    "Hangman",
    "🔡",
    "#278e70",
    "Brain",
    "Take turns choosing letters. Each matching letter scores. Solve the word before six misses.",
  ],
  sudoku: [
    "Sudoku Together",
    "🔢",
    "#e36054",
    "Together",
    "Select a blank square and place a digit. Use each digit once in every row, column and box.",
  ],
  crossword: [
    "Crossword Together",
    "📝",
    "#585edb",
    "Together",
    "Solve the word square. Across and down share the same clues. Tap again to change direction.",
  ],
  football: [
    "Mini Football",
    "⚽",
    "#3289a8",
    "Sports",
    "Drag your player to run up to the ball. Knock it through the other goal.",
  ],
  platform: [
    "Cooperative Platformer",
    "🌄",
    "#a44aa4",
    "Together",
    "Hold a direction and tap Jump. Both players must reach the flag on the highest ledge.",
  ],
  maze: [
    "Maze Escape",
    "🌀",
    "#278e70",
    "Together",
    "Move through the winding corridors to meet your partner. Every maze is different.",
  ],
  dominoes: [
    "Dominoes",
    "🀄",
    "#e36054",
    "Board",
    "Choose an end and match the number on an open tile. Draw if blocked. Empty your hand first.",
  ],
  tower: [
    "Virtual Block Tower",
    "🏗️",
    "#585edb",
    "Arcade",
    "Drop the moving block. Keep the upper stack balanced above every joint. The first player to topple it loses.",
  ],
  paper: [
    "Paper Football",
    "🔺",
    "#3289a8",
    "Sports",
    "Flick into the gold strip. Travel equals 1.25 times power minus drag. Score three touchdowns.",
  ],
  typing: [
    "Typing Race",
    "⌨️",
    "#a44aa4",
    "Arcade",
    "Type the exact phrase including capital letters. First correct entry scores each of five rounds.",
  ],
  bollywood: [
    "Bollywood Trivia",
    "🎬",
    "#278e70",
    "Social",
    "Choose an answer in secret. Reveal both picks to see who knows Hindi cinema best.",
  ],
  truth: [
    "Truth or Dare",
    "🎲",
    "#e36054",
    "Social",
    "Take turns choosing a prompt. Share your response in chat or skip any time.",
  ],
  would: [
    "Would You Rather",
    "🤔",
    "#585edb",
    "Social",
    "Choose privately between two possibilities. Compare your answers after both lock in.",
  ],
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
register(["platform"], () => import("./platform"));
register(["football"], () => import("./football"));
register(["foosball"], () => import("./foosball"));
register(["pingpong"], () => import("./pingpong"));
register(["paper"], () => import("./paper"));
register(["tower"], () => import("./tower"));
register(["bowling"], () => import("./bowling"));
register(["bollywood"], () => import("./bollywood"));
register(["would"], () => import("./would"));
register(["truth"], () => import("./truth"));
register(["blink"], () => import("./blink"));
register(["hangman"], () => import("./hangman"));
register(["typing"], () => import("./typing"));
register(["word"], () => import("./word"));
register(["maze"], () => import("./maze"));
register(["crossword"], () => import("./crossword"));
register(["sudoku"], () => import("./sudoku"));
register(["dominoes"], () => import("./dominoes"));
register(["checkers"], () => import("./checkers"));
register(["chess"], () => import("./chess"));
register(["archery"], () => import("./archery"));
register(["badminton"], () => import("./badminton"));
register(["blocks"], () => import("./blocks"));
register(["carrom"], () => import("./carrom"));
register(["categories"], () => import("./categories"));
register(["chain"], () => import("./chain"));
register(["charades"], () => import("./charades/Charades"));
register(["city"], () => import("./city/City"));
register(["color"], () => import("./color/ColorClash"));
register(["connect"], () => import("./connect"));
register(["cricket"], () => import("./cricket"));
register(["dots"], () => import("./dots"));
register(["draw"], () => import("./draw"));
register(["emoji"], () => import("./emoji"));
register(["escape"], () => import("./escape"));
register(["fleet"], () => import("./fleet"));
register(["golf"], () => import("./golf/Golf"));
register(["hockey"], () => import("./hockey"));
register(["jigsaw"], () => import("./jigsaw/Jigsaw"));
register(["know"], () => import("./know"));
register(["ludo"], () => import("./ludo"));
register(["memory"], () => import("./memory"));
register(["mind"], () => import("./mind"));
register(["mines"], () => import("./mines/Mines"));
register(["mystery"], () => import("./mystery/Mystery"));
register(["penalty"], () => import("./penalty"));
register(["pool"], () => import("./pool"));
register(["racing"], () => import("./racing"));
register(["reversi"], () => import("./reversi"));
register(["rps"], () => import("./rps"));
register(["snake"], () => import("./snake"));
register(["snakes"], () => import("./snakes"));
register(["song"], () => import("./song"));
register(["ttt"], () => import("./ttt"));
