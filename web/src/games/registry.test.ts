import { games } from "./library";
import { it, expect } from "vitest";
import { extra, views, groups } from "./registry";
import { gates } from "../engine/renderer/paint";
it("connects every additional title to a board and a lobby filter", () => {
  expect(Object.keys(extra)).toHaveLength(35);
  expect(Object.keys(games)).toHaveLength(54);
  expect(Object.keys(views).sort()).toEqual(Object.keys(games).sort());
  for (const id of Object.keys(extra)) expect(groups[id]).toBeTruthy();
});
it("positions boosts on open lanes", () => {
  const rows = gates(100);
  expect(rows[0].y).toBe(200);
  expect(rows[1].boost).toBe(true);
  expect(rows[0].lane).not.toBe(rows[1].lane);
});
