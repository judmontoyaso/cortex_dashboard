"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import { HiOutlineLightningBolt } from "react-icons/hi";

interface ToolRank {
  tool_name: string;
  times_used: number;
}

export default function ToolsPage() {
  const [tools, setTools] = useState<ToolRank[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTools = useCallback(async () => {
    try {
      const res = await fetch("/api/jada/metrics/tools");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      const arr: ToolRank[] = Array.isArray(data) ? data : data.value || data.data || [];
      setTools(arr.sort((a, b) => b.times_used - a.times_used));
      setError(null);
    } catch {
      setError("No se pudo cargar el ranking de herramientas");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTools(); }, [fetchTools]);

  const maxUsed = Math.max(...tools.map((t) => t.times_used), 1);
  const totalUsed = tools.reduce((s, t) => s + t.times_used, 0);

  const COLORS = [
    "bg-indigo-500", "bg-emerald-500", "bg-amber-500", "bg-purple-500",
    "bg-blue-500", "bg-red-400", "bg-teal-500", "bg-pink-500",
    "bg-orange-500", "bg-cyan-500",
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-slate-800">Herramientas</h1>
        <p className="text-xs text-gray-400 mt-0.5">
          Top 20 tools más invocadas por el LLM · {totalUsed} usos totales
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-3 text-red-600 text-sm">{error}</div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-gray-200 rounded-md overflow-hidden"
      >
        <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2">
          <HiOutlineLightningBolt className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-semibold text-slate-800">Ranking de herramientas</h3>
        </div>

        <div className="p-5">
          {loading ? (
            <div className="py-12 text-center text-gray-300 animate-pulse text-sm">Cargando...</div>
          ) : tools.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">Sin datos de herramientas</div>
          ) : (
            <div className="space-y-3">
              {tools.map((tool, i) => {
                const pct = Math.max((tool.times_used / maxUsed) * 100, 3);
                const color = COLORS[i % COLORS.length];
                const pctOfTotal = totalUsed > 0 ? ((tool.times_used / totalUsed) * 100).toFixed(1) : "0";

                return (
                  <div key={tool.tool_name} className="flex items-center gap-3">
                    <span className="text-[11px] text-gray-400 w-5 text-right font-mono shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-sm text-slate-700 font-medium w-36 shrink-0 truncate">
                      {tool.tool_name}
                    </span>
                    <div className="flex-1 h-7 bg-gray-50 rounded overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, ease: "easeOut", delay: i * 0.03 }}
                        className={`h-full ${color} rounded flex items-center justify-end px-2`}
                      >
                        {pct > 20 && (
                          <span className="text-[10px] text-white font-medium">
                            {tool.times_used}
                          </span>
                        )}
                      </motion.div>
                    </div>
                    {pct <= 20 && (
                      <span className="text-[11px] text-gray-500 font-mono w-8 shrink-0">
                        {tool.times_used}
                      </span>
                    )}
                    <span className="text-[10px] text-gray-400 w-12 text-right shrink-0">
                      {pctOfTotal}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
