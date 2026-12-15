import { create } from "zustand";
import type { Room } from "../games/types";
type Session = {
  room?: Room;
  prev?: Room;
  changed?: boolean;
  connecting?: boolean;
};
export const useSession = create<Session>(() => ({}));
export function update(next: Session) {
  useSession.setState(next, true);
}
