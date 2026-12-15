import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export interface WatchSubscription {
  id: string;
  chatId: string;
  targetType: "hyperliquid" | "asset";
  target: string; // 0x address or asset symbol
  label: string;
  createdAt: string;
  lastCheckedAt: string | null;
  lastDigest: {
    invalidatedThesisIds: number[];
    staleThesisIds: number[];
    crowdFadeAssets: string[];
    silentExitCount: number;
  } | null;
}

interface LocalDbSchema {
  xrays: Record<string, { id: string; createdAt: string; payload: unknown }>;
  watches: Record<string, WatchSubscription>;
}

const LOCAL_DB_PATH = path.resolve(process.cwd(), "data", "crux-store.json");

function isKvConfigured(): boolean {
  return Boolean(
    process.env.KV_REST_API_URL?.trim() && process.env.KV_REST_API_TOKEN?.trim()
  );
}

async function kvRequest<T>(command: unknown[]): Promise<T | null> {
  const url = process.env.KV_REST_API_URL!.replace(/\/+$/, "");
  const token = process.env.KV_REST_API_TOKEN!;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { result?: T };
  return body.result ?? null;
}

function readLocalDb(): LocalDbSchema {
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
      return {
        xrays: parsed.xrays ?? {},
        watches: parsed.watches ?? {},
      };
    }
  } catch {
    // Ignore corrupted local file and recreate cleanly
  }
  return { xrays: {}, watches: {} };
}

function writeLocalDb(db: LocalDbSchema) {
  try {
    fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // In read-only serverless environments without KV, rely on memory cache
  }
}

const memoryXrays = new Map<string, { id: string; createdAt: string; payload: unknown }>();
const memoryWatches = new Map<string, WatchSubscription>();

export function generateShortId(): string {
  return crypto.randomBytes(5).toString("hex");
}

export async function saveXraySnapshot<T>(payload: T): Promise<{ id: string; createdAt: string }> {
  const id = generateShortId();
  const createdAt = new Date().toISOString();
  const record = { id, createdAt, payload };

  memoryXrays.set(id, record);

  if (isKvConfigured()) {
    await kvRequest([
      "SET",
      `crux:xray:${id}`,
      JSON.stringify(record),
      "EX",
      60 * 60 * 24 * 30,
    ]);
  } else {
    const db = readLocalDb();
    db.xrays[id] = record;
    writeLocalDb(db);
  }

  return { id, createdAt };
}

export async function getXraySnapshot<T>(
  id: string
): Promise<{ id: string; createdAt: string; payload: T } | null> {
  const cleanId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleanId) return null;

  const mem = memoryXrays.get(cleanId);
  if (mem) return mem as { id: string; createdAt: string; payload: T };

  if (isKvConfigured()) {
    const raw = await kvRequest<string>(["GET", `crux:xray:${cleanId}`]);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as { id: string; createdAt: string; payload: T };
      memoryXrays.set(cleanId, parsed);
      return parsed;
    } catch {
      return null;
    }
  }

  const db = readLocalDb();
  const found = db.xrays[cleanId];
  if (!found) return null;
  memoryXrays.set(cleanId, found);
  return found as { id: string; createdAt: string; payload: T };
}

export async function upsertWatch(sub: WatchSubscription): Promise<WatchSubscription> {
  memoryWatches.set(sub.id, sub);

  if (isKvConfigured()) {
    await kvRequest(["HSET", "crux:watches", sub.id, JSON.stringify(sub)]);
  } else {
    const db = readLocalDb();
    db.watches[sub.id] = sub;
    writeLocalDb(db);
  }
  return sub;
}

export async function removeWatchesForChat(
  chatId: string,
  targetFilter?: string
): Promise<number> {
  const all = await listAllWatches();
  const toDelete = all.filter(
    (w) =>
      w.chatId === chatId &&
      (!targetFilter ||
        w.target.toLowerCase() === targetFilter.trim().toLowerCase())
  );

  for (const w of toDelete) {
    memoryWatches.delete(w.id);
    if (isKvConfigured()) {
      await kvRequest(["HDEL", "crux:watches", w.id]);
    }
  }

  if (!isKvConfigured() && toDelete.length > 0) {
    const db = readLocalDb();
    for (const w of toDelete) delete db.watches[w.id];
    writeLocalDb(db);
  }

  return toDelete.length;
}

export async function listAllWatches(): Promise<WatchSubscription[]> {
  if (isKvConfigured()) {
    const raw = await kvRequest<string[]>(["HVALS", "crux:watches"]);
    if (!Array.isArray(raw)) return Array.from(memoryWatches.values());
    const out: WatchSubscription[] = [];
    for (const item of raw) {
      try {
        out.push(JSON.parse(item) as WatchSubscription);
      } catch {
        // skip invalid entry
      }
    }
    return out;
  }

  const db = readLocalDb();
  for (const [k, v] of Object.entries(db.watches)) {
    memoryWatches.set(k, v);
  }
  return Array.from(memoryWatches.values());
}
