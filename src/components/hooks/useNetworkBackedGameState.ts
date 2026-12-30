import { useEffect, useRef, useState } from "react";
import type { ClientMessage, GameAction, Snapshot } from "../../state/RoomMessages";
import { roomLanguage } from "../../state/Languages";
import { workerApiUrl } from "../../state/WorkerApi";

export function useNetworkBackedGameState(roomId: string, name: string, language: string) {
  const [connection, setConnection] = useState<{
    snapshot: Snapshot;
    dispatch: (action: GameAction) => void;
  }>();
  const [status, setStatus] = useState("Connecting to room…");
  const initialLanguage = useRef(roomLanguage(language));

  useEffect(() => {
    const endpoint = new URL(workerApiUrl(`/api/rooms/${roomId}`));
    endpoint.protocol = endpoint.protocol === "https:" ? "wss:" : "ws:";
    const key = `longerwave.session.${roomId}`;
    const token = localStorage.getItem(key) || crypto.randomUUID();
    localStorage.setItem(key, token);
    let socket: WebSocket | undefined;
    let timer: number;
    let retries = 0;
    let disposed = false;

    function connect() {
      const ws = new WebSocket(endpoint);
      socket = ws;
      const write = (message: ClientMessage) => {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
      };
      ws.onopen = () => {
        write({ type: "join", token, name, language: initialLanguage.current });
      };
      ws.onmessage = (event) => {
        if (disposed) return;
        const update: Snapshot = JSON.parse(event.data);
        retries = 0;
        // Bind each action to the phase the player actually saw.
        setConnection({
          snapshot: update,
          dispatch: (action) => write({ type: "play", step: update.step, action }),
        });
      };
      ws.onclose = (event) => {
        if (disposed) return;
        setConnection(undefined);
        if (event.code >= 4000) {
          setStatus(event.reason || "Unable to join room.");
          return;
        }
        setStatus("Connection lost. Reconnecting…");
        const delay = Math.min(15000, 500 * 2 ** retries++);
        timer = window.setTimeout(connect, delay + Math.random() * 500);
      };
    }

    timer = window.setTimeout(connect, 0);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      socket?.close();
    };
  }, [roomId, name]);

  return { connection, status };
}
