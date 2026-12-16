export function control(
  action: string,
  round: number,
  piece: number,
  xy: number[] = [],
) {
  const data = new DataView(new ArrayBuffer(15));
  data.setUint8(0, action === "control" ? 1 : 2);
  data.setUint32(1, round);
  data.setInt16(5, piece);
  xy.slice(0, 4).forEach((v, i) => data.setInt16(7 + i * 2, v));
  return data.buffer;
}
export async function decode(data: string | ArrayBuffer): Promise<unknown> {
  const text =
    typeof data === "string"
      ? data
      : await new Response(
          new Blob([data])
            .stream()
            .pipeThrough(new DecompressionStream("gzip")),
        ).text();
  return JSON.parse(text);
}
