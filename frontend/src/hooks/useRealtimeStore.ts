import { useState, useEffect, useCallback, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { api, type Note } from "../api";

export const useRealtimeStore = () => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [transport, setTransport] = useState<"ws" | "sse" | "connecting">(
    "connecting",
  );
  
  const lastVersionRef = useRef<number>(
    parseInt(localStorage.getItem("lastSeenVersion") || "0"),
  );

  
  const mergeNotes = useCallback((incoming: Note | Note[]) => {
    const items = Array.isArray(incoming) ? incoming : [incoming];

    setNotes((prev) => {
      
      const map = new Map(prev.map((n) => [n.version, n]));
      items.forEach((n) => map.set(n.version, n));

      const sorted = Array.from(map.values()).sort(
        (a, b) => b.version - a.version,
      );

      if (sorted.length > 0) {
        const maxV = Math.max(...sorted.map((n) => n.version));
        if (maxV > lastVersionRef.current) {
          lastVersionRef.current = maxV;
          localStorage.setItem("lastSeenVersion", maxV.toString());
        }
      }
      return sorted;
    });
  }, []);

  
  const catchUp = useCallback(async () => {
    try {
      const data = await api.fetchNotes(lastVersionRef.current);
      if (data.length > 0) mergeNotes(data);
    } catch (e) {
      console.error("Catch-up failed:", e);
    }
  }, [mergeNotes]);

  useEffect(() => {
    let socket: Socket | null = null;
    let sse: EventSource | null = null;
    let wsTimeout: number;

    const setupWS = () => {
      setTransport("connecting");

      socket = io({
        path: "/api/ws",
        transports: ["websocket"],
        reconnection: false,
        timeout: 5000,
      });

      wsTimeout = window.setTimeout(() => {
        if (socket && !socket.connected) {
          console.warn("WS Timeout - Falling back to SSE");
          cleanupAndFallback();
        }
      }, 5100);

      socket.on("connect", () => {
        clearTimeout(wsTimeout);
        console.log("Connected via WS");
        setTransport("ws");
        catchUp();
      });

      socket.on("note_created", (note: Note) => mergeNotes(note));

      socket.on("connect_error", (err) => {
        console.error("WS Connect Error:", err.message);
        cleanupAndFallback();
      });
    };

    const cleanupAndFallback = () => {
      clearTimeout(wsTimeout);
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
        socket = null;
      }
      if (!sse) setupSSE(); // Start SSE if not already running
    };

    const setupSSE = () => {
      if (transport === "sse") return;

      console.log("Initializing SSE Fallback...");
      setTransport("sse");
      catchUp();

      sse = new EventSource("/api/stream");

      sse.onmessage = (e) => {
        const note = JSON.parse(e.data);
        if (note.id) mergeNotes(note);
      };

      sse.onerror = () => {
        console.error("SSE Error - Browser will retry automatically");
      };
    };

    setupWS();

    return () => {
      clearTimeout(wsTimeout);
      socket?.disconnect();
      sse?.close();
    };
  }, [catchUp, mergeNotes]);

  const addNote = async (text: string) => {
    const ikey = crypto.randomUUID();
    return await api.createNote(text, ikey);
  };

  return { notes, transport, addNote };
};
