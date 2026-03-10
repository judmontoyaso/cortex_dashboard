"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "motion/react";
import {
  HiOutlineLightningBolt,
  HiOutlineChip,
  HiOutlineClock,
  HiOutlineTrendingUp,
  HiOutlineFilter,
  HiOutlineX,
} from "react-icons/hi";
import StatsCard from "@/app/components/StatsCard";

interface DailyMetric {
  date: string;
  total_tokens: number;
  total_runs: number;
  avg_latency_s: number;
}

interface Run {
  session_id: string;
  model_id: string;
  total_tokens: number;
  latency_s: number;
  total_time_s: number;
  tools_used: string;
  created_at: string;
}

function formatTokens(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return String(n);
}

function formatDate(d: string): string {
  const date = new Date(d + "T00:00:00");
  return date.toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short" });
}

function estimateCost(tokens: number): string {
  const cost = (tokens / 1_000_000) * 3;
  if (cost < 0.01) return "<$0.01";
  return "$" + cost.toFixed(2);
}

function toDateKey(iso: string): string {
  return iso.slice(0, 10);
}

export default function UsagePage() {
  const [daily, setDaily] = useState<DailyMetric[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filterModel, setFilterModel] = useState("");
  const [filterTool, setFilterTool] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [dR, rR] = await Promise.allSettled([
        fetch("/api/jada/metrics/daily"),
        fetch("/api/jada/metrics/recent?limit=500"),
      ]);
      if (dR.status === "fulfilled" && dR.value.ok) {
        const data = await dR.value.json();
        const arr = Array.isArray(data) ? data : data.value || data.data || [];
        setDaily(arr.sort((a: DailyMetric, b: DailyMetric) => b.date.localeCompare(a.date)));
      }
      if (rR.status === "fulfilled" && rR.value.ok) {
        const data = await rR.value.json();
        const arr = Array.isArray(data) ? data : data.value || data.data || [];
        setRuns(arr);
      }
      setError(null);
    } catch {
      setError("No se pudo cargar las métricas");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Extract unique models and tools from runs
  const allModels = useMemo(() => [...new Set(runs.map((r) => r.model_id))].sort(), [runs]);
  const allTools = useMemo(() => {
    const s = new Set<string>();
    runs.forEach((r) => r.tools_used?.split(",").filter(Boolean).forEach((t) => s.add(t.trim())));
    return [...s].sort();
  }, [runs]);

  const hasFilters = dateFrom || dateTo || filterModel || filterTool;

  // Filter runs
  const filteredRuns = useMemo(() => {
    return runs.filter((r) => {
      const dateKey = toDateKey(r.created_at);
      if (dateFrom && dateKey < dateFrom) return false;
      if (dateTo && dateKey > dateTo) return false;
      if (filterModel && r.model_id !== filterModel) return false;
      if (filterTool) {
        const tools = r.tools_used?.split(",").map((t) => t.trim()) || [];
        if (!tools.includes(filterTool)) return false;
      }
      return true;
    });
  }, [runs, dateFrom, dateTo, filterModel, filterTool]);

  // Aggregate filtered runs into daily-like data
  const filteredDaily = useMemo((): DailyMetric[] => {
    if (!hasFilters) return daily;
    const map = new Map<string, { tokens: number; runs: number; latSum: number }>();
    filteredRuns.forEach((r) => {
      const dk = toDateKey(r.created_at);
      const prev = map.get(dk) || { tokens: 0, runs: 0, latSum: 0 };
      map.set(dk, { tokens: prev.tokens + r.total_tokens, runs: prev.runs + 1, latSum: prev.latSum + r.latency_s });
    });
    return [...map.entries()]
      .map(([date, v]) => ({ date, total_tokens: v.tokens, total_runs: v.runs, avg_latency_s: v.runs > 0 ? v.latSum / v.runs : 0 }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [hasFilters, daily, filteredRuns]);

  // Use filtered daily for everything below
  const displayDaily = filteredDaily;

  const totals = displayDaily.reduce(
    (acc, d) => ({ tokens: acc.tokens + d.total_tokens, runs: acc.runs + d.total_runs, days: acc.days + 1 }),
    { tokens: 0, runs: 0, days: 0 }
  );

  const avgLatency = displayDaily.length > 0
    ? displayDaily.reduce((s, d) => s + d.avg_latency_s, 0) / displayDaily.length
    : 0;

  const maxTokens = Math.max(...displayDaily.map((d) => d.total_tokens), 1);

  // Calendar heatmap (always uses unfiltered daily for the grid but highlights filtered)
  const today = new Date();
  const calendarWeeks = 20;
  const calendarStart = new Date(today);
  calendarStart.setDate(calendarStart.getDate() - calendarWeeks * 7 + 1);
  const dayMap = new Map(displayDaily.map((d) => [d.date, d]));
  const maxTokensCal = Math.max(...displayDaily.map((d) => d.total_tokens), 1);

  function heatColor(tokens: number): string {
    if (tokens === 0) return "bg-gray-100";
    const ratio = tokens / maxTokensCal;
    if (ratio > 0.75) return "bg-orange-500";
    if (ratio > 0.5) return "bg-orange-400";
    if (ratio > 0.25) return "bg-orange-300";
    return "bg-orange-200";
  }

  function buildCalendarGrid() {
    const weeks: { date: Date; key: string }[][] = [];
    const d = new Date(calendarStart);
    while (d.getDay() !== 1) d.setDate(d.getDate() - 1);
    while (d <= today || weeks.length < calendarWeeks) {
      const week: { date: Date; key: string }[] = [];
      for (let i = 0; i < 7; i++) {
        week.push({ date: new Date(d), key: d.toISOString().split("T")[0] });
        d.setDate(d.getDate() + 1);
      }
      weeks.push(week);
      if (weeks.length >= calendarWeeks) break;
    }
    return weeks;
  }
  const weeks = buildCalendarGrid();
  const dayLabels = ["L", "M", "X", "J", "V", "S", "D"];

  function clearFilters() {
    setDateFrom("");
    setDateTo("");
    setFilterModel("");
    setFilterTool("");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Uso diario</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Consumo de tokens, ejecuciones y latencia por día
            {hasFilters && <span className="text-orange-500 ml-1">(filtrado)</span>}
          </p>
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors border ${
            showFilters || hasFilters
              ? "bg-orange-50 text-orange-600 border-orange-200"
              : "bg-white text-gray-500 border-gray-200 hover:bg-gray-50"
          }`}
        >
          <HiOutlineFilter className="w-3.5 h-3.5" />
          Filtros
          {hasFilters && (
            <span className="w-4 h-4 rounded-full bg-orange-500 text-white text-[10px] flex items-center justify-center">
              {[dateFrom || dateTo, filterModel, filterTool].filter(Boolean).length}
            </span>
          )}
        </button>
      </div>

      {/* Filter bar */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-white border border-gray-200 rounded-md p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[12px] font-semibold text-slate-700">Filtrar resultados</h4>
            {hasFilters && (
              <button onClick={clearFilters} className="text-[11px] text-orange-500 hover:text-orange-600 flex items-center gap-1">
                <HiOutlineX className="w-3 h-3" />
                Limpiar filtros
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] text-gray-400 uppercase tracking-wide font-medium mb-1 block">Desde</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-gray-200 text-[12px] text-slate-700 focus:outline-none focus:border-orange-300 focus:ring-1 focus:ring-orange-200"
              />
            </div>
            <div>
              <label className="text-[10px] text-gray-400 uppercase tracking-wide font-medium mb-1 block">Hasta</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-gray-200 text-[12px] text-slate-700 focus:outline-none focus:border-orange-300 focus:ring-1 focus:ring-orange-200"
              />
            </div>
            <div>
              <label className="text-[10px] text-gray-400 uppercase tracking-wide font-medium mb-1 block">Modelo</label>
              <select
                value={filterModel}
                onChange={(e) => setFilterModel(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-gray-200 text-[12px] text-slate-700 focus:outline-none focus:border-orange-300 focus:ring-1 focus:ring-orange-200 bg-white"
              >
                <option value="">Todos los modelos</option>
                {allModels.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-gray-400 uppercase tracking-wide font-medium mb-1 block">Herramienta</label>
              <select
                value={filterTool}
                onChange={(e) => setFilterTool(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-gray-200 text-[12px] text-slate-700 focus:outline-none focus:border-orange-300 focus:ring-1 focus:ring-orange-200 bg-white"
              >
                <option value="">Todas las herramientas</option>
                {allTools.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          {hasFilters && (
            <p className="text-[11px] text-gray-400 mt-2.5">
              {filteredRuns.length} ejecuciones encontradas · {displayDaily.length} días
            </p>
          )}
        </motion.div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-3 text-red-600 text-sm">{error}</div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatsCard
          title="Tokens totales"
          value={formatTokens(totals.tokens)}
          subtitle={estimateCost(totals.tokens) + " estimado"}
          icon={HiOutlineLightningBolt}
          color="amber"
          loading={loading}
        />
        <StatsCard
          title="Ejecuciones"
          value={totals.runs.toLocaleString()}
          subtitle={`${totals.days} días registrados`}
          icon={HiOutlineChip}
          color="purple"
          loading={loading}
        />
        <StatsCard
          title="Promedio latencia"
          value={avgLatency > 0 ? avgLatency.toFixed(2) + "s" : "—"}
          icon={HiOutlineClock}
          color="blue"
          loading={loading}
        />
        <StatsCard
          title="Tokens/día"
          value={totals.days > 0 ? formatTokens(Math.round(totals.tokens / totals.days)) : "—"}
          icon={HiOutlineTrendingUp}
          color="indigo"
          loading={loading}
        />
      </div>

      {/* Calendar heatmap */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-gray-200 rounded-md overflow-hidden"
      >
        <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Actividad</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Últimas {calendarWeeks} semanas de uso</p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
            <span>Menos</span>
            <span className="w-2.5 h-2.5 rounded-sm bg-gray-100" />
            <span className="w-2.5 h-2.5 rounded-sm bg-orange-200" />
            <span className="w-2.5 h-2.5 rounded-sm bg-orange-300" />
            <span className="w-2.5 h-2.5 rounded-sm bg-orange-400" />
            <span className="w-2.5 h-2.5 rounded-sm bg-orange-500" />
            <span>Más</span>
          </div>
        </div>
        <div className="p-5 overflow-x-auto">
          {loading ? (
            <div className="py-8 text-center text-gray-300 animate-pulse text-sm">Cargando...</div>
          ) : (
            <div className="flex gap-1">
              <div className="flex flex-col gap-1 mr-1 pt-0">
                {dayLabels.map((l) => (
                  <span key={l} className="text-[9px] text-gray-400 h-3 flex items-center leading-none">{l}</span>
                ))}
              </div>
              {weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-1">
                  {week.map((day) => {
                    const metric = dayMap.get(day.key);
                    const tokens = metric?.total_tokens ?? 0;
                    const isFuture = day.date > today;
                    return (
                      <div
                        key={day.key}
                        title={isFuture ? "" : `${day.key}: ${tokens.toLocaleString()} tokens`}
                        className={`w-3 h-3 rounded-sm transition-colors ${
                          isFuture ? "bg-transparent" : heatColor(tokens)
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Bar chart (CSS) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-gray-200 rounded-md overflow-hidden"
      >
        <div className="px-5 py-3 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-slate-800">Tokens por día</h3>
        </div>
        <div className="p-5">
          {loading ? (
            <div className="py-12 text-center text-gray-300 animate-pulse text-sm">Cargando...</div>
          ) : displayDaily.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">Sin datos</div>
          ) : (
            <div className="space-y-2">
              {displayDaily.slice(0, 30).map((d) => {
                const pct = Math.max((d.total_tokens / maxTokens) * 100, 2);
                return (
                  <div key={d.date} className="flex items-center gap-3">
                    <span className="text-[11px] text-gray-400 w-20 shrink-0 font-mono">{formatDate(d.date)}</span>
                    <div className="flex-1 h-6 bg-gray-50 rounded overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className="h-full bg-indigo-500/80 rounded flex items-center justify-end px-2"
                      >
                        {pct > 15 && (
                          <span className="text-[10px] text-white font-medium">{formatTokens(d.total_tokens)}</span>
                        )}
                      </motion.div>
                    </div>
                    {pct <= 15 && (
                      <span className="text-[10px] text-gray-400 font-mono">{formatTokens(d.total_tokens)}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>

      {/* Daily table */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white border border-gray-200 rounded-md overflow-hidden"
      >
        <div className="px-5 py-3 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-slate-800">Detalle por día</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-gray-400 border-b border-gray-100 uppercase">
                <th className="text-left px-5 py-2.5 font-medium">Fecha</th>
                <th className="text-left px-5 py-2.5 font-medium">Tokens</th>
                <th className="text-left px-5 py-2.5 font-medium">Costo est.</th>
                <th className="text-left px-5 py-2.5 font-medium">Ejecuciones</th>
                <th className="text-left px-5 py-2.5 font-medium">Latencia prom.</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-300 animate-pulse">Cargando...</td></tr>
              ) : displayDaily.length === 0 ? (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-400 text-xs">Sin datos</td></tr>
              ) : (
                displayDaily.map((d) => (
                  <tr key={d.date} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-2.5 font-medium text-slate-700 text-[13px]">{formatDate(d.date)}</td>
                    <td className="px-5 py-2.5 font-mono text-amber-600 text-[13px]">{d.total_tokens.toLocaleString()}</td>
                    <td className="px-5 py-2.5 text-emerald-600 text-[13px]">{estimateCost(d.total_tokens)}</td>
                    <td className="px-5 py-2.5 text-slate-600 text-[13px]">{d.total_runs}</td>
                    <td className="px-5 py-2.5 font-mono text-slate-500 text-[13px]">{d.avg_latency_s.toFixed(2)}s</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
