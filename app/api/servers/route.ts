import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

const COLLECTION = "servers";

const DEFAULT_SERVER = {
  name: "VPS Principal",
  vps: { ip: "137.184.45.94", provider: "DigitalOcean", os: "Ubuntu" },
  services: [
    { id: "nginx", name: "Nginx", icon: "globe", ports: [":80", ":443"], description: "Proxy inverso — api.juanmontoya.me, matrix.juanmontoya.me", publicUrl: "https://api.juanmontoya.me", internal: false },
    { id: "jada", name: "Jada AI Agent", icon: "robot", ports: [":8080", ":8899"], description: "Dashboard API (FastAPI) + Webhook Server", publicUrl: "http://137.184.45.94:8080", internal: false },
    { id: "synapse", name: "Matrix Synapse", icon: "server", ports: ["127.0.0.1:8008"], description: "Servidor de chat Matrix — acceso vía Nginx", publicUrl: "https://matrix.juanmontoya.me", internal: true },
    { id: "postgres", name: "PostgreSQL", icon: "database", ports: ["127.0.0.1:5432"], description: "BD principal — historial de chat y sesiones Synapse", publicUrl: "", internal: true },
    { id: "uvicorn", name: "API Externa (Uvicorn)", icon: "globe", ports: [":8001"], description: "Backend FastAPI independiente — api.juanmontoya.me", publicUrl: "http://137.184.45.94:8001", internal: false },
  ],
  firewallPorts: ["22 (SSH)", "80 (HTTP)", "443 (HTTPS)", "8000", "8001", "8080 (Jada API)", "8899 (Webhook)"],
  networkRoutes: [
    { id: "r1", color: "emerald", label: "matrix.juanmontoya.me", description: "Nginx (:443) → Synapse (localhost:8008)" },
    { id: "r2", color: "blue", label: "api.juanmontoya.me", description: "Nginx (:443) → Uvicorn (localhost:8001)" },
    { id: "r3", color: "indigo", label: "Jada Dashboard", description: ":8080 (FastAPI directo)" },
    { id: "r4", color: "amber", label: "Webhook", description: ":8899 (n8n / integraciones)" },
    { id: "r5", color: "red", label: "PostgreSQL + SQLite", description: "Solo localhost, invisible desde internet" },
  ],
  createdAt: new Date().toISOString(),
};

// GET /api/servers — list all servers
export async function GET() {
  const db = await getDb();
  let servers = await db.collection(COLLECTION).find().sort({ createdAt: 1 }).toArray();

  // Migrate: if old single-doc exists, convert it
  if (servers.length === 0) {
    const old = await db.collection("server_config").findOne({ _id: "infra_main" as unknown as ObjectId });
    if (old) {
      const migrated = { name: "VPS Principal", vps: old.vps, services: old.services, firewallPorts: old.firewallPorts, networkRoutes: old.networkRoutes, createdAt: new Date().toISOString() };
      await db.collection(COLLECTION).insertOne(migrated);
      servers = await db.collection(COLLECTION).find().sort({ createdAt: 1 }).toArray();
    } else {
      await db.collection(COLLECTION).insertOne(DEFAULT_SERVER);
      servers = await db.collection(COLLECTION).find().sort({ createdAt: 1 }).toArray();
    }
  }

  return NextResponse.json(servers.map((s) => ({ ...s, _id: s._id.toString() })));
}

// POST /api/servers — create new server
export async function POST(request: NextRequest) {
  const body = await request.json();
  const db = await getDb();
  const doc = {
    name: body.name || "Nuevo servidor",
    vps: body.vps || { ip: "", provider: "", os: "" },
    services: body.services || [],
    firewallPorts: body.firewallPorts || [],
    networkRoutes: body.networkRoutes || [],
    createdAt: new Date().toISOString(),
  };
  const result = await db.collection(COLLECTION).insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId.toString() }, { status: 201 });
}

// PUT /api/servers?id=xxx — update a server
export async function PUT(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const body = await request.json();
  const db = await getDb();

  const update: Record<string, unknown> = {};
  if (body.name !== undefined) update.name = body.name;
  if (body.vps) update.vps = body.vps;
  if (body.services) update.services = body.services;
  if (body.firewallPorts) update.firewallPorts = body.firewallPorts;
  if (body.networkRoutes) update.networkRoutes = body.networkRoutes;

  await db.collection(COLLECTION).updateOne({ _id: new ObjectId(id) }, { $set: update });
  const doc = await db.collection(COLLECTION).findOne({ _id: new ObjectId(id) });
  return NextResponse.json(doc ? { ...doc, _id: doc._id.toString() } : null);
}

// DELETE /api/servers?id=xxx — delete a server
export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = await getDb();
  await db.collection(COLLECTION).deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ ok: true });
}
