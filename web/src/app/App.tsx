import { useExperience } from "../hooks/useExperience";
import { Celebration } from "../components/ui/Celebration";
import { together } from "../games/library";
import { useSession } from "../stores/session";
import { useSettled } from "../games/ludo/Controls";
import { Header } from "../components/layout/Header";
import { Sheets } from "../features/room/Sheets";
import Lobby from "../features/lobby/Lobby";
import Room from "../features/room/Room";
import { Skeleton } from "../components/ui/Skeleton";
export default function App() {
  const { room: latest, connecting, notice } = useSession(),
    { room, busy } = useSettled(latest);
  useExperience(room?.Game);
  return (
    <>
      <Header />
      {connecting ? (
        <main>
          Connecting… <a href="/">Cancel</a>
          <Skeleton />
        </main>
      ) : room ? (
        <Room key={room.Code + room.Round} r={room} busy={busy} />
      ) : (
        <Lobby />
      )}
      {room &&
        room.Winner >= 0 &&
        (room.Winner === room.You || together.includes(room.Game)) && (
          <Celebration key={room.Round} />
        )}
      <Sheets />
      <div id="toast" role="status">
        {notice}
      </div>
    </>
  );
}
