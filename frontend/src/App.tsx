import React, { useState } from "react";
import { useRealtimeStore } from "./hooks/useRealtimeStore";

export default function App() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const { notes, transport, addNote } = useRealtimeStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || loading) return;

    setLoading(true);
    try {
      await addNote(text);
      setText("");
    } catch (err: unknown) {
      if (err instanceof Error) {
        alert(err.message);
      } else {
        alert("An unknown error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900 font-sans antialiased selection:bg-blue-100">
      <div className="max-w-xl mx-auto px-6 py-16">
        <header className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-3xl font-bold">Notes</h1>
            <p className="text-slate-500 text-sm mt-1">
              Real-time collaborative notes
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-white border border-slate-200 rounded-full shadow-sm">
            <div
              className={`w-2 h-2 rounded-full ${transport === "ws" ? "bg-green-500" : "bg-amber-500 animate-pulse"}`}
            />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {transport}
            </span>
          </div>
        </header>

        <form onSubmit={handleSubmit} className="relative mb-12 group">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a note and press enter..."
            className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 shadow-sleek outline-none focus:border-blue-500 transition-all placeholder:text-slate-300"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !text.trim()}
            className="absolute right-3 top-1/2 -translate-y-1/2 bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-800 disabled:bg-slate-200 transition-colors"
          >
            {loading ? "..." : "Post"}
          </button>
        </form>

        <div className="space-y-4">
          {notes.length === 0 && !loading && (
            <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-3xl">
              <p className="text-slate-400 text-sm">No notes yet.</p>
            </div>
          )}

          {notes.map((note) => (
            <div
              key={note.version}
              className="bg-white border border-slate-100 p-6 rounded-2xl shadow-subtle animate-note-entry"
            >
              <p className="text-slate-700 leading-relaxed">{note.text}</p>
              <div className="mt-4 flex justify-between items-center border-t border-slate-50 pt-4">
                <span className="text-[10px] font-mono text-slate-300 bg-slate-50 px-2 py-0.5 rounded">
                  REV_{note.version.toString().padStart(3, "0")}
                </span>
                <span className="text-[10px] text-slate-400">
                  {new Date(note.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// import React, { useEffect, useState, useRef } from 'react';
// import { io, Socket } from 'socket.io-client';

// interface Note {
//   id: string;
//   text: string;
//   version: number;
// }

// export default function App() {
//   const [notes, setNotes] = useState<Note[]>([]);
//   const [text, setText] = useState("");
//   const lastVersion = useRef(Number(localStorage.getItem('lastVersion') || 0));

//   const addUniqueNotes = (newNotes: unknown[]) => {
//     setNotes(prev => {
//       const combined = [...prev, ...(newNotes as Note[])];
//       const unique = Array.from(new Map(combined.map(n => [n.id, n])).values());
//       const sorted = unique.sort((a, b) => a.version - b.version);
//       if (sorted.length > 0) {
//         lastVersion.current = sorted[sorted.length - 1].version;
//         localStorage.setItem('lastVersion', String(lastVersion.current));
//       }
//       return sorted;
//     });
//   };

//   const catchUp = async () => {
//     const res = await fetch(`/api/notes?since_version=${lastVersion.current}`);
//     if (res.ok) addUniqueNotes(await res.json());
//   };

//   useEffect(() => {
//     catchUp();
//     const socket: Socket | null = io({ path: '/api/ws', transports: ['websocket'] });
//     let sse: EventSource | null = null;

//     socket.on('connect', () => console.log("WS Connected"));
//     socket.on('new_note', (note) => addUniqueNotes([note]));
    
//     socket.on('connect_error', () => {
//       console.warn("WS Failed, falling back to SSE");
//       socket?.close();
//       if (!sse) {
//         sse = new EventSource('/api/stream');
//         sse.onmessage = (e) => addUniqueNotes([JSON.parse(e.data)]);
//       }
//     });

//     return () => { socket?.close(); sse?.close(); };
//   }, []);

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     const ikey = crypto.randomUUID();
//     await fetch('/api/notes', {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json', 'Idempotency-Key': ikey },
//       body: JSON.stringify({ text })
//     });
//     setText("");
//   };

//   return (
//     <div className="p-10 max-w-lg mx-auto">
//       <h1 className="text-2xl font-bold mb-4">Real-Time Notes</h1>
//       <form onSubmit={handleSubmit} className="flex gap-2 mb-6">
//         <input className="border p-2 flex-grow rounded" value={text} onChange={e=>setText(e.target.value)} />
//         <button className="bg-blue-600 text-white px-4 py-2 rounded">Send</button>
//       </form>
//       <div className="space-y-2">
//         {notes.map(n => (
//           <div key={n.id} className="p-3 bg-gray-50 border rounded flex justify-between">
//             <span>{n.text}</span>
//             <span className="text-xs text-gray-400">v{n.version}</span>
//           </div>
//         ))}
//       </div>
//     </div>
//   );
// }