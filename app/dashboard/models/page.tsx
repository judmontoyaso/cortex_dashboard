"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import { HiOutlineChip, HiOutlineClock, HiOutlineLightningBolt } from "react-icons/hi";

interface ModelMetric {
  model_id: string;
  total_runs: number;
  avg_latency_s: number;
  avg_total_time_s: number;
}

function latencyBadge(s: number): { bg: string; text: string } {
  if (s > 5) return { bg: "bg-red-50 text-red-600", text: "Lento" };
  if (s > 2) return { bg: "bg-amber-50 text-amber-600", text: "Moderado" };
  return { bg: "bg-emerald-50 text-emerald-600", text: "Rápido" };
}

function shortModel(id: string): { provider: string; model: string } {
  const parts = id.split("/");
  if (parts.length >= 2) return { provider: parts[0], model: parts.slice(1).join("/") };
  return { provider: "", model: id };
}

export default function ModelsPage() {
  const [models, setModels] = useState<ModelMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"runs" | "latency" | "time">("runs");

  const fetchModels = useCallback(async () => {
    try {
      const res = await fetch("/api/jada/metrics/models");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      const arr: ModelMetric[] = Array.isArray(data) ? data : data.value || data.data || [];
      setModels(arr);
      setError(null);
    } catch {
      setError("No se pudo cargar las métricas de modelos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchModels(); }, [fetchModels]);

  const sorted = [...models].sort((a, b) => {
    if (sortBy === "runs") return b.total_runs - a.total_runs;
    if (sortBy === "latency") return a.avg_latency_s - b.avg_latency_s;
    return a.avg_total_time_s - b.avg_total_time_s;
  });

  const totalRuns = models.reduce((s, m) => s + m.total_runs, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Modelos LLM</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Rendimiento y velocidad por proveedor · {models.length} modelos · {totalRuns} ejecuciones
          </p>
        </div>
        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-md p-0.5">
          {([
            { key: "runs", label: "Más usado" },
            { key: "latency", label: "Más rápido" },
            { key: "time", label: "Menor tiempo" },
          ] as const).map((opt) => (
            <button
              key={opt.key}
              onClick={() => setSortBy(opt.key)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                sortBy === opt.key
                  ? "bg-indigo-50 text-indigo-600"
                  : "text-gray-400 hover:text-gray-600"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-3 text-red-600 text-sm">{error}</div>
      )}

      {/* Model cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-md p-5 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-2/3 mb-3" />
              <div className="h-3 bg-gray-50 rounded w-1/2 mb-4" />
              <div className="h-8 bg-gray-50 rounded" />
            </div>
          ))
        ) : sorted.length === 0 ? (
          <div className="col-span-full py-16 text-center text-gray-400 text-sm">Sin datos de modelos</div>
        ) : (
          sorted.map((model, i) => {
            const { provider, model: name } = shortModel(model.model_id);
            const badge = latencyBadge(model.avg_latency_s);
            const runsPct = totalRuns > 0 ? ((model.total_runs / totalRuns) * 100).toFixed(0) : "0";

            return (
              <motion.div
                key={model.model_id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white border border-gray-200 rounded-md p-4 hover:shadow-sm transition-shadow"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="min-w-0">
                    {provider && (
                      <p className="text-[10px] text-gray-400 uppercase tracking-wide font-medium">{provider}</p>
                    )}
                    <p className="text-sm font-semibold text-slate-800 truncate">{name}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium shrink-0 ${badge.bg}`}>
                    {badge.text}
                  </span>
                </div>

                {/* Stats grid */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <HiOutlineChip className="w-3 h-3 text-purple-400" />
                    </div>
                    <p className="text-lg font-bold text-slate-800">{model.total_runs}</p>
                    <p className="text-[10px] text-gray-400">ejecuciones</p>
                    <p className="text-[9px] text-gray-300">{runsPct}% del total</p>
                  </div>
                  <div className="text-center border-x border-gray-100">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <HiOutlineLightningBolt className="w-3 h-3 text-amber-400" />
                    </div>
                    <p className="text-lg font-bold text-slate-800">{model.avg_latency_s.toFixed(2)}<span className="text-xs font-normal text-gray-400">s</span></p>
                    <p className="text-[10px] text-gray-400">latencia</p>
                    <p className="text-[9px] text-gray-300">primer token</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <HiOutlineClock className="w-3 h-3 text-blue-400" />
                    </div>
                    <p className="text-lg font-bold text-slate-800">{model.avg_total_time_s.toFixed(2)}<span className="text-xs font-normal text-gray-400">s</span></p>
                    <p className="text-[10px] text-gray-400">total</p>
                    <p className="text-[9px] text-gray-300">por ejecución</p>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Comparison table */}
      {sorted.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white border border-gray-200 rounded-md overflow-hidden"
        >
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-slate-800">Comparativa detallada</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[11px] text-gray-400 border-b border-gray-100 uppercase">
                  <th className="text-left px-5 py-2.5 font-medium">#</th>
                  <th className="text-left px-5 py-2.5 font-medium">Modelo</th>
                  <th className="text-left px-5 py-2.5 font-medium">Ejecuciones</th>
                  <th className="text-left px-5 py-2.5 font-medium">Latencia prom.</th>
                  <th className="text-left px-5 py-2.5 font-medium">Tiempo total prom.</th>
                  <th className="text-left px-5 py-2.5 font-medium">Velocidad</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((model, i) => {
                  const badge = latencyBadge(model.avg_latency_s);
                  return (
                    <tr key={model.model_id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-2.5 text-gray-400 text-[12px]">{i + 1}</td>
                      <td className="px-5 py-2.5 font-medium text-slate-700 text-[13px]">{model.model_id}</td>
                      <td className="px-5 py-2.5 text-purple-600 font-mono text-[13px]">{model.total_runs.toLocaleString()}</td>
                      <td className="px-5 py-2.5 font-mono text-amber-600 text-[13px]">{model.avg_latency_s.toFixed(3)}s</td>
                      <td className="px-5 py-2.5 font-mono text-blue-600 text-[13px]">{model.avg_total_time_s.toFixed(3)}s</td>
                      <td className="px-5 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${badge.bg}`}>{badge.text}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  );
}
