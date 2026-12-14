import { createReadStream, openAsBlob } from "node:fs";
import { lstat, opendir } from "node:fs/promises";
import { homedir, platform } from "node:os";
import { basename, join } from "node:path";
import { createInterface } from "node:readline";
import type { Connect } from "vite";
import { day } from "./src/model.ts";
import {
  finishCursorGrokScan,
  ingestCursorGrokLine,
  mergeScanRows,
  scanner,
  sources,
  type Folder,
  type ScanRow,
} from "./src/usage.ts";

export function cursorLogsRoot(
  home = homedir(),
  env: NodeJS.ProcessEnv = process.env,
) {
  if (platform() === "win32") {
    return join(
      env.APPDATA || join(home, "AppData", "Roaming"),
      "Cursor",
      "logs",
    );
  }
  if (platform() === "darwin") {
    return join(home, "Library", "Application Support", "Cursor", "logs");
  }
  return join(home, ".config", "Cursor", "logs");
}

async function* cursorLogFiles(root: string): AsyncGenerator<string> {
  let logs: Awaited<ReturnType<typeof opendir>>;
  try {
    logs = await opendir(root);
  } catch {
    return;
  }
  for await (const entry of logs) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) yield* cursorLogFiles(path);
    else if (entry.isFile() && entry.name === "Cursor Structured Logs.log")
      yield path;
  }
}

async function scanCursorGrokLogs(
  root: string,
  id: number,
  signal: AbortSignal,
) {
  const date = day();
  const state = { count: 0, tokens: 0, lastUsed: 0, minutes: new Set<number>() };
  for await (const path of cursorLogFiles(root)) {
    signal.throwIfAborted();
    const stream = createReadStream(path, { encoding: "utf8" });
    const lines = createInterface({ input: stream, crlfDelay: Infinity });
    try {
      for await (const line of lines) {
        signal.throwIfAborted();
        ingestCursorGrokLine(line, date, state);
      }
    } finally {
      lines.close();
      stream.destroy();
    }
  }
  return finishCursorGrokScan(id, date, state);
}

function pushScan(rows: ScanRow[], row: ScanRow | null) {
  if (row && (row.count > 0 || row.tokens > 0)) rows.push(row);
}

function folder(path: string): Folder {
  return {
    name: basename(path),
    kind: "directory",
    async *values() {
      for await (const entry of await opendir(path)) {
        const full = join(path, entry.name);
        if (entry.isDirectory()) yield folder(full);
        else if (entry.isFile() && entry.name.endsWith(".jsonl")) {
          yield {
            kind: "file" as const,
            name: entry.name,
            async getFile() {
              const stat = await lstat(full);
              if (!stat.isFile()) throw new Error("Not a log");
              return {
                lastModified: stat.mtimeMs,
                size: stat.size,
                open: () => openAsBlob(full),
              };
            },
          };
        }
      }
    },
  };
}

export function localUsage(
  home = homedir(),
  env = process.env,
): Connect.NextHandleFunction {
  const readers = new Map(
    sources.map(({ id, folder: relative }) => {
      const [base, logs] = relative.split("/");
      const parent =
        (id === 12
          ? env.CLAUDE_CONFIG_DIR
          : id === 13
            ? env.CODEX_HOME
            : id === 14
              ? env.GROK_HOME
              : undefined) || join(home, base);
      const path = join(parent, logs);
      const readCli = scanner(folder(path), id);
      const cursorRoot = id === 14 ? cursorLogsRoot(home, env) : "";
      return [
        String(id),
        async (signal: AbortSignal) => {
          const parts: ScanRow[] = [];
          let cliReady = true;
          for (const dir of [parent, path]) {
            try {
              if (!(await lstat(dir)).isDirectory()) cliReady = false;
            } catch {
              cliReady = false;
            }
          }
          if (cliReady) {
            try {
              pushScan(parts, await readCli(signal));
            } catch {
              /* CLI logs optional when using Cursor in-editor */
            }
          }
          if (id === 14) {
            try {
              if ((await lstat(cursorRoot)).isDirectory())
                pushScan(parts, await scanCursorGrokLogs(cursorRoot, id, signal));
            } catch {
              /* Cursor logs may be absent on other machines */
            }
          }
          if (!parts.length) return null;
          return parts.reduce(mergeScanRows);
        },
      ] as const;
    }),
  );
  return async (req, res, next) => {
    const route = /^\/api\/forest\/usage\/(\d+)$/.exec(req.url ?? "");
    if (!route) return next();
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    const host = req.headers.host;
    const loopback = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];
    if (
      !loopback.includes(req.socket.remoteAddress ?? "") ||
      !["localhost", "127.0.0.1", "[::1]"].some(
        (h) => host === `${h}:${req.socket.localPort}`,
      ) ||
      req.method !== "POST" ||
      req.headers.origin !== `http://${host}` ||
      req.headers["x-forest-sync"] !== "1"
    ) {
      res.statusCode = 403;
      return res.end("{}");
    }
    const read = readers.get(route[1]);
    if (!read) {
      res.statusCode = 404;
      return res.end("{}");
    }
    const controller = new AbortController();
    res.on("close", () => controller.abort());
    try {
      const row = await read(controller.signal);
      res.end(JSON.stringify({ row }));
    } catch (err) {
      if (controller.signal.aborted) return;
      if ((err as NodeJS.ErrnoException).code === "ENOENT")
        return res.end('{"row":null}');
      res.statusCode = 503;
      res.end("{}");
    }
  };
}
