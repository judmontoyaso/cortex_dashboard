"use client";

import { motion } from "motion/react";
import { type IconType } from "react-icons";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: IconType;
  color: "indigo" | "emerald" | "amber" | "red" | "blue" | "purple";
  subtitle?: string;
  loading?: boolean;
}

const colorMap = {
  indigo:  { bg: "bg-indigo-50",  text: "text-indigo-600",  icon: "text-indigo-500" },
  emerald: { bg: "bg-emerald-50", text: "text-emerald-600", icon: "text-emerald-500" },
  amber:   { bg: "bg-amber-50",   text: "text-amber-600",   icon: "text-amber-500" },
  red:     { bg: "bg-red-50",     text: "text-red-600",     icon: "text-red-500" },
  blue:    { bg: "bg-blue-50",    text: "text-blue-600",    icon: "text-blue-500" },
  purple:  { bg: "bg-purple-50",  text: "text-purple-600",  icon: "text-purple-500" },
};

export default function StatsCard({ title, value, icon: Icon, color, subtitle, loading }: StatsCardProps) {
  const c = colorMap[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white border border-gray-200 rounded-md p-4 hover:shadow-sm transition-shadow"
    >
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-bold text-slate-800 mt-0.5">
            {loading ? <span className="animate-pulse text-gray-300">---</span> : value}
          </p>
          {subtitle && <p className={`text-[11px] mt-0.5 ${c.text}`}>{subtitle}</p>}
        </div>
        <div className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${c.bg}`}>
          <Icon className={`w-5 h-5 ${c.icon}`} />
        </div>
      </div>
    </motion.div>
  );
}
