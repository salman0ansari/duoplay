import type { Room } from "../types/protocol";
export type { Room, Vec, Arena } from "../types/protocol";
export type Send = (
  action: string,
  piece?: number,
  text?: string,
  game?: string,
  stroke?: { XY: number[]; Color?: number; Width?: number },
  proposal?: number,
) => boolean;
export type Props = { r: Room; send: Send; active: boolean; mine: boolean };
export type Meta = {
  title: string;
  time: string;
  color?: string;
  art?: string;
  rules: string;
};
