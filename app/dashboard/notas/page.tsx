"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  HiOutlinePlus,
  HiOutlineSearch,
  HiOutlineTrash,
  HiOutlineCheck,
  HiOutlineX,
  HiOutlineTag,
  HiOutlinePencil,
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlineCalendar,
} from "react-icons/hi";

interface Note {
  _id: string;
  title: string;
  content: string;
  tags: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

const TAG_COLORS = [
  "bg-indigo-50 text-indigo-600 border-indigo-200",
  "bg-emerald-50 text-emerald-600 border-emerald-200",
  "bg-amber-50 text-amber-700 border-amber-200",
  "bg-purple-50 text-purple-600 border-purple-200",
  "bg-rose-50 text-rose-600 border-rose-200",
  "bg-cyan-50 text-cyan-600 border-cyan-200",
  "bg-orange-50 text-orange-600 border-orange-200",
  "bg-blue-50 text-blue-600 border-blue-200",
  "bg-pink-50 text-pink-600 border-pink-200",
  "bg-teal-50 text-teal-600 border-teal-200",
];

function parseTags(raw: string): string[] {
  if (!raw) return [];
  return raw.split(",").map((t) => t.trim()).filter(Boolean);
}

function tagColor(tag: string): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

function formatDate(ts: string): string {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" });
  } catch { return ts; }
}

function timeAgo(ts: string): string {
  if (!ts) return "";
  const s = (Date.now() - new Date(ts).getTime()) / 1000;
  if (s < 60) return "ahora";
  if (s < 3600) return Math.floor(s / 60) + "m";
  if (s < 86400) return Math.floor(s / 3600) + "h";
  if (s < 604800) return Math.floor(s / 86400) + "d";
  return formatDate(ts);
}

