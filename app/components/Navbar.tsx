"use client";

import { usePathname } from "next/navigation";

const pageTitles: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/usage": "Uso Diario",
  "/dashboard/chat": "Chat · Historial",
  "/dashboard/logs": "Logs en Vivo",
  "/dashboard/cronjobs": "Cronjobs",
  "/dashboard/files": "Archivos del Agente",
  "/dashboard/servidores": "Infraestructura VPS",
  "/dashboard/storage": "Storage · S3",
  "/dashboard/notas": "Notas",
  "/dashboard/recordatorios": "Recordatorios",
  "/dashboard/tools": "Herramientas · Ranking",
  "/dashboard/models": "Modelos LLM",
};

export default function Navbar() {
  const pathname = usePathname();
  const title = pageTitles[pathname] || "Dashboard";

  return (
    <header className="h-14 border-b border-gray-200 bg-white flex items-center px-6 sticky top-0 z-40">
      <div>
        <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <span className="text-xs text-gray-400 font-mono">
          {new Date().toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short" })}
        </span>
      </div>
    </header>
  );
}