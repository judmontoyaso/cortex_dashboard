"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  HiOutlineFolder,
  HiOutlineFolderOpen,
  HiOutlineDocument,
  HiOutlinePhotograph,
  HiOutlineTrash,
  HiOutlineUpload,
  HiOutlineChevronRight,
  HiOutlineExternalLink,
  HiOutlineClipboardCopy,
  HiOutlineX,
} from "react-icons/hi";

interface FolderItem {
  key: string;
  name: string;
  type: "folder";
}

interface FileItem {
  key: string;
  name: string;
  size: number;
  lastModified: string;
  type: "file";
  url: string;
}

type BucketItem = FolderItem | FileItem;

interface BucketConfig {
  _id: string;
  name: string;
  endpoint: string;
  region: string;
  bucket: string;
  publicUrl: string;
}

function formatSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function timeAgo(ts: string): string {
  if (!ts) return "";
  const s = (Date.now() - new Date(ts).getTime()) / 1000;
  if (s < 60) return "ahora";
  if (s < 3600) return Math.floor(s / 60) + "m";
  if (s < 86400) return Math.floor(s / 3600) + "h";
  return Math.floor(s / 86400) + "d";
}

function isImage(name: string): boolean {
  return /\.(jpg|jpeg|png|gif|webp|svg|ico|bmp)$/i.test(name);
}

function fileIcon(name: string) {
  if (isImage(name)) return HiOutlinePhotograph;
  return HiOutlineDocument;
}

