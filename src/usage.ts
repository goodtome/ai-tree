import { day, type Entry } from "./model.ts";

export const sources = [
  { id: 12, folder: ".claude/projects" },
  { id: 13, folder: ".codex/sessions" },
  {
    id: 14,
    folder: ".grok/sessions",
    file: "updates.jsonl",
    also: "Cursor 内 Grok 模型日志",
  },
];
export const automatic = (id: number) => sources.some((s) => s.id === id);
export type ScanRow = {
  id: number;
  date: string;
  count: number;
  tokens: number;
  estimatedMinutes: number;
};
export function mergeScanRows(a: ScanRow, b: ScanRow): ScanRow {
  return {
    id: a.id,
    date: a.date,
    count: a.count + b.count,
    tokens: a.tokens + b.tokens,
    estimatedMinutes: Math.max(a.estimatedMinutes, b.estimatedMinutes),
  };
}
const CURSOR_GROK_RING = "Setting token details for client token ring";
function numberField(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0)
    return Math.round(value);
  if (typeof value === "string" && value.trim()) {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) return Math.round(n);
  }
  return 0;
}
export function grokUsageTotal(usage: Record<string, unknown>) {
  const total =
    numberField(usage.totalTokens) || numberField(usage.total_tokens);
  if (total) return total;
  const add = (...keys: string[]) =>
    keys.reduce((sum, key) => sum + tokens(usage[key]), 0);
  return (
    add("inputTokens", "outputTokens", "cacheCreationTokens", "cachedReadTokens") ||
    add(
      "input_tokens",
      "output_tokens",
      "cache_creation_tokens",
      "cached_read_tokens",
    )
  );
}
export function grokModelCalls(usage: Record<string, unknown>) {
  return Math.max(
    1,
    tokens(usage.modelCalls) || tokens(usage.model_calls) || 1,
  );
}
type CursorGrokState = {
  count: number;
  tokens: number;
  lastUsed: number;
  minutes: Set<number>;
};
export function ingestCursorGrokLine(
  line: string,
  date: string,
  state: CursorGrokState,
) {
  const header = line.match(
    /^(\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2}):\d{2}\.\d+ \[[^\]]+\] (.+)$/,
  );
  if (!header || header[1] !== date) return;
  let row: { message?: string; metadata?: Record<string, unknown> };
  try {
    row = JSON.parse(header[4]);
  } catch {
    return;
  }
  if (row.message !== CURSOR_GROK_RING) return;
  const meta = row.metadata;
  if (!meta || typeof meta !== "object") return;
  const model = meta.modelName;
  if (typeof model !== "string" || !/^grok/i.test(model)) return;
  state.count += 1;
  const used = numberField(meta.usedTokens);
  if (used < state.lastUsed) state.lastUsed = 0;
  if (used > state.lastUsed) state.tokens += used - state.lastUsed;
  else
    state.tokens +=
      numberField(meta.inputTokens) + numberField(meta.outputTokens);
  state.lastUsed = used;
  const when = new Date(
    `${header[1]}T${header[2].padStart(2, "0")}:${header[3].padStart(2, "0")}:00`,
  );
  if (Number.isFinite(when.valueOf()))
    state.minutes.add(Math.floor(when.getTime() / 60000));
}
export function finishCursorGrokScan(
  id: number,
  date: string,
  state: CursorGrokState,
): ScanRow | null {
  if (!state.count) return null;
  return {
    id,
    date,
    count: state.count,
    tokens: state.tokens,
    estimatedMinutes: Math.min(state.minutes.size, 1440),
  };
}
type Events = Map<string, number>;
export type Folder = {
  name: string;
  kind: "directory";
  values(): AsyncIterable<
    | Folder
    | {
        kind: "file";
        name: string;
        getFile(): Promise<{
          lastModified: number;
          size: number;
          open(): Promise<Blob>;
        }>;
      }
  >;
};

function tokens(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0
    ? value
    : 0;
}

type GrokStats = { requests: number };

