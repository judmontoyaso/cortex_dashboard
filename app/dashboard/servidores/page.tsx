"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  HiOutlineServer,
  HiOutlineShieldCheck,
  HiOutlineGlobe,
  HiOutlineDatabase,
  HiOutlineStatusOnline,
  HiOutlineExclamation,
  HiOutlineRefresh,
  HiOutlinePencil,
  HiOutlineCheck,
  HiOutlineX,
  HiOutlinePlus,
  HiOutlineTrash,
} from "react-icons/hi";
import { RiRobot2Line } from "react-icons/ri";

const ICON_MAP: Record<string, React.ElementType> = {
  globe: HiOutlineGlobe,
  robot: RiRobot2Line,
  server: HiOutlineServer,
  database: HiOutlineDatabase,
};
const ICON_KEYS = Object.keys(ICON_MAP);

const ROUTE_COLORS = ["emerald", "blue", "indigo", "amber", "red", "purple", "orange", "cyan", "pink"];
const COLOR_DOT: Record<string, string> = {
  emerald: "bg-emerald-400", blue: "bg-blue-400", indigo: "bg-indigo-400",
  amber: "bg-amber-400", red: "bg-red-300", purple: "bg-purple-400",
  orange: "bg-orange-400", cyan: "bg-cyan-400", pink: "bg-pink-400",
};

interface ServiceData {
  id: string; name: string; icon: string; ports: string[];
  description: string; publicUrl: string; internal: boolean;
}
interface RouteData { id: string; color: string; label: string; description: string; }
interface VpsData { ip: string; provider: string; os: string; }
interface ServerDoc {
  _id: string;
  name: string;
  vps: VpsData;
  services: ServiceData[];
  firewallPorts: string[];
  networkRoutes: RouteData[];
}

interface PingResult { name: string; status: "online" | "offline" | "checking"; latency?: number; }

