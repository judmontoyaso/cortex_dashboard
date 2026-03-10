import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

const COLLECTION = "storage_buckets";

// GET /api/buckets — list all bucket configs
export async function GET() {
  const db = await getDb();
  let buckets = await db.collection(COLLECTION).find().sort({ createdAt: 1 }).toArray();

  // Seed from env if empty
  if (buckets.length === 0 && process.env.SUPABASE_S3_ENDPOINT) {
    const seed = {
      name: "Supabase — jada_filestorage",
      endpoint: process.env.SUPABASE_S3_ENDPOINT,
      region: process.env.SUPABASE_S3_REGION || "us-east-1",
      accessKey: process.env.SUPABASE_S3_ACCESS_KEY || "",
      secretKey: process.env.SUPABASE_S3_SECRET_KEY || "",
      bucket: process.env.SUPABASE_BUCKET || "jada_filestorage",
      publicUrl: process.env.SUPABASE_PUBLIC_URL || "",
      forcePathStyle: true,
      createdAt: new Date().toISOString(),
    };
    await db.collection(COLLECTION).insertOne(seed);
    buckets = await db.collection(COLLECTION).find().sort({ createdAt: 1 }).toArray();
  }

  // Don't expose secrets to the client
  return NextResponse.json(
    buckets.map((b) => ({
      _id: b._id.toString(),
      name: b.name,
      endpoint: b.endpoint,
      region: b.region,
      bucket: b.bucket,
      publicUrl: b.publicUrl,
      forcePathStyle: b.forcePathStyle ?? true,
      createdAt: b.createdAt,
    }))
  );
}

// POST /api/buckets — create new bucket config
export async function POST(request: NextRequest) {
  const body = await request.json();
  if (!body.endpoint || !body.bucket || !body.accessKey || !body.secretKey) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  const db = await getDb();
  const doc = {
    name: body.name || body.bucket,
    endpoint: body.endpoint,
    region: body.region || "us-east-1",
    accessKey: body.accessKey,
    secretKey: body.secretKey,
    bucket: body.bucket,
    publicUrl: body.publicUrl || "",
    forcePathStyle: body.forcePathStyle ?? true,
    createdAt: new Date().toISOString(),
  };
  const result = await db.collection(COLLECTION).insertOne(doc);
  return NextResponse.json({ _id: result.insertedId.toString(), name: doc.name, endpoint: doc.endpoint, region: doc.region, bucket: doc.bucket, publicUrl: doc.publicUrl, forcePathStyle: doc.forcePathStyle, createdAt: doc.createdAt }, { status: 201 });
}

// PUT /api/buckets?id=xxx — update bucket config
export async function PUT(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const body = await request.json();
  const db = await getDb();
  const update: Record<string, unknown> = {};
  for (const key of ["name", "endpoint", "region", "accessKey", "secretKey", "bucket", "publicUrl", "forcePathStyle"]) {
    if (body[key] !== undefined) update[key] = body[key];
  }
  await db.collection(COLLECTION).updateOne({ _id: new ObjectId(id) }, { $set: update });
  const doc = await db.collection(COLLECTION).findOne({ _id: new ObjectId(id) });
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ _id: doc._id.toString(), name: doc.name, endpoint: doc.endpoint, region: doc.region, bucket: doc.bucket, publicUrl: doc.publicUrl, forcePathStyle: doc.forcePathStyle, createdAt: doc.createdAt });
}

// DELETE /api/buckets?id=xxx
export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = await getDb();
  await db.collection(COLLECTION).deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ ok: true });
}
