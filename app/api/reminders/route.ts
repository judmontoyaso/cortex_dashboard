import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

const COLLECTION = "reminders";

// GET /api/reminders — list all reminders, newest first
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status"); // "pending" | "done" | null (all)
  const limit = Math.min(Number(searchParams.get("limit") || 100), 500);

  const db = await getDb();
  const filter: Record<string, unknown> = {};
  if (status === "pending") filter.done = false;
  else if (status === "done") filter.done = true;

  const docs = await db
    .collection(COLLECTION)
    .find(filter)
    .sort({ fire_at: -1 })
    .limit(limit)
    .toArray();

  return NextResponse.json(
    docs.map((d) => ({
      _id: d._id.toString(),
      message: d.message,
      room_id: d.room_id,
      user_id: d.user_id,
      delay_seconds: d.delay_seconds,
      fire_at: d.fire_at,
      created_at: d.created_at,
      done: d.done,
    }))
  );
}

// POST /api/reminders — create a new reminder
export async function POST(request: NextRequest) {
  const body = await request.json();
  if (!body.message) return NextResponse.json({ error: "Missing message" }, { status: 400 });

  const db = await getDb();
  const now = new Date();
  const delaySec = body.delay_seconds || 0;
  const fireAt = body.fire_at || new Date(now.getTime() + delaySec * 1000).toISOString();

  const doc = {
    message: body.message,
    room_id: body.room_id || "",
    user_id: body.user_id || "",
    delay_seconds: delaySec,
    fire_at: fireAt,
    created_at: now.toISOString(),
    done: false,
  };

  const result = await db.collection(COLLECTION).insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId.toString() }, { status: 201 });
}

// PATCH /api/reminders?id=xxx — toggle done status
export async function PATCH(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const body = await request.json();
  const db = await getDb();

  const update: Record<string, unknown> = {};
  if (body.done !== undefined) update.done = body.done;
  if (body.message !== undefined) update.message = body.message;
  if (body.fire_at !== undefined) update.fire_at = body.fire_at;

  await db.collection(COLLECTION).updateOne({ _id: new ObjectId(id) }, { $set: update });
  const doc = await db.collection(COLLECTION).findOne({ _id: new ObjectId(id) });
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    _id: doc._id.toString(),
    message: doc.message,
    room_id: doc.room_id,
    user_id: doc.user_id,
    delay_seconds: doc.delay_seconds,
    fire_at: doc.fire_at,
    created_at: doc.created_at,
    done: doc.done,
  });
}

// DELETE /api/reminders?id=xxx
export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = await getDb();
  await db.collection(COLLECTION).deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ ok: true });
}
