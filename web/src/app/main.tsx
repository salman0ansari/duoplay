import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useLayoutEffect, useRef } from "react";
import * as sessionApi from "../services/session";
import { renderLudo } from "../games/ludo/adapter";
import { initialize } from "../services/session";
import { useSession } from "../stores/session";
import Lobby from "../features/lobby/Lobby";
import Room from "../features/room/Room";

import "./games.css";

function LudoRoom() {
  const ref = useRef<HTMLElement>(null);
  const session = useSession();
  useLayoutEffect(() => {
    renderLudo(
      ref.current,
      session.room,
      session.prev,
      session.changed,
      sessionApi,
    );
  }, [session]);
  return <main ref={ref} />;
}
function App() {
  const { room, connecting } = useSession();
  if (connecting)
    return (
      <main>
        Connecting… <a href="/">Cancel</a>
      </main>
    );
  if (!room) return <Lobby />;
  return room.Game !== "ludo" ? (
    <Room key={room.Code + room.Round} r={room} />
  ) : (
    <LudoRoom />
  );
}
initialize();
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Routes>
      <Route path="*" element={<App />} />
    </Routes>
  </BrowserRouter>,
);
