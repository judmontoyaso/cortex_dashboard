"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import { HiOutlineStatusOnline, HiOutlineClock, HiOutlineChatAlt2, HiOutlineLightningBolt, HiOutlineChip, HiOutlineDatabase } from "react-icons/hi";
import StatsCard from "@/app/components/StatsCard";

interface SystemStatus { status: string; uptime_seconds: number; version: string; }
interface MetricsOverview { total_messages: number; total_facts: number; total_tokens_used: number; total_runs: number; uptime_since: string; active_rooms: number; }
interface RecentRun { session_id: string; model_id: string; total_tokens: number; latency_s: number; total_time_s: number; tools_used: string; created_at: string; }
interface RecentMessage { role: string; content: string; room_id: string; timestamp: string; }

function formatUptime(s: number): string {
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatTokens(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return String(n);
}

function timeAgo(ts: string): string {
  const d = (Date.now() - new Date(ts).getTime()) / 1000;
  if (d < 60) return "ahora";
  if (d < 3600) return Math.floor(d / 60) + "m";
  if (d < 86400) return Math.floor(d / 3600) + "h";
  return Math.floor(d / 86400) + "d";
}

function latencyColor(s: number) {
  if (s > 5) return "text-red-500";
  if (s > 2) return "text-amber-500";
  return "text-emerald-500";
}

export default function OverviewPage() {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [metrics, setMetrics] = useState<MetricsOverview | null>(null);
  const [runs, setRuns] = useState<RecentRun[]>([]);
  const [messages, setMessages] = useState<RecentMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [sR, mR, rR, msgR] = await Promise.allSettled([
        fetch("/api/jada/status"),
        fetch("/api/jada/metrics/overview"),
        fetch("/api/jada/metrics/recent?limit=15"),
        fetch("/api/jada/messages?limit=10"),
      ]);
      if (sR.status === "fulfilled" && sR.value.ok) setStatus(await sR.value.json());
      if (mR.status === "fulfilled" && mR.value.ok) setMetrics(await mR.value.json());
      if (rR.status === "fulfilled" && rR.value.ok) { const d = await rR.value.json(); if (Array.isArray(d)) setRuns(d); }
      if (msgR.status === "fulfilled" && msgR.value.ok) { const d = await msgR.value.json(); if (Array.isArray(d)) setMessages(d); }
      setError(null);
    } catch { setError("No se pudo conectar con Jada API"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); const i = setInterval(fetchData, 15000); return () => clearInterval(i); }, [fetchData]);

  const isOnline = status?.status === "online";

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-3 text-red-600 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatsCard title="Estado" value={isOnline ? "Online" : loading ? "—" : "Offline"} subtitle={status?.version ? `v${status.version}` : undefined} icon={HiOutlineStatusOnline} color={isOnline ? "emerald" : "red"} loading={loading} />
        <StatsCard title="Uptime" value={status ? formatUptime(status.uptime_seconds) : "—"} icon={HiOutlineClock} color="blue" loading={loading} />
        <StatsCard title="Mensajes" value={metrics ? metrics.total_messages.toLocaleString() : "—"} icon={HiOutlineChatAlt2} color="indigo" loading={loading} />
        <StatsCard title="Ejecuciones" value={metrics ? metrics.total_runs.toLocaleString() : "—"} icon={HiOutlineChip} color="purple" loading={loading} />
        <StatsCard title="Tokens" value={metrics ? formatTokens(metrics.total_tokens_used) : "—"} icon={HiOutlineLightningBolt} color="amber" loading={loading} />
        <StatsCard title="Salas" value={metrics?.active_rooms ?? "—"} subtitle={metrics ? `${metrics.total_facts} facts` : undefined} icon={HiOutlineDatabase} color="blue" loading={loading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-2 bg-white border border-gray-200 rounded-md overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-slate-800">Ejecuciones recientes</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Últimas inferencias LLM</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[11px] text-gray-400 border-b border-gray-100 uppercase">
                  <th className="text-left px-5 py-2.5 font-medium">Modelo</th>
                  <th className="text-left px-5 py-2.5 font-medium">Tokens</th>
                  <th className="text-left px-5 py-2.5 font-medium">Latencia</th>
                  <th className="text-left px-5 py-2.5 font-medium">Tools</th>
                  <th className="text-left px-5 py-2.5 font-medium">Hace</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-300 animate-pulse">Cargando...</td></tr>
                ) : runs.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-400 text-xs">Sin datos de ejecuciones</td></tr>
                ) : (
                  runs.map((run, i) => (
                    <tr key={i} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-2.5 font-medium text-slate-700 text-[13px]">{run.model_id}</td>
                      <td className="px-5 py-2.5 font-mono text-amber-600 text-[13px]">{run.total_tokens.toLocaleString()}</td>
                      <td className="px-5 py-2.5"><span className={`font-mono text-[13px] ${latencyColor(run.latency_s)}`}>{run.latency_s.toFixed(2)}s</span></td>
                      <td className="px-5 py-2.5 text-gray-400 text-[12px]">{run.tools_used || "—"}</td>
                      <td className="px-5 py-2.5 text-gray-400 text-[12px]">{timeAgo(run.created_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white border border-gray-200 rounded-md overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-slate-800">Mensajes recientes</h3>
          </div>
          <div className="p-3 space-y-2 max-h-[480px] overflow-y-auto">
            {loading ? (
              <div className="text-gray-300 animate-pulse text-sm text-center py-8">Cargando...</div>
            ) : messages.length === 0 ? (
              <div className="text-gray-400 text-xs text-center py-8">Sin mensajes</div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={`flex flex-col gap-0.5 ${msg.role === "assistant" ? "items-start" : "items-end"}`}>
                  <div className={`max-w-[90%] px-3 py-2 text-[13px] rounded-md ${
                    msg.role === "assistant"
                      ? "bg-indigo-50 text-slate-700 border border-indigo-100"
                      : "bg-gray-50 text-slate-700 border border-gray-200"
                  }`}>
                    <p className="line-clamp-3">{msg.content}</p>
                  </div>
                  <span className="text-[10px] text-gray-400 px-1">{timeAgo(msg.timestamp)} · {msg.role}</span>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>

      {/* ASCII watermark */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.8 }}
        className="pt-6 pb-2 flex flex-col items-center select-none"
      >
        <pre className="text-[9px] sm:text-[11px] leading-tight font-mono whitespace-pre">
          <span className="text-gray-400">{`     ██╗`}</span><span className="text-gray-500">{` █████╗ `}</span><span className="text-gray-400">{`██████╗  `}</span><span className="text-gray-500">{`█████╗`}</span>{"\n"}
          <span className="text-gray-400">{`     ██║`}</span><span className="text-gray-500">{`██╔══██╗`}</span><span className="text-gray-400">{`██╔══██╗`}</span><span className="text-gray-500">{`██╔══██╗`}</span>{"\n"}
          <span className="text-gray-400">{`     ██║`}</span><span className="text-gray-500">{`███████║`}</span><span className="text-gray-400">{`██║  ██║`}</span><span className="text-gray-500">{`███████║`}</span>{"\n"}
          <span className="text-gray-400">{`██   ██║`}</span><span className="text-gray-500">{`██╔══██║`}</span><span className="text-gray-400">{`██║  ██║`}</span><span className="text-gray-500">{`██╔══██║`}</span>{"\n"}
          <span className="text-gray-400">{`╚█████╔╝`}</span><span className="text-gray-500">{`██║  ██║`}</span><span className="text-gray-400">{`██████╔╝`}</span><span className="text-gray-500">{`██║  ██║`}</span>{"\n"}
          <span className="text-gray-300">{` ╚════╝ `}</span><span className="text-gray-300">{`╚═╝  ╚═╝`}</span><span className="text-gray-300">{`╚═════╝ `}</span><span className="text-gray-300">{`╚═╝  ╚═╝`}</span>
        </pre>
        <p className="text-[10px] text-gray-300 mt-1.5 tracking-widest uppercase">Personal AI Agent</p>
      </motion.div>
    </div>
  );
}