import { toast } from "../stores/session";
import { send } from "./session";
type Prompt = Event & { prompt: () => Promise<void> };
let install: Prompt | undefined;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  install = event as Prompt;
});
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() => toast("Offline mode unavailable"));
export async function addToHome() {
  if (install) {
    await install.prompt();
    install = undefined;
  } else toast("Open your browser menu or Share, then Add to Home Screen");
}
export async function push(enable: boolean) {
  try {
    if (!("PushManager" in window) || !navigator.serviceWorker) throw Error();
    if (enable && (await Notification.requestPermission()) !== "granted")
      throw Error();
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) throw Error();
    const sub = await reg.pushManager.getSubscription();
    if (!enable) {
      await sub?.unsubscribe();
      return send("subscribe");
    }
    const key = await (await fetch("/push-key")).text();
    if (!key) throw Error();
    const current =
      sub ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      }));
    return send("subscribe", 0, JSON.stringify(current));
  } catch {
    toast("Push unavailable. Check installation and notification permissions.");
    return false;
  }
}
