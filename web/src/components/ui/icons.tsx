const icons = {
  close: "M6 6l12 12M6 18 18 6",
  more: "M5 12h.1M12 12h.1M19 12h.1",
  smile:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M8 14q4 5 8 0M9 9v.5M15 9v.5",
  up: "M12 20V4m-7 7 7-7 7 7",
  down: "M12 4v16m-7-7 7 7 7-7",
  reply: "M10 5 3 11l7 6v-4c6 0 9 2 11 6 0-8-4-11-11-11z",
  heart: "M12 21 3.5 12.4C-2 6.5 6 0 12 6.6 18 0 26 6.5 20.5 12.4Z",
  chat: "M21 11a9 9 0 0 1-12 8.5L3 21l1.5-5A9 9 0 1 1 21 11 M8 10h8m-8 4h5",
  random:
    "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3",
  stats: "M4 20v-7h4v7zM10 20V4h4v16zM16 20V9h4v11z",
  games: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  sound: "M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.1",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
  people:
    "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 20v-1q0-5 7-5t7 5v1 M16 4q6 4 0 8m2 3q4 1 4 5",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  join: "M12 4h8v16h-8 M2 12h12m-5-5 5 5-5 5",
  link: "M9 14l6-6m-5 0 3-3a4.5 4.5 0 1 1 6 6l-3 3m-2 1-3 3a4.5 4.5 0 1 1-6-6l3-3",
};
export const icon = (k: keyof typeof icons) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinejoin="round"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d={icons[k]} />
  </svg>
);
