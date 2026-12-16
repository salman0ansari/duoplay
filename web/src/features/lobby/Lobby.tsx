import { useRef } from "react";
import { useState, type CSSProperties } from "react";
import { motion } from "framer-motion";
import useSound from "use-sound";
import { entry } from "../../stores/session";
import { icon as icons } from "../../components/ui/icons";
import { rooms } from "../../utils/history";
import { PairedRooms } from "../pairing/PairedRooms";
import { cover, games, featured, randomGame } from "../../games/library";
import { groups } from "../../games/registry";
import type { Meta } from "../../games/types";
import css from "./Lobby.module.css";
import click from "./click";

const catalog: Record<string, Meta> = games;
const categories: Record<string, string> = { ...groups };
for (const [name, ids] of Object.entries({
  Board: "ludo snakes connect dots ttt reversi",
  Sports: "pool carrom hockey",
  Arcade: "chain rps",
  Brain: "fleet memory",
  Social: "draw emoji song",
  Together: "escape mind know",
}))
  for (const id of ids.split(" ")) categories[id] = name;
type Saved = { game: string; names: string; code: string };
export default function Lobby() {
  const [play] = useSound(click, { volume: 0.3 });
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>(() =>
    JSON.parse(localStorage.duoFavorites || "[]"),
  );
  const [history, setHistory] = useState(false);
  const saved: Saved[] = rooms().filter(
    (x: Saved) =>
      Object.hasOwn(catalog, x.game) && /^[A-Z2-7]{8}$/.test(x.code),
  );
  const ids = Object.keys(catalog).filter(
    (id) =>
      (filter === "All" ||
        (filter === "Favourites"
          ? favorites.includes(id)
          : categories[id] === filter)) &&
      catalog[id].title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const start = useRef<{ x: number; y: number } | null>(null);
  const filters = [
    "All",
    "Favourites",
    "Board",
    "Sports",
    "Arcade",
    "Brain",
    "Social",
    "Together",
  ];
  const showFeatured = filter === "All" && !query;
  function choose(id: string) {
    if (localStorage.mute !== "1") play();
    entry(id, "");
  }
  function card(id: string) {
    const g = catalog[id],
      fav = favorites.includes(id);
    return (
      <motion.div
        key={id}
        className={css.tile}
        whileTap={{ scale: 0.985 }}
        whileHover={{ y: -4 }}
      >
        <button
          className={"card " + id}
          data-id={id}
          style={{ "--accent": g.color } as CSSProperties}
          onClick={() => choose(id)}
        >
          <div className="art">
            <i />
            <img
              loading={featured.includes(id) ? "eager" : "lazy"}
              src={cover(id)}
              alt=""
            />
          </div>
          <div className="info">
            <div>
              <h2>{g.title}</h2>
              <div className="meta">
                <span>{icons("people")}2 players</span>
                <span>
                  {icons("clock")}
                  {g.time}
                </span>
              </div>
            </div>
            <span className="arrow">{icons("arrow")}</span>
          </div>
        </button>
        <button
          className={css.star}
          aria-pressed={fav}
          aria-label={"Favourite " + g.title}
          onClick={() => {
            const next = fav
              ? favorites.filter((x) => x !== id)
              : [...favorites, id];
            setFavorites(next);
            localStorage.duoFavorites = JSON.stringify(next);
          }}
        >
          {fav ? "★" : "☆"}
        </button>
      </motion.div>
    );
  }
  return (
    <main
      className="home"
      onTouchStart={(e) => {
        const t = e.touches[0];
        start.current = (e.target as Element).closest("input,." + css.filters)
          ? null
          : { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const t = e.changedTouches[0],
          a = start.current;
        if (
          !a ||
          Math.abs(t.clientY - a.y) > 45 ||
          Math.abs(t.clientX - a.x) < 90
        )
          return;
        setFilter(
          filters[
            Math.min(
              filters.length - 1,
              Math.max(0, filters.indexOf(filter) + (a.x > t.clientX ? 1 : -1)),
            )
          ],
        );
      }}
    >
      <div className="intro">
        <div>
          <h1>Pick a game</h1>
          <p>{Object.keys(catalog).length} games. Just the two of you.</p>
        </div>
        <div className="actions">
          <button id="random" onClick={() => choose(randomGame())}>
            {icons("random")}Surprise me
          </button>
          <button className="join" onClick={() => entry(undefined, "")}>
            {icons("join")}Join with code
          </button>
        </div>
      </div>
      <PairedRooms />
      {saved
        .slice(0, history ? saved.length : 1)
        .map(({ code, game, names }, i) => (
          <div key={code} className="resume">
            <a href={"/#" + code}>
              <img src={cover(game)} alt="" />
              <div>
                <strong>Resume · {catalog[game].title}</strong>
                <small>
                  {names} · {code}
                </small>
              </div>
              {icons("arrow")}
            </a>
            {i === 0 && saved.length > 1 && (
              <button id="rooms" onClick={() => setHistory(!history)}>
                {history ? "Hide" : "My rooms"}
              </button>
            )}
          </div>
        ))}
      {showFeatured && (
        <div className="cards featured">{featured.map(card)}</div>
      )}
      <div className={css.tools}>
        <h2>{showFeatured ? "More games" : ids.length + " games"}</h2>
        <input
          type="search"
          aria-label="Find a game"
          placeholder="Find a game"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className={css.filters}>
        {filters.map((f) => (
          <button
            key={f}
            aria-pressed={f === filter}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="cards gallery">
        {ids.filter((id) => !showFeatured || !featured.includes(id)).map(card)}
      </div>
      {!ids.length && (
        <p>
          {filter === "Favourites"
            ? "Tap ☆ to save a game here."
            : "No games match your search."}
        </p>
      )}
    </main>
  );
}
