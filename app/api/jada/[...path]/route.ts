import { NextRequest, NextResponse } from "next/server";

const JADA_API_URL = process.env.JADA_API_URL || "http://137.184.45.94:8080";

async function proxyToJada(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const pathStr = path.join("/");
  const url = new URL(request.url);
  const target = `${JADA_API_URL}/api/v1/${pathStr}${url.search}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(target, {
      method: request.method,
      headers: { "Content-Type": "application/json" },
      body: ["GET", "HEAD"].includes(request.method)
        ? undefined
        : await request.text(),
      cache: "no-store",
      signal: controller.signal,
    });

    clearTimeout(timeout);
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    clearTimeout(timeout);
    return NextResponse.json(
      { error: "Failed to reach Jada API", detail: String(error) },
      { status: 502 }
    );
  }
}

export const GET = proxyToJada;
export const POST = proxyToJada;
export const PUT = proxyToJada;
export const DELETE = proxyToJada;
export const PATCH = proxyToJada;
