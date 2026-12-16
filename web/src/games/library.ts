import type { Meta } from "./types";
const additions = {
  memory: {
    title: "Memory Match",
    time: "5–10 min",
    rules:
      "Flip two tiles. Matching pairs score a point and another turn. End your turn after a mismatch. Find the most pairs to win.",
    color: "#9763ef",
    art: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20180%20180%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x2%3D%22.6%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239763ef%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23151031%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22180%22%20height%3D%22180%22%20rx%3D%2232%22%20fill%3D%22url(%23g)%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20opacity%3D%22.18%22%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2278%22%2F%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2263%22%2F%3E%3Cpath%20d%3D%22M0%2090H180M90%200V180%22%2F%3E%3C%2Fg%3E%3Ctext%20x%3D%2290%22%20y%3D%22122%22%20text-anchor%3D%22middle%22%20font-size%3D%2291%22%3E%F0%9F%A6%8B%3C%2Ftext%3E%3C%2Fsvg%3E",
  },
  fleet: {
    title: "Battleship",
    time: "5–10 min",
    rules:
      "Your three ships occupy 4, 3 and 2 squares on a private grid. Scan the other sea. Hits give another scan. Find all nine squares to win.",
    color: "#1383a9",
    art: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20180%20180%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x2%3D%22.6%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%231383a9%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23151031%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22180%22%20height%3D%22180%22%20rx%3D%2232%22%20fill%3D%22url(%23g)%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20opacity%3D%22.18%22%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2278%22%2F%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2263%22%2F%3E%3Cpath%20d%3D%22M0%2090H180M90%200V180%22%2F%3E%3C%2Fg%3E%3Ctext%20x%3D%2290%22%20y%3D%22122%22%20text-anchor%3D%22middle%22%20font-size%3D%2291%22%3E%E2%9B%B5%3C%2Ftext%3E%3C%2Fsvg%3E",
  },
  chain: {
    title: "Chain Reaction",
    time: "5–10 min",
    rules:
      "Add a dot to an empty square or your own. A full cell bursts into its neighbors and converts their dots. Eliminate the other color to win.",
    color: "#cf507c",
    art: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20180%20180%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x2%3D%22.6%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23cf507c%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23151031%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22180%22%20height%3D%22180%22%20rx%3D%2232%22%20fill%3D%22url(%23g)%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20opacity%3D%22.18%22%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2278%22%2F%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2263%22%2F%3E%3Cpath%20d%3D%22M0%2090H180M90%200V180%22%2F%3E%3C%2Fg%3E%3Ctext%20x%3D%2290%22%20y%3D%22122%22%20text-anchor%3D%22middle%22%20font-size%3D%2291%22%3E%E2%9A%A1%3C%2Ftext%3E%3C%2Fsvg%3E",
  },
  song: {
    title: "Antakshari",
    time: "5–10 min",
    rules:
      "Type a song title. Your partner accepts or rejects it. The last letter of the last accepted title starts the next song. Use the same script. No repeats. Most accepted songs in ten turns wins.",
    color: "#ce4585",
    art: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20180%20180%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x2%3D%22.6%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23ce4585%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23151031%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22180%22%20height%3D%22180%22%20rx%3D%2232%22%20fill%3D%22url(%23g)%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20opacity%3D%22.18%22%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2278%22%2F%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2263%22%2F%3E%3Cpath%20d%3D%22M0%2090H180M90%200V180%22%2F%3E%3C%2Fg%3E%3Ctext%20x%3D%2290%22%20y%3D%22122%22%20text-anchor%3D%22middle%22%20font-size%3D%2291%22%3E%F0%9F%8E%99%EF%B8%8F%3C%2Ftext%3E%3C%2Fsvg%3E",
  },
  escape: {
    title: "Escape Room",
    time: "5–10 min",
    rules:
      "Escape the Night Express together. Each partner gets a different clue. Share clues in chat and enter the three codes together. Keep any leading zero.",
    color: "#208a82",
    art: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20180%20180%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x2%3D%22.6%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23208a82%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23151031%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22180%22%20height%3D%22180%22%20rx%3D%2232%22%20fill%3D%22url(%23g)%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20opacity%3D%22.18%22%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2278%22%2F%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2263%22%2F%3E%3Cpath%20d%3D%22M0%2090H180M90%200V180%22%2F%3E%3C%2Fg%3E%3Ctext%20x%3D%2290%22%20y%3D%22122%22%20text-anchor%3D%22middle%22%20font-size%3D%2291%22%3E%F0%9F%94%90%3C%2Ftext%3E%3C%2Fsvg%3E",
  },
  pool: {
    title: "8 Ball Pool",
    time: "10–20 min",
    rules:
      "Pull back anywhere and release to shoot. The first clean pocket assigns stripes or solids. Clear your group, then sink the eight. An early eight loses. Scratches and wrong first contact reset the cue and pass the turn.",
    color: "#0b956f",
    art: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20180%20180%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x2%3D%22.6%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%230b956f%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23151031%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22180%22%20height%3D%22180%22%20rx%3D%2232%22%20fill%3D%22url(%23g)%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20opacity%3D%22.18%22%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2278%22%2F%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2263%22%2F%3E%3Cpath%20d%3D%22M0%2090H180M90%200V180%22%2F%3E%3C%2Fg%3E%3Ctext%20x%3D%2290%22%20y%3D%22122%22%20text-anchor%3D%22middle%22%20font-size%3D%2291%22%3E%F0%9F%8E%B1%3C%2Ftext%3E%3C%2Fsvg%3E",
  },
  carrom: {
    title: "Carrom",
    time: "10–20 min",
    rules:
      "Freestyle scoring. Slide your blue striker along the line. Pull back elsewhere to shoot. Each coin scores one, the red queen scores three. Pocketing the striker costs a point and ends your turn. Most points wins.",
    color: "#c87f36",
    art: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20180%20180%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x2%3D%22.6%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23c87f36%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23151031%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22180%22%20height%3D%22180%22%20rx%3D%2232%22%20fill%3D%22url(%23g)%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20opacity%3D%22.18%22%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2278%22%2F%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2263%22%2F%3E%3Cpath%20d%3D%22M0%2090H180M90%200V180%22%2F%3E%3C%2Fg%3E%3Ctext%20x%3D%2290%22%20y%3D%22122%22%20text-anchor%3D%22middle%22%20font-size%3D%2291%22%3E%F0%9F%AA%99%3C%2Ftext%3E%3C%2Fsvg%3E",
  },
  hockey: {
    title: "Air Hockey",
    time: "5–10 min",
    rules:
      "Both players tap Ready. Drag on the lower half to deflect the puck into the opposite goal. First to five wins. Play stops when a player disconnects.",
    color: "#2389ab",
    art: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20180%20180%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x2%3D%22.6%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%232389ab%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23151031%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22180%22%20height%3D%22180%22%20rx%3D%2232%22%20fill%3D%22url(%23g)%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20opacity%3D%22.18%22%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2278%22%2F%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2290%22%20r%3D%2263%22%2F%3E%3Cpath%20d%3D%22M0%2090H180M90%200V180%22%2F%3E%3C%2Fg%3E%3Ctext%20x%3D%2290%22%20y%3D%22122%22%20text-anchor%3D%22middle%22%20font-size%3D%2291%22%3E%F0%9F%8F%92%3C%2Ftext%3E%3C%2Fsvg%3E",
  },
  draw: {
    title: "Draw & Guess",
    time: "5–10 min",
    rules:
      "Take turns sketching a secret word. Your partner can try as many guesses as they like. Each correct guess earns the guesser one point. Either player can skip. Six drawings per match.",
    color: "#e95977",
  },
  emoji: {
    title: "Emoji Guess",
    time: "3–5 min",
    rules:
      "Decode Indian films, dishes, festivals and places. Pick in secret. Each correct answer earns a point. Highest score after six clues wins.",
    color: "#ec8934",
  },
  connect: {
    title: "Connect Four",
    time: "5–10 min",
    rules:
      "Tap a column to drop your disc. Connect four horizontally, vertically or diagonally to win.",
    color: "#434ad6",
  },
  dots: {
    title: "Dots & Boxes",
    time: "5–10 min",
    rules:
      "Tap a gap between two dots to draw a line. Closing a box scores a point and gives you another move. Claim the most of the 16 boxes.",
    color: "#147fc5",
  },
  know: {
    title: "Know Me Better",
    time: "3–5 min",
    rules:
      "One player picks their preference, the other predicts it. The predictor gets one point for a match. Swap roles each round for six rounds.",
    color: "#bc458e",
  },
  mind: {
    title: "Same Mind",
    time: "3–5 min",
    rules:
      "Both type an answer in secret. Match as many of six prompts as you can together. Spaces, punctuation and capitalization don’t matter.",
    color: "#6e40bb",
  },
  ttt: {
    title: "Tic-Tac-Toe",
    time: "1–2 min",
    rules:
      "Take turns placing an X or an O. Make a line of three in any direction. If the board fills without a line, it’s a draw.",
    color: "#b689f5",
    art: "assets/covers/ttt.svg",
  },
  reversi: {
    title: "Reversi",
    time: "5–10 min",
    rules:
      "On the 6×6 board, place a disc to trap and flip a line of your partner’s discs. Highlighted cells are legal moves. A player with no move passes automatically. Most discs wins.",
    color: "#68dcb5",
    art: "assets/covers/reversi.svg",
  },
  rps: {
    title: "Rock Paper Scissors",
    time: "1–3 min",
    rules:
      "Both choose in secret. Rock beats Scissors, Scissors beats Paper, and Paper beats Rock. First to win three rounds wins the match. After five rounds, most wins takes it; tied rounds give no points.",
    color: "#fbab68",
    art: "assets/covers/rps.svg",
  },
};
import { extra } from "./registry";
export const games: Record<string, Meta> = {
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

export const featured = ["ludo", "snakes"];
export const cover = (id: string) =>
  games[id].art || "/assets/covers/" + id + ".webp";
export function randomGame(ignore?: string) {
  const pool = Object.keys(games).filter((id) => id !== ignore);
  return pool[Math.floor(Math.random() * pool.length)];
}
export const together =
  "city jigsaw mystery mind escape sudoku crossword maze platform would truth".split(
    " ",
  );
