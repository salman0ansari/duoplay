import type { Props } from "../types";
import { useState } from "react";
async function compress(file: File) {
  const source = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 440;
  const side = Math.min(source.width, source.height);
  canvas
    .getContext("2d")!
    .drawImage(
      source,
      (source.width - side) / 2,
      (source.height - side) / 2,
      side,
      side,
      0,
      0,
      440,
      440,
    );
  source.close();
  for (const quality of [0.8, 0.55, 0.35, 0.15]) {
    const data = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (data.length < 64000) return data;
  }
  throw Error("Choose a smaller photo");
}
export default function Jigsaw({ r, active, send }: Props) {
  const [pick, select] = useState(-1),
    [error, setError] = useState("");
  return (
    <>
      <div className="cells four">
        {r.Line.map((v, i) => (
          <button
            key={i}
            aria-label={"Piece " + (v + 1)}
            style={{
              backgroundImage:
                "url(" +
                (r.Photo
                  ? "data:image/jpeg;base64," + r.Photo
                  : "/assets/covers/snakes.webp") +
                ")",
              backgroundSize: "400% 400%",
              backgroundPosition:
                ((v % 4) * 100) / 3 +
                "% " +
                (Math.floor(v / 4) * 100) / 3 +
                "%",
            }}
            aria-pressed={i === pick}
            disabled={!active}
            onClick={() => {
              if (pick < 0) select(i);
              else {
                send("swap", pick, "", "", { XY: [i, 0, 0, 0] });
                select(-1);
              }
            }}
          />
        ))}
      </div>
      {active && !r.Photo && !r.Step ? (
        <label className="upload">
          Choose photo · shared and saved in this room
          <input
            hidden
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file)
                try {
                  send("photo", 0, await compress(file));
                } catch {
                  setError("Try another photo");
                }
            }}
          />
          {error}
        </label>
      ) : (
        <small>{r.Step} swaps</small>
      )}
    </>
  );
}