export default function ServidoresPage() {
  const [servers, setServers] = useState<ServerDoc[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pings, setPings] = useState<Record<string, PingResult>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [editName, setEditName] = useState("");

  // Edit states
  const [editingVps, setEditingVps] = useState(false);
  const [editVps, setEditVps] = useState<VpsData>({ ip: "", provider: "", os: "" });
  const [editingService, setEditingService] = useState<string | null>(null);
  const [editService, setEditService] = useState<ServiceData | null>(null);
  const [editingFirewall, setEditingFirewall] = useState(false);
  const [editFirewall, setEditFirewall] = useState("");
  const [editingRoute, setEditingRoute] = useState<string | null>(null);
  const [editRoute, setEditRoute] = useState<RouteData | null>(null);

  const config = servers.find((s) => s._id === activeId) || null;

  const fetchServers = useCallback(async () => {
    try {
      const res = await fetch("/api/servers");
      if (res.ok) {
        const data: ServerDoc[] = await res.json();
        setServers(data);
        if (data.length > 0 && !data.find((s) => s._id === activeId)) {
          setActiveId(data[0]._id);
        }
      }
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [activeId]);

  useEffect(() => { fetchServers(); }, [fetchServers]);

  const saveConfig = async (patch: Partial<ServerDoc>) => {
    if (!activeId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/servers?id=${activeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const updated: ServerDoc = await res.json();
        setServers((prev) => prev.map((s) => s._id === activeId ? updated : s));
      }
    } catch { /* ignore */ }
    finally { setSaving(false); }
  };

  const addServer = async () => {
    try {
      const res = await fetch("/api/servers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Nuevo servidor" }),
      });
      if (res.ok) {
        const created: ServerDoc = await res.json();
        setServers((prev) => [...prev, created]);
        setActiveId(created._id);
      }
    } catch { /* ignore */ }
  };

  const deleteServer = async (id: string) => {
    if (servers.length <= 1) return;
    try {
      await fetch(`/api/servers?id=${id}`, { method: "DELETE" });
      setServers((prev) => {
        const next = prev.filter((s) => s._id !== id);
        if (activeId === id && next.length > 0) setActiveId(next[0]._id);
        return next;
      });
    } catch { /* ignore */ }
  };

  const checkServices = useCallback(async () => {
    setRefreshing(true);
    setPings((prev) => ({ ...prev, ["Jada API"]: { name: "Jada API", status: "checking" } }));
    try {
      const start = Date.now();
      const res = await fetch("/api/jada/status", { signal: AbortSignal.timeout(8000) });
      const latency = Date.now() - start;
      setPings({ ["Jada API"]: { name: "Jada API", status: res.ok ? "online" : "offline", latency } });
    } catch {
      setPings({ ["Jada API"]: { name: "Jada API", status: "offline" } });
    }
    setRefreshing(false);
  }, []);

  useEffect(() => { checkServices(); }, [checkServices]);

  // VPS edit handlers
  const startEditVps = () => { if (config) { setEditVps({ ...config.vps }); setEditingVps(true); } };
  const saveVps = () => { saveConfig({ vps: editVps }); setEditingVps(false); };

  // Service edit handlers
  const startEditService = (s: ServiceData) => { setEditService({ ...s, ports: [...s.ports] }); setEditingService(s.id); };
  const saveService = () => {
    if (!config || !editService) return;
    const services = config.services.map((s) => s.id === editService.id ? editService : s);
    saveConfig({ services });
    setEditingService(null);
  };
  const addService = () => {
    if (!config) return;
    const newS: ServiceData = { id: `svc_${Date.now()}`, name: "Nuevo servicio", icon: "server", ports: [":0000"], description: "Descripción...", publicUrl: "", internal: false };
    saveConfig({ services: [...config.services, newS] });
  };
  const deleteService = (id: string) => {
    if (!config) return;
    saveConfig({ services: config.services.filter((s) => s.id !== id) });
  };

  // Firewall edit
  const startEditFirewall = () => { if (config) { setEditFirewall(config.firewallPorts.join(", ")); setEditingFirewall(true); } };
  const saveFirewall = () => {
    const ports = editFirewall.split(",").map((p) => p.trim()).filter(Boolean);
    saveConfig({ firewallPorts: ports });
    setEditingFirewall(false);
  };

  // Route edit
  const startEditRoute = (r: RouteData) => { setEditRoute({ ...r }); setEditingRoute(r.id); };
  const saveRoute = () => {
    if (!config || !editRoute) return;
    const routes = config.networkRoutes.map((r) => r.id === editRoute.id ? editRoute : r);
    saveConfig({ networkRoutes: routes });
    setEditingRoute(null);
  };
  const addRoute = () => {
    if (!config) return;
    const newR: RouteData = { id: `rt_${Date.now()}`, color: "blue", label: "Nuevo", description: "→ destino" };
    saveConfig({ networkRoutes: [...config.networkRoutes, newR] });
  };
  const deleteRoute = (id: string) => {
    if (!config) return;
    saveConfig({ networkRoutes: config.networkRoutes.filter((r) => r.id !== id) });
  };

  // Server name edit
  const startEditName = () => { if (config) { setEditName(config.name); setEditingName(true); } };
  const saveName = () => { saveConfig({ name: editName }); setEditingName(false); };

  const jadaPing = pings["Jada API"];

  if (loading) {
    return <div className="py-20 text-center text-gray-300 animate-pulse text-sm">Cargando configuración...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Server tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {servers.map((s) => (
          <button
            key={s._id}
            onClick={() => { setActiveId(s._id); setEditingService(null); setEditingVps(false); setEditingFirewall(false); setEditingRoute(null); setEditingName(false); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
              s._id === activeId
                ? "bg-orange-500 text-white"
                : "bg-white border border-gray-200 text-slate-600 hover:bg-gray-50"
            }`}
          >
            <HiOutlineServer className="w-3.5 h-3.5" />
            {s.name}
          </button>
        ))}
        <button
          onClick={addServer}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-dashed border-gray-300 text-sm text-gray-400 hover:text-orange-500 hover:border-orange-300 transition-colors"
        >
          <HiOutlinePlus className="w-3.5 h-3.5" />
        </button>
      </div>

      {!config ? (
        <div className="py-20 text-center text-gray-300 text-sm">Selecciona o crea un servidor</div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={config._id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                {editingName ? (
                  <div className="flex items-center gap-2">
                    <input value={editName} onChange={(e) => setEditName(e.target.value)} className="px-2 py-0.5 border border-gray-200 rounded text-lg font-bold text-slate-800 focus:outline-none focus:border-orange-300" autoFocus />
                    <button onClick={saveName} className="p-0.5 text-emerald-500 hover:text-emerald-600"><HiOutlineCheck className="w-4 h-4" /></button>
                    <button onClick={() => setEditingName(false)} className="p-0.5 text-gray-400 hover:text-gray-600"><HiOutlineX className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <h1 className="text-lg font-bold text-slate-800 group cursor-pointer" onClick={startEditName}>
                    {config.name}
                    <HiOutlinePencil className="w-3.5 h-3.5 inline ml-2 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400" />
                  </h1>
                )}
                {editingVps ? (
                  <div className="flex items-center gap-2 mt-1">
                    <input value={editVps.ip} onChange={(e) => setEditVps({ ...editVps, ip: e.target.value })} className="px-2 py-0.5 border border-gray-200 rounded text-xs w-32 focus:outline-none focus:border-orange-300" placeholder="IP" />
                    <input value={editVps.provider} onChange={(e) => setEditVps({ ...editVps, provider: e.target.value })} className="px-2 py-0.5 border border-gray-200 rounded text-xs w-28 focus:outline-none focus:border-orange-300" placeholder="Provider" />
                    <input value={editVps.os} onChange={(e) => setEditVps({ ...editVps, os: e.target.value })} className="px-2 py-0.5 border border-gray-200 rounded text-xs w-20 focus:outline-none focus:border-orange-300" placeholder="OS" />
                    <button onClick={saveVps} className="p-0.5 text-emerald-500 hover:text-emerald-600"><HiOutlineCheck className="w-4 h-4" /></button>
                    <button onClick={() => setEditingVps(false)} className="p-0.5 text-gray-400 hover:text-gray-600"><HiOutlineX className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 mt-0.5 group cursor-pointer" onClick={startEditVps}>
                    {config.vps.ip || "Sin IP"} — {config.vps.provider || "Provider"} · {config.vps.os || "OS"}
                    <HiOutlinePencil className="w-3 h-3 inline ml-1.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {saving && <span className="text-[10px] text-orange-500 animate-pulse">Guardando...</span>}
                {servers.length > 1 && (
                  <button
                    onClick={() => deleteServer(config._id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-200 text-sm text-red-500 font-medium rounded-md hover:bg-red-50 transition-colors"
                  >
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={checkServices}
                  disabled={refreshing}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-sm text-slate-600 font-medium rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
                  Verificar
                </button>
              </div>
            </div>

            {/* Quick status */}
            {jadaPing && jadaPing.status !== "checking" && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex items-center gap-3 px-4 py-3 rounded-md border ${
                  jadaPing.status === "online"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                {jadaPing.status === "online" ? (
                  <HiOutlineStatusOnline className="w-5 h-5" />
                ) : (
                  <HiOutlineExclamation className="w-5 h-5" />
                )}
                <span className="text-sm font-medium">
                  Jada API: {jadaPing.status === "online" ? "Conectado" : "Sin conexión"}
                  {jadaPing.latency !== undefined && (
                    <span className="ml-2 font-normal text-xs opacity-75">{jadaPing.latency}ms</span>
                  )}
                </span>
              </motion.div>
            )}

            {/* Services grid */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Servicios</h2>
                <button onClick={addService} className="flex items-center gap-1 text-[11px] text-orange-500 hover:text-orange-600">
                  <HiOutlinePlus className="w-3.5 h-3.5" /> Agregar
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {config.services.map((service, i) => {
                  const isEditing = editingService === service.id;
                  const Icon = ICON_MAP[isEditing ? (editService?.icon || "server") : service.icon] || HiOutlineServer;
                  return (
                    <motion.div
                      key={service.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="bg-white border border-gray-200 rounded-md p-4 hover:shadow-sm transition-shadow group relative"
                    >
                      {isEditing && editService ? (
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-2">
                            <select
                              value={editService.icon}
                              onChange={(e) => setEditService({ ...editService, icon: e.target.value })}
                              className="px-1.5 py-1 border border-gray-200 rounded text-[11px] bg-white focus:outline-none focus:border-orange-300"
                            >
                              {ICON_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
                            </select>
                            <input
                              value={editService.name}
                              onChange={(e) => setEditService({ ...editService, name: e.target.value })}
                              className="flex-1 px-2 py-1 border border-gray-200 rounded text-sm font-medium focus:outline-none focus:border-orange-300"
                            />
                          </div>
                          <input
                            value={editService.description}
                            onChange={(e) => setEditService({ ...editService, description: e.target.value })}
                            className="w-full px-2 py-1 border border-gray-200 rounded text-xs text-gray-500 focus:outline-none focus:border-orange-300"
                            placeholder="Descripción"
                          />
                          <input
                            value={editService.ports.join(", ")}
                            onChange={(e) => setEditService({ ...editService, ports: e.target.value.split(",").map((p) => p.trim()) })}
                            className="w-full px-2 py-1 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-orange-300"
                            placeholder="Puertos separados por coma"
                          />
                          <input
                            value={editService.publicUrl}
                            onChange={(e) => setEditService({ ...editService, publicUrl: e.target.value })}
                            className="w-full px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-orange-300"
                            placeholder="URL pública (opcional)"
                          />
                          <div className="flex items-center justify-between">
                            <label className="flex items-center gap-1.5 text-[11px] text-gray-500">
                              <input
                                type="checkbox"
                                checked={editService.internal}
                                onChange={(e) => setEditService({ ...editService, internal: e.target.checked })}
                                className="rounded border-gray-300 text-orange-500 focus:ring-orange-300"
                              />
                              Interno
                            </label>
                            <div className="flex items-center gap-1.5">
                              <button onClick={saveService} className="px-2.5 py-1 bg-orange-500 text-white rounded text-[11px] font-medium hover:bg-orange-600 flex items-center gap-1">
                                <HiOutlineCheck className="w-3 h-3" /> Guardar
                              </button>
                              <button onClick={() => setEditingService(null)} className="px-2 py-1 text-gray-400 hover:text-gray-600 text-[11px]">
                                Cancelar
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-md bg-orange-50 flex items-center justify-center shrink-0">
                            <Icon className="w-4.5 h-4.5 text-orange-500" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-semibold text-slate-800">{service.name}</h3>
                              {service.internal && (
                                <span className="px-1.5 py-0.5 text-[9px] font-medium bg-gray-100 text-gray-400 rounded">interno</span>
                              )}
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{service.description}</p>
                            <div className="flex items-center gap-1.5 mt-2">
                              {service.ports.map((port) => (
                                <span key={port} className="px-1.5 py-0.5 bg-slate-50 border border-gray-100 rounded text-[10px] font-mono text-slate-500">{port}</span>
                              ))}
                            </div>
                          </div>
                          <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => startEditService(service)} className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-orange-500">
                              <HiOutlinePencil className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => deleteService(service.id)} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                              <HiOutlineTrash className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Firewall */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white border border-gray-200 rounded-md overflow-hidden group relative"
            >
              <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2">
                <HiOutlineShieldCheck className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-semibold text-slate-800">Firewall UFW</h3>
                <span className="ml-2 px-1.5 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] font-medium rounded">ACTIVO</span>
                <button onClick={startEditFirewall} className="ml-auto p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-orange-500 opacity-0 group-hover:opacity-100 transition-opacity">
                  <HiOutlinePencil className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="px-5 py-3">
                {editingFirewall ? (
                  <div className="space-y-2">
                    <label className="text-xs text-gray-400">Puertos permitidos (separados por coma):</label>
                    <input
                      value={editFirewall}
                      onChange={(e) => setEditFirewall(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded text-sm font-mono focus:outline-none focus:border-orange-300"
                    />
                    <div className="flex items-center gap-2">
                      <button onClick={saveFirewall} className="px-3 py-1 bg-orange-500 text-white rounded text-[11px] font-medium hover:bg-orange-600 flex items-center gap-1">
                        <HiOutlineCheck className="w-3 h-3" /> Guardar
                      </button>
                      <button onClick={() => setEditingFirewall(false)} className="px-2 py-1 text-gray-400 hover:text-gray-600 text-[11px]">Cancelar</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-gray-400 mb-3">Puertos permitidos (IPv4 + IPv6):</p>
                    <div className="flex flex-wrap gap-1.5">
                      {config.firewallPorts.map((port) => (
                        <span key={port} className="px-2 py-1 bg-gray-50 border border-gray-100 rounded text-xs font-mono text-slate-600">{port}</span>
                      ))}
                    </div>
                    <p className="text-[11px] text-gray-300 mt-3">Todo lo demás está bloqueado — BD y servicios internos protegidos.</p>
                  </>
                )}
              </div>
            </motion.div>

            {/* Network map */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white border border-gray-200 rounded-md overflow-hidden"
            >
              <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-800">Mapa de Red</h3>
                <button onClick={addRoute} className="flex items-center gap-1 text-[11px] text-orange-500 hover:text-orange-600">
                  <HiOutlinePlus className="w-3.5 h-3.5" /> Agregar ruta
                </button>
              </div>
              <div className="p-5 space-y-3 text-sm">
                {config.networkRoutes.map((route) => {
                  const isEditing = editingRoute === route.id;
                  if (isEditing && editRoute) {
                    return (
                      <div key={route.id} className="flex items-center gap-2 bg-gray-50 rounded-md p-2">
                        <select
                          value={editRoute.color}
                          onChange={(e) => setEditRoute({ ...editRoute, color: e.target.value })}
                          className="px-1.5 py-1 border border-gray-200 rounded text-[11px] bg-white focus:outline-none focus:border-orange-300"
                        >
                          {ROUTE_COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <input
                          value={editRoute.label}
                          onChange={(e) => setEditRoute({ ...editRoute, label: e.target.value })}
                          className="px-2 py-1 border border-gray-200 rounded text-xs font-medium w-40 focus:outline-none focus:border-orange-300"
                          placeholder="Label"
                        />
                        <input
                          value={editRoute.description}
                          onChange={(e) => setEditRoute({ ...editRoute, description: e.target.value })}
                          className="flex-1 px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-orange-300"
                          placeholder="Descripción"
                        />
                        <button onClick={saveRoute} className="p-1 text-emerald-500 hover:text-emerald-600"><HiOutlineCheck className="w-4 h-4" /></button>
                        <button onClick={() => setEditingRoute(null)} className="p-1 text-gray-400 hover:text-gray-600"><HiOutlineX className="w-4 h-4" /></button>
                      </div>
                    );
                  }
                  return (
                    <div key={route.id} className="flex items-center gap-3 group/route">
                      <span className={`w-2 h-2 rounded-full ${COLOR_DOT[route.color] || "bg-gray-400"} shrink-0`} />
                      <p className="text-slate-600 flex-1">
                        <span className="font-medium">{route.label}</span>
                        <span className="text-gray-400"> → {route.description}</span>
                      </p>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover/route:opacity-100 transition-opacity">
                        <button onClick={() => startEditRoute(route)} className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-orange-500">
                          <HiOutlinePencil className="w-3 h-3" />
                        </button>
                        <button onClick={() => deleteRoute(route.id)} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                          <HiOutlineTrash className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
