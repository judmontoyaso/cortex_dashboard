import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

// GET /api/notes  — list all, optional ?tag=&q=
export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const col = db.collection("notes");

    const { searchParams } = new URL(req.url);
    const tag = searchParams.get("tag");
    const q = searchParams.get("q");

    const filter: Record<string, unknown> = {};
    if (tag) filter.tags = { $regex: tag, $options: "i" };
    if (q) filter.$or = [
      { title: { $regex: q, $options: "i" } },
      { content: { $regex: q, $options: "i" } },
    ];

    const notes = await col.find(filter).sort({ created_at: -1 }).limit(200).toArray();
    return NextResponse.json(notes);
  } catch {
    return NextResponse.json({ error: "DB connection failed" }, { status: 500 });
  }
}

// POST /api/notes  — create a note
export async function POST(req: NextRequest) {
  try {
    const db = await getDb();
    const col = db.collection("notes");
    const body = await req.json();

    const now = new Date().toISOString();
    const note = {
      title: String(body.title || "").slice(0, 200),
      content: String(body.content || "").slice(0, 10000),
      tags: String(body.tags || ""),
      user_id: String(body.user_id || ""),
      created_at: now,
      updated_at: now,
    };

    const result = await col.insertOne(note);
    return NextResponse.json({ _id: result.insertedId, ...note }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create note" }, { status: 500 });
  }
}