export async function readUsage(
  file: Blob,
  id: number,
  date: string,
  active?: Set<number>,
  grok?: GrokStats,
) {
  const events: Events = new Map();
  const reader = file.stream().getReader();
  const decoder = new TextDecoder();
  let pending = "",
    previous = 0,
    session = "";
  function addEvent(key: string, n: number, timestamp: Date) {
    if (!n) return;
    if (!events.has(key)) active?.add(Math.floor(timestamp.getTime() / 60000));
    events.set(key, Math.max(n, events.get(key) ?? 0));
  }
  function grokTime(row: Record<string, unknown>) {
    const params = row.params as Record<string, unknown> | undefined;
    const meta =
      (params?._meta as Record<string, unknown> | undefined) ??
      (row._meta as Record<string, unknown> | undefined);
    const ms = meta?.agentTimestampMs;
    if (typeof ms === "number" && Number.isFinite(ms)) return new Date(ms);
    if (typeof row.timestamp === "string") return new Date(row.timestamp);
    return null;
  }
  function parse(line: string) {
    if (id === 14) {
      if (!line.includes("turn_completed")) return;
    } else if (
      !line.includes(id === 12 ? '"usage"' : '"token_count"') &&
      !line.includes('"session_meta"')
    )
      return;
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      return;
    }
    if (id === 14) {
      const update = row?.params?.update;
      if (update?.sessionUpdate !== "turn_completed") return;
      const usage = update?.usage;
      if (!usage || typeof usage !== "object") return;
      const timestamp = grokTime(row);
      if (!timestamp || !Number.isFinite(timestamp.valueOf())) return;
      if (day(0, timestamp) !== date) return;
      const u = usage as Record<string, unknown>;
      const n = grokUsageTotal(u);
      const calls = grokModelCalls(u);
      const sid = row?.params?.sessionId ?? "";
      const eid =
        row?.params?._meta?.eventId ??
        row?._meta?.eventId ??
        `${row.timestamp ?? timestamp.toISOString()}`;
      addEvent(`${sid}:${eid}`, n, timestamp);
      if (grok) grok.requests += calls;
      return;
    }
    if (id === 13 && row?.type === "session_meta") {
      session = row.payload?.id ?? "";
      return;
    }
    if (typeof row?.timestamp !== "string") return;
    const timestamp = new Date(row.timestamp);
    if (!Number.isFinite(timestamp.valueOf())) return;
    if (id === 12) {
      const msg = row.message,
        u = msg?.usage;
      if (
        day(0, timestamp) !== date ||
        row.type !== "assistant" ||
        !u ||
        !msg.id
      )
        return;
      const n =
        tokens(u.input_tokens) +
        tokens(u.output_tokens) +
        tokens(u.cache_read_input_tokens) +
        tokens(u.cache_creation_input_tokens);
      const key = `${msg.id}:${row.requestId ?? ""}`;
      addEvent(key, n, timestamp);
    } else {
      const p = row.payload;
      if (row.type !== "event_msg" || p?.type !== "token_count") return;
      const total = tokens(p.info?.total_token_usage?.total_tokens);
      if (!total || total === previous) return;
      const n =
        tokens(p.info?.last_token_usage?.total_tokens) ||
        (previous > 0 && total > previous ? total - previous : 0);
      previous = total;
      if (day(0, timestamp) === date)
        addEvent(`${session}:${row.timestamp}:${total}`, n, timestamp);
    }
  }
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    const lines = (pending + decoder.decode(value, { stream: true })).split(
      "\n",
    );
    pending = lines.pop()!;
    for (const line of lines) parse(line);
  }
  pending += decoder.decode();
  if (pending) parse(pending);
  return events;
}

// Bridge short pauses only within one log. Union the resulting minutes across
// logs so parallel sessions of the same client never multiply the time.
function includeActivity(active: Set<number>, total: Set<number>) {
  let last = -Infinity;
  for (const minute of [...active].sort((a, b) => a - b)) {
    if (minute - last <= 5) {
      for (let m = last + 1; m < minute; m++) total.add(m);
    }
    total.add(minute);
    last = minute;
  }
}

export function scanner(root: Folder, id: number) {
  let cache = new Map<
    string,
    {
      stamp: string;
      events: Events;
      active: Set<number>;
      grokRequests?: number;
    }
  >();
  return async (signal: AbortSignal) => {
    const date = day();
    const midnight = new Date(date + "T00:00").valueOf();
    const spec = sources.find((s) => s.id === id);
    const all: Events = new Map();
    const minutes = new Set<number>();
    let grokRequests = 0;
    const next: typeof cache = new Map();
    async function walk(dir: Folder, prefix: string) {
      for await (const handle of dir.values()) {
        signal.throwIfAborted();
        const path = prefix + handle.name;
        if (handle.kind === "directory") {
          await walk(handle, path + "/");
        } else if (handle.name.endsWith(".jsonl")) {
          if (spec?.file && handle.name !== spec.file) continue;
          const file = await handle.getFile();
          if (file.lastModified < midnight) continue;
          const stamp = `${date}:${file.lastModified}:${file.size}`;
          let saved = cache.get(path);
          if (saved?.stamp !== stamp) {
            const active = new Set<number>();
            const grok = id === 14 ? { requests: 0 } : undefined;
            const events = await readUsage(
              await file.open(),
              id,
              date,
              active,
              grok,
            );
            saved = {
              stamp,
              events,
              active,
              grokRequests: grok?.requests,
            };
          }
          if (id === 14) {
            grokRequests += saved.grokRequests ?? saved.events.size;
          }
          next.set(path, saved);
          includeActivity(saved.active, minutes);
          for (const [key, n] of saved.events)
            all.set(key, Math.max(n, all.get(key) ?? 0));
        }
      }
    }
    await walk(root, "");
    cache = next;
    return {
      id,
      date,
      count: id === 14 ? grokRequests || all.size : all.size,
      estimatedMinutes: Math.min(minutes.size, 1440),
      tokens: [...all.values()].reduce((a, b) => a + b, 0),
    };
  };
}

export function mergeUsage(
  entries: Entry[],
  row: Pick<Entry, "date" | "id" | "count" | "tokens" | "estimatedMinutes">,
) {
  if (!row.count) return entries;
  const old = entries.find((e) => e.id === row.id && e.date === row.date);
  if (!old) return [...entries, { ...row, depth: 1, cost: 0, note: "" }];
  const estimatedMinutes = Math.max(
    row.estimatedMinutes ?? 0,
    old.estimatedMinutes ?? 0,
  );
  if (
    old.count >= row.count &&
    old.tokens >= row.tokens &&
    estimatedMinutes === (old.estimatedMinutes ?? 0)
  )
    return entries;
  return entries.map((e) =>
    e === old
      ? {
          ...old,
          estimatedMinutes,
          count: Math.max(row.count, old.count),
          tokens: Math.max(row.tokens, old.tokens),
        }
      : e,
  );
}
