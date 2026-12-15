import { useSession } from "../stores/session";
import { Header } from "../components/layout/Header";
import { Sheets } from "../features/room/Sheets";
import Lobby from "../features/lobby/Lobby";
import Room from "../features/room/Room";
import { Skeleton } from "../components/ui/Skeleton";
export default function App() {
  const { room, connecting, notice } = useSession();
  return (
    <>
      <Header />
      {connecting ? (
        <main>
          Connecting… <a href="/">Cancel</a>
          <Skeleton />
        </main>
      ) : room ? (
        <Room key={room.Code + room.Round} r={room} />
      ) : (
        <Lobby />
      )}
      <Sheets />
      <div id="toast" role="status">
        {notice}
      </div>
    </>
  );
}
