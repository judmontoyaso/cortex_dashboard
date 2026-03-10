"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { HiOutlineViewGrid, HiOutlineDocumentText, HiOutlineClock, HiOutlineFolder, HiOutlineServer, HiOutlinePencilAlt, HiOutlineBell, HiOutlineLogout, HiOutlineCloud, HiOutlineChartBar, HiOutlineChatAlt2, HiOutlineLightningBolt, HiOutlineChip } from "react-icons/hi";
import { RiRobot2Line } from "react-icons/ri";
import { type IconType } from "react-icons";

const navSections = [
  {
    label: "Jada Agent",
    items: [
      { href: "/dashboard", label: "Overview", icon: HiOutlineViewGrid },
      { href: "/dashboard/usage", label: "Uso diario", icon: HiOutlineChartBar },
      { href: "/dashboard/chat", label: "Chat", icon: HiOutlineChatAlt2 },
      { href: "/dashboard/logs", label: "Logs", icon: HiOutlineDocumentText },
      { href: "/dashboard/cronjobs", label: "Cronjobs", icon: HiOutlineClock },
      { href: "/dashboard/files", label: "Archivos", icon: HiOutlineFolder },
      { href: "/dashboard/tools", label: "Herramientas", icon: HiOutlineLightningBolt },
      { href: "/dashboard/models", label: "Modelos", icon: HiOutlineChip },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/dashboard/servidores", label: "Servidores", icon: HiOutlineServer },
      { href: "/dashboard/storage", label: "Storage", icon: HiOutlineCloud },
      { href: "/dashboard/notas", label: "Notas", icon: HiOutlinePencilAlt },
      { href: "/dashboard/recordatorios", label: "Recordatorios", icon: HiOutlineBell },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <aside className="w-60 bg-white border-r border-gray-200 flex flex-col min-h-screen sticky top-0 shrink-0">
      <div className="px-5 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-orange-500 flex items-center justify-center">
            <RiRobot2Line className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-slate-900 font-semibold text-[15px] tracking-tight leading-none">Cortex</h1>
            <p className="text-[10px] text-gray-400 mt-0.5 tracking-wide uppercase">command center</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {navSections.map((section) => (
          <div key={section.label}>
            <h6 className="px-2 mb-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
              {section.label}
            </h6>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href) && item.href !== "/dashboard";
                const Icon: IconType = item.icon;

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`relative flex items-center gap-2.5 px-2.5 py-2 rounded text-[13px] transition-colors ${
                      isActive
                        ? "text-orange-600 font-medium bg-orange-50"
                        : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="sidebar-active"
                        className="absolute inset-0 bg-orange-50 rounded"
                        transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                        style={{ zIndex: -1 }}
                      />
                    )}
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-3 py-3 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 px-2.5 py-2 rounded text-[13px] text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors w-full"
        >
          <HiOutlineLogout className="w-4 h-4" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}