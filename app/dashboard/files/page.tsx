"use client";

import { motion } from "motion/react";
import { HiOutlineFolder, HiOutlineTerminal } from "react-icons/hi";

export default function FilesPage() {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="bg-white border border-gray-200 rounded-md p-8 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-indigo-50 mb-4">
          <HiOutlineFolder className="w-6 h-6 text-indigo-500" />
        </div>
        <h3 className="text-sm font-semibold text-slate-800 mb-1">Editor de Archivos</h3>
        <p className="text-gray-400 text-xs max-w-md mx-auto leading-relaxed">
          El editor de archivos del agente estará disponible cuando la API soporte gestión remota.
          Por ahora, edita los archivos directamente en el servidor.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 text-[11px] text-gray-400 bg-gray-50 px-3 py-2 rounded-md border border-gray-100">
          <span>Archivos: <code className="text-indigo-500">soul.md</code>, <code className="text-indigo-500">identity.md</code>, <code className="text-indigo-500">user.md</code>, <code className="text-indigo-500">heartbeat.md</code></span>
        </div>
        <div className="mt-6 bg-slate-800 rounded-md p-4 max-w-md mx-auto text-left">
          <div className="flex items-center gap-2 mb-3">
            <HiOutlineTerminal className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-[11px] text-gray-400 font-medium">Terminal</span>
          </div>
          <div className="space-y-1 text-xs font-mono text-gray-300">
            <p><span className="text-green-400">$</span> ssh root@137.184.45.94</p>
            <p><span className="text-green-400">$</span> cd ~/jada/.agent/</p>
            <p><span className="text-green-400">$</span> nano soul.md</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}