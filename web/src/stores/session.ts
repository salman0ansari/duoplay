import { create } from "zustand";
import type { Room } from "../games/types";
type Session = {
  room?: Room;
  prev?: Room;
  connecting?: boolean;
  notice?: string;
  sheet?: string;
  choice?: string;
  code?: string;
  typing?: boolean;
  reaction?: { text: string; id: number };
  ack?: string;
};
export const useSession = create<Session>(() => ({}));
export const update = useSession.setState;
export const show = (sheet?: string, choice?: string) =>
  update({ sheet, choice });
export const entry = (choice?: string, code = "") =>
  update({ sheet: "entry", choice, code });
let timer: number;
export function toast(notice: string) {
  update({ notice });
  clearTimeout(timer);
  timer = window.setTimeout(() => update({ notice: "" }), 2700);
}
