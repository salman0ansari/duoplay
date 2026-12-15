import { useSession, show } from "../../stores/session";
export function Settings() {
  const r = useSession((s) => s.room);
  return (
    <>
      <h2>Settings</h2>
      {r && (
        <>
          <button onClick={() => show("switch")}>Switch games</button>
          <button onClick={() => show("stats")}>Head to head</button>
        </>
      )}
    </>
  );
}
