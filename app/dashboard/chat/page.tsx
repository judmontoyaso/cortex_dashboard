"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  HiOutlineChatAlt2,
  HiOutlineRefresh,
  HiOutlineSearch,
} from "react-icons/hi";
import { RiRobot2Line } from "react-icons/ri";

interface Message {
  role: string;
  content: string;
  room_id?: string;
  timestamp?: string;
}

interface RoomInfo {
  id: string;
  label: string;
}

const KNOWN_ROOMS: RoomInfo[] = [
  { id: "!DdasevfyRjYNoNhmbY:matrix.juanmontoya.me", label: "Main Chat" },
];

function formatTime(ts?: string): string {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleString("es-CO", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ChatPage() {
  const [rooms, setRooms] = useState<RoomInfo[]>(KNOWN_ROOMS);
  const [selectedRoom, setSelectedRoom] = useState<string>(KNOWN_ROOMS[0]?.id || "");
  const [customRoom, setCustomRoom] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchMessages = useCallback(async (roomId: string) => {
    if (!roomId) return;
    setLoading(true);
    setError(null);
    setMessages([]);
    try {
      const encoded = encodeURIComponent(roomId);
      const res = await fetch(`/api/jada/messages/${encoded}`);
      if (!res.ok) {
        const body = await res.text();
        throw new Error(body || `Error ${res.status}`);
      }
      const data = await res.json();
      const arr = Array.isArray(data) ? data : data.value || data.data || [];
      setMessages(arr);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo cargar los mensajes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedRoom) fetchMessages(selectedRoom);
  }, [selectedRoom, fetchMessages]);

  useEffect(() => {
    if (!loading) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const addCustomRoom = () => {
    const id = customRoom.trim();
    if (!id) return;
    if (!rooms.find((r) => r.id === id)) {
      setRooms((prev) => [...prev, { id, label: id.split(":")[0].replace("!", "") }]);
    }
    setSelectedRoom(id);
    setCustomRoom("");
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      {/* Room selector bar */}
      <div className="flex items-center gap-3 px-1 pb-4 flex-wrap">
        <div className="flex items-center gap-1.5">
          <HiOutlineChatAlt2 className="w-4 h-4 text-gray-400" />
          <span className="text-xs text-gray-400 font-medium">Sala:</span>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {rooms.map((room) => (
            <button
              key={room.id}
              onClick={() => setSelectedRoom(room.id)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                selectedRoom === room.id
                  ? "bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200"
                  : "text-gray-500 hover:text-gray-800 hover:bg-gray-100"
              }`}
            >
              {room.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 ml-auto">
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-md px-2 py-1">
            <HiOutlineSearch className="w-3 h-3 text-gray-400" />
            <input
              value={customRoom}
              onChange={(e) => setCustomRoom(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCustomRoom()}
              placeholder="Room ID (ej: !abc:matrix...)"
              className="bg-transparent text-xs text-slate-700 placeholder:text-gray-300 focus:outline-none w-52"
            />
          </div>
          <button
            onClick={addCustomRoom}
            className="px-2 py-1 text-xs text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
          >
            Ir
          </button>
          <button
            onClick={() => fetchMessages(selectedRoom)}
            disabled={loading}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded transition-colors"
          >
            <HiOutlineRefresh className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 bg-white border border-gray-200 rounded-md overflow-hidden flex flex-col">
        <div className="px-5 py-2.5 border-b border-gray-100 flex items-center gap-2">
          <RiRobot2Line className="w-4 h-4 text-indigo-500" />
          <h3 className="text-sm font-semibold text-slate-800">
            Historial de conversación
          </h3>
          <span className="text-[11px] text-gray-400 ml-1">
            {messages.length > 0 ? `${messages.length} mensajes` : ""}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-gray-300 animate-pulse text-sm">Cargando mensajes...</div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <p className="text-red-400 text-sm">{error}</p>
                <p className="text-gray-300 text-xs mt-1">El endpoint puede no estar disponible</p>
                <button
                  onClick={() => fetchMessages(selectedRoom)}
                  className="mt-3 px-3 py-1 text-xs text-indigo-600 bg-indigo-50 rounded hover:bg-indigo-100 transition-colors"
                >
                  Reintentar
                </button>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <HiOutlineChatAlt2 className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">Sin mensajes en esta sala</p>
              </div>
            </div>
          ) : (
            <AnimatePresence>
              {messages.map((msg, i) => {
                const isAssistant = msg.role === "assistant";
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.01, 0.5) }}
                    className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}
                  >
                    <div className={`max-w-[75%] flex gap-2 ${isAssistant ? "" : "flex-row-reverse"}`}>
                      {/* Avatar */}
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold mt-0.5 ${
                          isAssistant
                            ? "bg-indigo-100 text-indigo-600"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {isAssistant ? <RiRobot2Line className="w-3.5 h-3.5" /> : "J"}
                      </div>

                      {/* Bubble */}
                      <div>
                        <div
                          className={`px-3 py-2 rounded-md text-[13px] leading-relaxed ${
                            isAssistant
                              ? "bg-indigo-50 text-slate-700 border border-indigo-100"
                              : "bg-gray-50 text-slate-700 border border-gray-200"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                        </div>
                        {msg.timestamp && (
                          <p className={`text-[10px] text-gray-300 mt-0.5 ${isAssistant ? "" : "text-right"}`}>
                            {formatTime(msg.timestamp)}
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
}
