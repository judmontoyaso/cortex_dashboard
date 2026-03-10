"use client";

import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { HiOutlineRefresh } from "react-icons/hi";

interface CronJob { id: string; name: string; cron_expr: string; prompt: string; room_id: string; enabled: boolean; last_run_at: number | null; last_status: string | null; next_run_at: number | null; }

function ts(epoch: number | null) {
  if (!epoch) return "—";
  return new Date(epoch * 1000).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" });
}

function badgeClass(active: boolean) {
  return active
    ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
    : "bg-amber-50 text-amber-600 border border-amber-200";
}

function statusBadgeClass(status: string) {
  return status === "success"
    ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
    : "bg-red-50 text-red-600 border border-red-200";
}

export default function CronjobsPage() {
  const [jobs, setJobs] = useState<CronJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchJobs = async () => {
    try {
      const res = await fetch("/api/jada/cronjobs");
      if (!res.ok) { setError("API respondió con " + res.status); setLoading(false); return; }
      const data = await res.json();
      if (data.error) { setError(data.error); setJobs([]); }
      else {
        const list = data.jobs || data.cronjobs || (Array.isArray(data) ? data : []);
        setJobs(Array.isArray(list) ? list : Object.values(list));
        setError(null);
      }
    } catch { setError("No se pudo conectar"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchJobs(); }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex-1" />
        <button onClick={fetchJobs} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-md text-xs font-medium hover:bg-gray-50 transition-colors">
          <HiOutlineRefresh className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-amber-700 text-xs">
          {error} — El endpoint de cronjobs puede no estar disponible.
        </div>
      )}

      {loading ? (
        <div className="text-gray-400 animate-pulse text-sm">Cargando cronjobs...</div>
      ) : jobs.length === 0 && !error ? (
        <div className="bg-white border border-gray-200 rounded-md p-8 text-center text-gray-400 text-sm">No hay cronjobs registrados.</div>
      ) : (
        <div className="grid gap-3">
          {jobs.map((job, i) => (
            <motion.div
              key={job.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white border border-gray-200 rounded-md p-4 hover:shadow-sm transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm text-slate-800">
                      {job.name === "__heartbeat__" ? "Heartbeat" : job.name}
                    </span>
                    <span className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded ${badgeClass(job.enabled)}`}>
                      {job.enabled ? "activo" : "pausado"}
                    </span>
                    {job.last_status && (
                      <span className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded ${statusBadgeClass(job.last_status)}`}>
                        {job.last_status}
                      </span>
                    )}
                  </div>
                  <code className="text-xs text-indigo-500 font-mono mt-1 block">{job.cron_expr}</code>
                  {job.prompt && <p className="text-xs text-gray-500 mt-1.5 line-clamp-2">{job.prompt}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-gray-100 text-[11px] text-gray-400">
                <div>Próxima: {ts(job.next_run_at)}</div>
                <div>Última: {ts(job.last_run_at)}</div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}