export default function StoragePage() {
  const [buckets, setBuckets] = useState<BucketConfig[]>([]);
  const [activeBucketId, setActiveBucketId] = useState<string | null>(null);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [prefix, setPrefix] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeBucket = buckets.find((b) => b._id === activeBucketId);

  // Fetch bucket list
  useEffect(() => {
    fetch("/api/buckets").then((r) => r.json()).then((data: BucketConfig[]) => {
      setBuckets(data);
      if (data.length > 0 && !activeBucketId) setActiveBucketId(data[0]._id);
    }).catch(() => {});
  }, [activeBucketId]);

  const fetchObjects = useCallback(async () => {
    if (!activeBucketId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/storage?prefix=${encodeURIComponent(prefix)}&bucketId=${activeBucketId}`);
      if (!res.ok) throw new Error("Failed to list objects");
      const data = await res.json();
      setFolders(data.folders || []);
      setFiles(data.files || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }, [prefix, activeBucketId]);

  useEffect(() => {
    fetchObjects();
  }, [fetchObjects]);

  const navigateTo = (folder: string) => setPrefix(folder);

  const goUp = () => {
    const parts = prefix.replace(/\/$/, "").split("/");
    parts.pop();
    setPrefix(parts.length > 0 ? parts.join("/") + "/" : "");
  };

  const breadcrumbs = prefix
    ? prefix
        .replace(/\/$/, "")
        .split("/")
        .map((part, i, arr) => ({
          label: part,
          path: arr.slice(0, i + 1).join("/") + "/",
        }))
    : [];

  const uploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      for (let i = 0; i < fileList.length; i++) {
        const f = fileList[i];
        const form = new FormData();
        form.append("file", f);
        form.append("prefix", prefix);
        if (activeBucketId) form.append("bucketId", activeBucketId);
        await fetch("/api/storage", { method: "POST", body: form });
      }
      fetchObjects();
    } catch {
      setError("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const deleteFile = async (key: string) => {
    try {
      await fetch(`/api/storage?key=${encodeURIComponent(key)}&bucketId=${activeBucketId || ""}`, { method: "DELETE" });
      fetchObjects();
    } catch {
      setError("Delete failed");
    }
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(url);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    uploadFiles(e.dataTransfer.files);
  };

  const items: BucketItem[] = [...folders, ...files];

  return (
    <div className="space-y-5">
      {/* Bucket tabs */}
      {buckets.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {buckets.map((b) => (
            <button
              key={b._id}
              onClick={() => { setActiveBucketId(b._id); setPrefix(""); }}
              className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                b._id === activeBucketId
                  ? "bg-orange-500 text-white"
                  : "bg-white border border-gray-200 text-slate-600 hover:bg-gray-50"
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Storage</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {activeBucket?.bucket || "—"} · {activeBucket?.name || "—"} · {files.length} archivos
            {folders.length > 0 && ` · ${folders.length} carpetas`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => uploadFiles(e.target.files)}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            <HiOutlineUpload className="w-4 h-4" />
            {uploading ? "Subiendo..." : "Subir archivo"}
          </button>
        </div>
      </div>

      {/* Breadcrumbs */}
      <div className="flex items-center gap-1 text-sm">
        <button
          onClick={() => setPrefix("")}
          className={`px-1.5 py-0.5 rounded text-xs font-medium transition-colors ${
            prefix === "" ? "text-indigo-600 bg-indigo-50" : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <HiOutlineFolderOpen className="w-4 h-4 inline mr-1" />
          root
        </button>
        {breadcrumbs.map((bc) => (
          <div key={bc.path} className="flex items-center gap-1">
            <HiOutlineChevronRight className="w-3 h-3 text-gray-300" />
            <button
              onClick={() => navigateTo(bc.path)}
              className={`px-1.5 py-0.5 rounded text-xs font-medium transition-colors ${
                bc.path === prefix ? "text-indigo-600 bg-indigo-50" : "text-gray-500 hover:text-gray-800"
              }`}
            >
              {bc.label}
            </button>
          </div>
        ))}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-3 text-red-600 text-sm flex items-center justify-between">
          {error}
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
            <HiOutlineX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Drop zone + file list */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`bg-white border rounded-md overflow-hidden transition-colors ${
          dragOver ? "border-indigo-400 bg-indigo-50/30" : "border-gray-200"
        }`}
      >
        {/* Table header */}
        <div className="grid grid-cols-[1fr_100px_90px_80px] px-4 py-2 border-b border-gray-100 text-[11px] text-gray-400 uppercase tracking-wide font-medium">
          <span>Nombre</span>
          <span>Tamaño</span>
          <span>Modificado</span>
          <span className="text-right">Acciones</span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-gray-300 animate-pulse text-sm">
            Cargando archivos...
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <HiOutlineFolder className="w-10 h-10 text-gray-200 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">Carpeta vacía</p>
            <p className="text-gray-300 text-xs mt-1">Arrastra archivos aquí o haz clic en &quot;Subir archivo&quot;</p>
          </div>
        ) : (
          <AnimatePresence>
            {/* Go up row */}
            {prefix && (
              <button
                onClick={goUp}
                className="w-full grid grid-cols-[1fr_100px_90px_80px] px-4 py-2.5 hover:bg-gray-50 transition-colors text-left border-b border-gray-50"
              >
                <span className="flex items-center gap-2 text-sm text-gray-500">
                  <HiOutlineFolderOpen className="w-4 h-4 text-gray-400" />
                  ..
                </span>
                <span />
                <span />
                <span />
              </button>
            )}

            {/* Folders */}
            {folders.map((folder) => (
              <motion.button
                key={folder.key}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => navigateTo(folder.key)}
                className="w-full grid grid-cols-[1fr_100px_90px_80px] px-4 py-2.5 hover:bg-gray-50 transition-colors text-left border-b border-gray-50"
              >
                <span className="flex items-center gap-2 text-sm text-slate-700 font-medium">
                  <HiOutlineFolder className="w-4 h-4 text-amber-500" />
                  {folder.name}
                </span>
                <span className="text-xs text-gray-400">—</span>
                <span className="text-xs text-gray-400">—</span>
                <span />
              </motion.button>
            ))}

            {/* Files */}
            {files.map((file) => {
              const Icon = fileIcon(file.name);
              return (
                <motion.div
                  key={file.key}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="group grid grid-cols-[1fr_100px_90px_80px] px-4 py-2.5 hover:bg-gray-50 transition-colors border-b border-gray-50 items-center"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isImage(file.name) ? "text-purple-400" : "text-gray-400"
                      }`}
                    />
                    <span className="text-sm text-slate-700 truncate">{file.name}</span>
                  </div>
                  <span className="text-xs text-gray-400 font-mono">{formatSize(file.size)}</span>
                  <span className="text-xs text-gray-400">{timeAgo(file.lastModified)}</span>
                  <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => copyUrl(file.url)}
                      className="p-1 rounded text-gray-300 hover:text-indigo-500 transition-colors"
                      title="Copiar URL"
                    >
                      {copied === file.url ? (
                        <span className="text-[10px] text-emerald-500 font-medium">✓</span>
                      ) : (
                        <HiOutlineClipboardCopy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 rounded text-gray-300 hover:text-indigo-500 transition-colors"
                      title="Abrir"
                    >
                      <HiOutlineExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={() => deleteFile(file.key)}
                      className="p-1 rounded text-gray-300 hover:text-red-500 transition-colors"
                      title="Eliminar"
                    >
                      <HiOutlineTrash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
