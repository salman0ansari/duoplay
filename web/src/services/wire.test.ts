import { it, expect } from "vitest";
import { control, decode } from "./wire";
import { snapshot } from "../types/protocol";
it("encodes signed directional input in network byte order", () =>
  expect([...new Uint8Array(control("control", 5, -20, [33]))]).toEqual([
    1, 0, 0, 0, 5, 255, 236, 0, 33, 0, 0, 0, 0, 0, 0,
  ]));
it("decodes compressed snapshots and rejects missing room fields", async () => {
  const bytes = await new Response(
    new Blob(['{"Game":"chess"}'])
      .stream()
      .pipeThrough(new CompressionStream("gzip")),
  ).arrayBuffer();
  const value = await decode(bytes);
  expect(value).toEqual({ Game: "chess" });
  expect(snapshot.safeParse(value).success).toBe(false);
});
