import { useEffect, useRef, useState } from "react";
import type { Props } from "../types";

export default function Charades({ r, active, mine, send }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [enabled, enable] = useState(false),
    [error, report] = useState("");
  const [relay, setRelay] = useState(false);
  const preview = useRef<HTMLImageElement>(null);
  const live = active && !r.Reveal;
  useEffect(() => {
    if (!live || !enabled) return;
    let closed = false,
      stream: MediaStream | undefined,
      peer: RTCPeerConnection | undefined;
    const el = video.current!;
    const signal = (data: unknown) => send("signal", 0, JSON.stringify(data));
    let watchingUntil = 0;
    const buffer = document.createElement("canvas");
    buffer.width = 200;
    buffer.height = 150;
    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
      peer?.close();
      el.srcObject = null;
    }
    function fail() {
      if (closed) return;
      stop();
      report("Camera link unavailable. Retry or act in person.");
      enable(false);
    }
    function create() {
      peer?.close();
      const pc = (peer = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      }));
      pc.ontrack = (e) => {
        el.srcObject = e.streams[0];
      };
      pc.onicecandidate = (e) => {
        if (e.candidate) signal({ ice: e.candidate });
      };
      pc.onconnectionstatechange = () => {
        if (pc === peer && pc.connectionState === "failed") fail();
      };
      return pc;
    }
    let busy = false;
    const receive = async (e: Event) => {
      try {
        const msg = JSON.parse((e as CustomEvent).detail);
        if (msg.stop) {
          peer?.close();
          peer = undefined;
          if (!mine) el.srcObject = null;
          return;
        }
        if (relay) {
          if (msg.watchRelay && mine) watchingUntil = Date.now() + 3500;
          if (
            !mine &&
            preview.current &&
            typeof msg.jpeg === "string" &&
            msg.jpeg.startsWith("data:image/jpeg;base64,")
          )
            preview.current.src = msg.jpeg;
          return;
        }
        if (
          msg.watch &&
          mine &&
          stream &&
          !busy &&
          (!peer || peer.connectionState === "failed")
        ) {
          busy = true;
          const pc = create();
          for (const track of stream.getTracks()) pc.addTrack(track, stream);
          await pc.setLocalDescription(await pc.createOffer());
          if (!closed) signal({ offer: pc.localDescription });
          busy = false;
        } else if (msg.offer && !mine) {
          const pc = create();
          await pc.setRemoteDescription(msg.offer);
          await pc.setLocalDescription(await pc.createAnswer());
          if (!closed) signal({ answer: pc.localDescription });
        } else if (msg.answer && mine)
          await peer?.setRemoteDescription(msg.answer);
        else if (msg.ice) await peer?.addIceCandidate(msg.ice);
      } catch {
        fail();
      }
    };
    window.addEventListener("duo-signal", receive);
    const watch = () => signal(relay ? { watchRelay: true } : { watch: true });
    const retry = setInterval(() => {
      if (!mine && !peer) watch();
    }, 1200);
    const frame = setInterval(() => {
      if (
        !relay ||
        !mine ||
        !stream ||
        !el.videoWidth ||
        Date.now() > watchingUntil ||
        document.hidden
      )
        return;
      buffer.getContext("2d")?.drawImage(el, 0, 0, 200, 150);
      const jpeg = buffer.toDataURL("image/jpeg", 0.42);
      if (jpeg.length < 11800) signal({ jpeg });
    }, 200);
    const timeout = setTimeout(() => {
      if (!relay && peer && peer.connectionState !== "connected") fail();
    }, 15000);
    if (mine) {
      if (!navigator.mediaDevices) fail();
      else
        navigator.mediaDevices
          .getUserMedia({ video: true, audio: false })
          .then((s) => {
            stream = s;
            if (closed) stop();
            else el.srcObject = s;
          })
          .catch(fail);
    } else watch();
    return () => {
      closed = true;
      clearTimeout(timeout);
      clearInterval(frame);
      clearInterval(retry);
      window.removeEventListener("duo-signal", receive);
      stop();
    };
  }, [live, enabled, mine, send, relay]);
  useEffect(() => {
    if (!live) enable(false);
  }, [live]);
  return (
    <>
      <strong>
        {r.Reveal ? r.Word : mine ? "Act · " + r.Word : "Guess the film"} ·{" "}
        {r.Step + 1}/6
      </strong>
      {live && (
        <>
          <video
            autoPlay
            muted
            playsInline
            ref={video}
            hidden={!enabled || (relay && !mine)}
          />
          {enabled && relay && !mine && (
            <img
              className="relay"
              ref={preview}
              alt="Waiting for your partner to enable relay"
            />
          )}
          {!enabled && (
            <button onClick={() => setRelay(!relay)}>
              {relay ? "Mode · server relay" : "Mode · direct video"} ⇄
            </button>
          )}
          <button
            onClick={() => {
              report("");
              if (enabled) send("signal", 0, '{"stop":true}');
              enable(!enabled);
            }}
          >
            {enabled
              ? "Disconnect video"
              : mine
                ? "Share camera · video only"
                : "Watch partner"}
          </button>
          <small>
            {error ||
              r.LastGuess ||
              (relay
                ? "Both choose relay · frames pass through the server without saving."
                : "Direct video · if unavailable both choose relay.")}
          </small>
          {!mine && (
            <form
              className="bar"
              onSubmit={(e) => {
                e.preventDefault();
                send(
                  "mime",
                  0,
                  String(new FormData(e.currentTarget).get("title")),
                );
                e.currentTarget.reset();
              }}
            >
              <input
                required
                aria-label="Film"
                name="title"
                placeholder="Film title"
                maxLength={50}
              />
              <button>Guess</button>
            </form>
          )}
          <button onClick={() => send("skip")}>Skip</button>
        </>
      )}
      {active && r.Reveal && (
        <button onClick={() => send("next")}>Switch roles</button>
      )}
    </>
  );
}
