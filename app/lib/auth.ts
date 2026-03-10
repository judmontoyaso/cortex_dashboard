export async function createSessionToken(): Promise<string> {
  const secret = process.env.SESSION_SECRET || "change-me";
  const payload = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );

  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return `${payload}.${hex}`;
}
