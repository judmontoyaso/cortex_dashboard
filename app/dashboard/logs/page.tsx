"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "motion/react";
import { HiOutlineRefresh } from "react-icons/hi";

function logClass(line: string) {
  if (line.includes("[ERROR]") || line.includes("ERROR")) return "log-line error";
  if (line.includes("[WARNING]") || line.includes("WARNING")) return "log-line warn";
  return "log-line info";
}

export default function LogsPage() {
  const [lines, setLines] = useState<string[]>([]);
  const [count, setCount] = useState(100);
  const [autoScroll, setAutoScroll] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchLogs = useCallback(async () => {
    try {
      const res = await fetch(`/api/jada/logs?lines=${count}`);
      if (!res.ok) { setError("API respondió con " + res.status); setLoading(false); return; }
      const data = await res.json();
      if (data.error) { setError(data.error); setLines([]); }
      else { setLines(data.lines || []); setError(null); }
    } catch { setError("No se pudo conectar"); }
    finally { setLoading(false); }
  }, [count]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);
  useEffect(() => { if (!autoScroll) return; const t = setInterval(fetchLogs, 4000); return () => clearInterval(t); }, [autoScroll, fetchLogs]);
  useEffect(() => { if (autoScroll) bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [lines, autoScroll]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3 h-full flex flex-col">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1" />
        <label className="flex items-center gap-2 text-xs text-gray-500 cursor-pointer select-none">
          <input type="checkbox" checked={autoScroll} onChange={(e) => setAutoScroll(e.target.checked)} className="accent-indigo-600 rounded-sm" />
          Auto-refresh
        </label>
        <select
          className="bg-white border border-gray-200 text-slate-700 text-xs rounded-md px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
          value={count} onChange={(e) => setCount(+e.target.value)}
        >
          {[50, 100, 200, 500].map((n) => <option key={n} value={n}>{n} líneas</option>)}
        </select>
        <button onClick={fetchLogs} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-md text-xs font-medium hover:bg-gray-50 transition-colors">
          <HiOutlineRefresh className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-amber-700 text-xs">
          {error} — El endpoint de logs puede no estar disponible en la API.
        </div>
      )}

      <div className="flex-1 bg-white border border-gray-200 rounded-md p-4 overflow-y-auto min-h-[500px] max-h-[calc(100vh-200px)]">
        {loading ? (
          <div className="text-gray-400 animate-pulse text-sm">Cargando logs...</div>
        ) : lines.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <p className="text-sm">Sin logs disponibles</p>
            <p className="text-xs mt-1">Puede que el endpoint de logs no esté activo en el servidor.</p>
          </div>
        ) : (
          lines.map((l, i) => (
            <div key={i} className={logClass(l)}>
              <span className="ts">{l.substring(0, 23)}</span>{l.substring(23)}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </motion.div>
  );
}