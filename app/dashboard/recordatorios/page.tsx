"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  HiOutlineBell,
  HiOutlineCheck,
  HiOutlineClock,
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineX,
  HiOutlineRefresh,
} from "react-icons/hi";

interface Reminder {
  _id: string;
  message: string;
  room_id: string;
  user_id: string;
  delay_seconds: number;
  fire_at: string;
  created_at: string;
  done: boolean;
}

type FilterStatus = "all" | "pending" | "done";

function formatDate(ts: string): string {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleString("es-CO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return ts;
  }
}

function isFuture(ts: string): boolean {
  try { return new Date(ts).getTime() > Date.now(); } catch { return false; }
}

export default function RecordatoriosPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [showForm, setShowForm] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [newDate, setNewDate] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchReminders = useCallback(async () => {
    setLoading(true);
    try {
      const q = filter === "all" ? "" : `?status=${filter}`;
      const res = await fetch(`/api/reminders${q}`);
      if (res.ok) setReminders(await res.json());
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [filter]);

  useEffect(() => { fetchReminders(); }, [fetchReminders]);

  const toggleDone = async (r: Reminder) => {
    try {
      const res = await fetch(`/api/reminders?id=${r._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: !r.done }),
      });
      if (res.ok) {
        const updated: Reminder = await res.json();
        setReminders((prev) => prev.map((x) => x._id === updated._id ? updated : x));
      }
    } catch { /* ignore */ }
  };

  const deleteReminder = async (id: string) => {
    try {
      await fetch(`/api/reminders?id=${id}`, { method: "DELETE" });
      setReminders((prev) => prev.filter((x) => x._id !== id));
    } catch { /* ignore */ }
  };

  const createReminder = async () => {
    if (!newMessage.trim()) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = { message: newMessage.trim() };
      if (newDate) body.fire_at = new Date(newDate).toISOString();
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const created: Reminder = await res.json();
        setReminders((prev) => [created, ...prev]);
        setNewMessage("");
        setNewDate("");
        setShowForm(false);
      }
    } catch { /* ignore */ }
    finally { setSaving(false); }
  };

  const pending = reminders.filter((r) => !r.done);
  const done = reminders.filter((r) => r.done);

  const TABS: { key: FilterStatus; label: string; count: number }[] = [
    { key: "all", label: "Todos", count: reminders.length },
    { key: "pending", label: "Pendientes", count: pending.length },
    { key: "done", label: "Completados", count: done.length },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Recordatorios</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Recordatorios de Jada · MongoDB — {reminders.length} total
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchReminders}
            className="p-1.5 rounded-md border border-gray-200 text-gray-400 hover:text-slate-600 hover:bg-gray-50 transition-colors"
          >
            <HiOutlineRefresh className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-500 text-white text-sm font-medium rounded-md hover:bg-orange-600 transition-colors"
          >
            {showForm ? <HiOutlineX className="w-4 h-4" /> : <HiOutlinePlus className="w-4 h-4" />}
            {showForm ? "Cancelar" : "Nuevo"}
          </button>
        </div>
      </div>

      {/* New reminder form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white border border-gray-200 rounded-md p-4 space-y-3">
              <input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Mensaje del recordatorio..."
                className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-orange-300"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && createReminder()}
              />
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <HiOutlineClock className="w-4 h-4 text-gray-400" />
                  <input
                    type="datetime-local"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:border-orange-300"
                  />
                </div>
                <button
                  onClick={createReminder}
                  disabled={saving || !newMessage.trim()}
                  className="px-4 py-1.5 bg-orange-500 text-white text-sm font-medium rounded-md hover:bg-orange-600 transition-colors disabled:opacity-50"
                >
                  {saving ? "Guardando..." : "Crear"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter tabs */}
      <div className="flex items-center gap-1">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              filter === tab.key
                ? "bg-orange-500 text-white"
                : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            {tab.label}
            <span className={`ml-1.5 text-xs ${filter === tab.key ? "text-orange-200" : "text-gray-400"}`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Reminders list */}
      {loading ? (
        <div className="py-16 text-center text-gray-300 animate-pulse text-sm">Cargando recordatorios...</div>
      ) : reminders.length === 0 ? (
        <div className="py-16 text-center">
          <HiOutlineBell className="w-10 h-10 text-gray-200 mx-auto mb-2" />
          <p className="text-gray-400 text-sm">No hay recordatorios</p>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {reminders.map((r) => {
              const upcoming = !r.done && isFuture(r.fire_at);
              const overdue = !r.done && !isFuture(r.fire_at);
              return (
                <motion.div
                  key={r._id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className={`group flex items-start gap-3 bg-white border rounded-md px-4 py-3 transition-colors ${
                    r.done
                      ? "border-gray-100 opacity-60"
                      : overdue
                        ? "border-red-200 bg-red-50/30"
                        : upcoming
                          ? "border-amber-200 bg-amber-50/20"
                          : "border-gray-200"
                  }`}
                >
                  {/* Toggle done */}
                  <button
                    onClick={() => toggleDone(r)}
                    className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      r.done
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "border-gray-300 hover:border-orange-400"
                    }`}
                  >
                    {r.done && <HiOutlineCheck className="w-3 h-3" />}
                  </button>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${r.done ? "line-through text-gray-400" : "text-slate-700"}`}>
                      {r.message}
                    </p>
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="flex items-center gap-1 text-[11px] text-gray-400">
                        <HiOutlineClock className="w-3 h-3" />
                        {formatDate(r.fire_at)}
                      </span>
                      {r.room_id && (
                        <span className="text-[10px] text-gray-300 font-mono truncate max-w-[180px]">
                          {r.room_id.split(":")[0].replace("!", "")}
                        </span>
                      )}
                      {overdue && (
                        <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-[10px] font-medium rounded">
                          Vencido
                        </span>
                      )}
                      {upcoming && (
                        <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-medium rounded">
                          Próximo
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Delete */}
                  <button
                    onClick={() => deleteReminder(r._id)}
                    className="p-1 rounded text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