function renderContent(text: string): string {
  return text
    .replace(/^### (.+)$/gm, '<h4 class="font-semibold text-slate-700 mt-2 mb-1">$1</h4>')
    .replace(/^## (.+)$/gm, '<h3 class="font-bold text-slate-800 mt-3 mb-1 text-sm">$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold">$1</strong>')
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc text-slate-600">$1</li>')
    .replace(/^\* (.+)$/gm, '<li class="ml-4 list-disc text-slate-600">$1</li>')
    .replace(/\n{2,}/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');
}

export default function NotasPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newTags, setNewTags] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editTags, setEditTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeTag) params.set("tag", activeTag);
      if (search) params.set("q", search);
      const res = await fetch(`/api/notes?${params}`);
      if (res.ok) setNotes(await res.json());
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [activeTag, search]);

  useEffect(() => { fetchNotes(); }, [fetchNotes]);

  // Collect all unique tags across notes
  const allTags = useMemo(() => {
    const map = new Map<string, number>();
    notes.forEach((n) => parseTags(n.tags).forEach((t) => map.set(t, (map.get(t) || 0) + 1)));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [notes]);

  const createNote = async () => {
    if (!newTitle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle, content: newContent, tags: newTags }),
      });
      if (res.ok) {
        setNewTitle(""); setNewContent(""); setNewTags("");
        setShowForm(false);
        fetchNotes();
      }
    } catch { /* ignore */ }
    finally { setSaving(false); }
  };

  const updateNote = async (id: string, data: Partial<Note>) => {
    await fetch(`/api/notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    fetchNotes();
  };

  const deleteNote = async (id: string) => {
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
    setNotes((prev) => prev.filter((n) => n._id !== id));
  };

  const startEdit = (note: Note) => {
    setEditingId(note._id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditTags(note.tags);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    await updateNote(editingId, { title: editTitle, content: editContent, tags: editTags });
    setEditingId(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Notas</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {notes.length} notas · {allTags.length} tags
          </p>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setTimeout(() => titleRef.current?.focus(), 100); }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-500 text-white text-sm font-medium rounded-md hover:bg-orange-600 transition-colors"
        >
          {showForm ? <HiOutlineX className="w-4 h-4" /> : <HiOutlinePlus className="w-4 h-4" />}
          {showForm ? "Cancelar" : "Nueva nota"}
        </button>
      </div>

      {/* New note form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white border border-gray-200 rounded-lg p-5 space-y-3">
              <input
                ref={titleRef}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Título de la nota..."
                className="w-full px-0 py-1 text-base font-semibold text-slate-800 placeholder:text-gray-300 border-none focus:outline-none focus:ring-0"
              />
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Contenido... (soporta markdown básico)"
                className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm text-slate-700 placeholder:text-gray-300 focus:outline-none focus:border-orange-300 resize-none"
                rows={4}
              />
              <div className="flex items-center gap-2">
                <HiOutlineTag className="w-4 h-4 text-gray-400" />
                <input
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder="Tags separados por coma: jada, desarrollo, api..."
                  className="flex-1 px-2 py-1.5 border border-gray-200 rounded-md text-sm text-slate-600 placeholder:text-gray-300 focus:outline-none focus:border-orange-300"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowForm(false)} className="px-3 py-1.5 text-sm text-gray-400 hover:text-gray-600">Cancelar</button>
                <button
                  onClick={createNote}
                  disabled={saving || !newTitle.trim()}
                  className="px-4 py-1.5 bg-orange-500 text-white text-sm font-medium rounded-md hover:bg-orange-600 transition-colors disabled:opacity-50"
                >
                  {saving ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search + Tags */}
      <div className="space-y-3">
        {/* Search bar */}
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
          <HiOutlineSearch className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título o contenido..."
            className="flex-1 bg-transparent text-sm text-slate-700 placeholder:text-gray-300 focus:outline-none"
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-gray-400 hover:text-gray-600">
              <HiOutlineX className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tags */}
        {allTags.length > 0 && (() => {
          const MAX_VISIBLE = 8;
          const topTags = allTags.filter(([, c]) => c >= 2);
          const baseTags = topTags.length >= 3 ? topTags : allTags.slice(0, MAX_VISIBLE);
          const restTags = allTags.filter(([t]) => !baseTags.some(([bt]) => bt === t));
          const visibleTags = showAllTags ? allTags : baseTags;

          return (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setActiveTag(null)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                  !activeTag
                    ? "bg-orange-500 text-white border-orange-500"
                    : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
                }`}
              >
                Todas
              </button>
              {visibleTags.map(([tag, count]) => (
                <button
                  key={tag}
                  onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                    activeTag === tag
                      ? "bg-orange-500 text-white border-orange-500"
                      : tagColor(tag) + " border hover:opacity-80"
                  }`}
                >
                  {tag}
                  <span className={`ml-1 ${activeTag === tag ? "text-orange-200" : "opacity-50"}`}>{count}</span>
                </button>
              ))}
              {restTags.length > 0 && (
                <button
                  onClick={() => setShowAllTags(!showAllTags)}
                  className="px-2.5 py-1 rounded-full text-xs font-medium border border-dashed border-gray-300 text-gray-400 hover:text-gray-600 hover:border-gray-400 transition-colors"
                >
                  {showAllTags ? "Menos" : `+${restTags.length} más`}
                </button>
              )}
            </div>
          );
        })()}
      </div>

      {/* Notes grid */}
      {loading ? (
        <div className="text-center py-16 text-gray-300 animate-pulse text-sm">Cargando notas...</div>
      ) : notes.length === 0 ? (
        <div className="text-center py-16">
          <HiOutlineTag className="w-10 h-10 text-gray-200 mx-auto mb-2" />
          <p className="text-gray-400 text-sm">{activeTag || search ? "No se encontraron notas" : "No hay notas todavía"}</p>
          {(activeTag || search) && (
            <button onClick={() => { setActiveTag(null); setSearch(""); }} className="mt-2 text-xs text-orange-500 hover:text-orange-600">
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          <AnimatePresence>
            {notes.map((note) => {
              const tags = parseTags(note.tags);
              const isExpanded = expandedId === note._id;
              const isEditing = editingId === note._id;
              const hasLongContent = note.content.length > 200;

              return (
                <motion.div
                  key={note._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  layout
                  className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow group flex flex-col"
                >
                  {isEditing ? (
                    /* Edit mode */
                    <div className="p-4 space-y-3">
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full px-2 py-1 text-sm font-semibold text-slate-800 border border-gray-200 rounded focus:outline-none focus:border-orange-300"
                        autoFocus
                      />
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full px-2 py-1 text-xs text-slate-600 border border-gray-200 rounded focus:outline-none focus:border-orange-300 resize-none"
                        rows={6}
                      />
                      <div className="flex items-center gap-1.5">
                        <HiOutlineTag className="w-3 h-3 text-gray-400" />
                        <input
                          value={editTags}
                          onChange={(e) => setEditTags(e.target.value)}
                          className="flex-1 px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:border-orange-300"
                          placeholder="tags separados por coma"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 justify-end">
                        <button onClick={saveEdit} className="px-3 py-1 bg-orange-500 text-white text-[11px] font-medium rounded hover:bg-orange-600 flex items-center gap-1">
                          <HiOutlineCheck className="w-3 h-3" /> Guardar
                        </button>
                        <button onClick={() => setEditingId(null)} className="px-2 py-1 text-gray-400 text-[11px] hover:text-gray-600">
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Card header */}
                      <div className="px-4 pt-4 pb-2">
                        <h3 className="text-sm font-semibold text-slate-800 leading-snug line-clamp-2">
                          {note.title || "Sin título"}
                        </h3>
                        <div className="flex items-center gap-2 mt-1.5">
                          <HiOutlineCalendar className="w-3 h-3 text-gray-300" />
                          <span className="text-[10px] text-gray-400">{timeAgo(note.created_at || note.updated_at)}</span>
                        </div>
                      </div>

                      {/* Content */}
                      {note.content && (
                        <div className="px-4 pb-2 flex-1">
                          <div
                            className={`text-xs text-slate-500 leading-relaxed prose-sm ${!isExpanded && hasLongContent ? "line-clamp-4" : ""}`}
                            dangerouslySetInnerHTML={{ __html: renderContent(isExpanded ? note.content : note.content.slice(0, 300)) }}
                          />
                          {hasLongContent && (
                            <button
                              onClick={() => setExpandedId(isExpanded ? null : note._id)}
                              className="flex items-center gap-0.5 mt-1 text-[11px] text-orange-500 hover:text-orange-600 font-medium"
                            >
                              {isExpanded ? <><HiOutlineChevronUp className="w-3 h-3" /> Menos</> : <><HiOutlineChevronDown className="w-3 h-3" /> Más</>}
                            </button>
                          )}
                        </div>
                      )}

                      {/* Tags */}
                      {tags.length > 0 && (
                        <div className="px-4 pb-3 flex flex-wrap gap-1">
                          {tags.map((t) => (
                            <button
                              key={t}
                              onClick={() => setActiveTag(activeTag === t ? null : t)}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-medium border transition-colors ${
                                activeTag === t
                                  ? "bg-orange-500 text-white border-orange-500"
                                  : tagColor(t) + " border hover:opacity-75"
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Actions — hover */}
                      <div className="px-4 py-2 border-t border-gray-100 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-[10px] text-gray-300">{formatDate(note.created_at)}</span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => startEdit(note)}
                            className="p-1 rounded text-gray-400 hover:text-orange-500 hover:bg-orange-50 transition-colors"
                          >
                            <HiOutlinePencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => deleteNote(note._id)}
                            className="p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          >
                            <HiOutlineTrash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
