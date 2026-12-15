import { z } from "zod";
const saved = z.array(
  z.object({
    game: z.string(),
    names: z.string(),
    code: z.string().regex(/^[A-Z2-7]{8}$/),
  }),
);
export function rooms() {
  try {
    return saved.parse(JSON.parse(localStorage.duoRooms || "[]"));
  } catch {
    return [];
  }
}
export function nonce() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
