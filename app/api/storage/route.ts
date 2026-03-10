import { NextRequest, NextResponse } from "next/server";
import {
  ListObjectsV2Command,
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getDb } from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";
import { s3 as defaultS3, BUCKET as defaultBucket, PUBLIC_URL as defaultPublicUrl } from "@/app/lib/s3";

async function getS3ForBucket(bucketId?: string | null) {
  if (!bucketId) return { client: defaultS3, bucket: defaultBucket, publicUrl: defaultPublicUrl };

  const db = await getDb();
  const doc = await db.collection("storage_buckets").findOne({ _id: new ObjectId(bucketId) });
  if (!doc) return { client: defaultS3, bucket: defaultBucket, publicUrl: defaultPublicUrl };

  const client = new S3Client({
    region: doc.region || "us-east-1",
    endpoint: doc.endpoint,
    credentials: { accessKeyId: doc.accessKey, secretAccessKey: doc.secretKey },
    forcePathStyle: doc.forcePathStyle ?? true,
  });
  return { client, bucket: doc.bucket as string, publicUrl: (doc.publicUrl || "") as string };
}

// GET /api/storage?prefix=&max=100&bucketId=xxx — list objects
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const { client, bucket, publicUrl } = await getS3ForBucket(searchParams.get("bucketId"));
    const prefix = searchParams.get("prefix") || "";
    const delimiter = searchParams.get("flat") === "true" ? undefined : "/";
    const max = Math.min(Number(searchParams.get("max") || 200), 1000);

    const cmd = new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
      Delimiter: delimiter,
      MaxKeys: max,
    });

    const res = await client.send(cmd);

    const folders = (res.CommonPrefixes || []).map((p) => ({
      key: p.Prefix!,
      name: p.Prefix!.replace(prefix, "").replace(/\/$/, ""),
      type: "folder" as const,
    }));

    const files = (res.Contents || [])
      .filter((o) => o.Key !== prefix)
      .map((o) => ({
        key: o.Key!,
        name: o.Key!.replace(prefix, ""),
        size: o.Size || 0,
        lastModified: o.LastModified?.toISOString() || "",
        type: "file" as const,
        url: `${publicUrl}/${bucket}/${o.Key}`,
      }));

    return NextResponse.json({ folders, files, prefix });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "S3 error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST /api/storage — upload file (multipart/form-data)
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const prefix = (formData.get("prefix") as string) || "";
    const bucketId = (formData.get("bucketId") as string) || null;

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

    const { client, bucket, publicUrl } = await getS3ForBucket(bucketId);
    const key = prefix + file.name;
    const buffer = Buffer.from(await file.arrayBuffer());

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: file.type || "application/octet-stream",
      })
    );

    return NextResponse.json({
      key,
      url: `${publicUrl}/${bucket}/${key}`,
    }, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// DELETE /api/storage?key=path/to/file&bucketId=xxx
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const key = searchParams.get("key");
    if (!key) return NextResponse.json({ error: "Missing key" }, { status: 400 });

    const { client, bucket } = await getS3ForBucket(searchParams.get("bucketId"));
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Delete failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
