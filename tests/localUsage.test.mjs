import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { localUsage, cursorLogsRoot } from "../localUsage.ts";
import { day } from "../src/model.ts";

test("discovers default and configured logs and only returns daily totals", async (t) => {
  const home = await mkdtemp(join(tmpdir(), "garden-test-"));
  t.after(() => rm(home, { recursive: true, force: true }));
  const custom = join(home, "custom");
  const grokHome = join(home, "grok-custom");
  const server = createServer(
    localUsage(home, { CODEX_HOME: custom, GROK_HOME: grokHome }),
  );
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const request = (id, site = origin) =>
    fetch(`${origin}/api/garden/usage/${id}`, {
      method: "POST",
      headers: { origin: site, "X-Garden-Sync": "1" },
    });
  assert.equal((await request(12, "https://example.org")).status, 403);
  assert.deepEqual(await (await request(12)).json(), { row: null });
  const timestamp = new Date().toISOString();
  for (const [id, dir, entry] of [
    [
      12,
      join(home, ".claude", "projects", "demo"),
      { type: "assistant", message: { id: "a", usage: { input_tokens: 7 } } },
    ],
    [
      13,
      join(custom, "sessions", "2026"),
      {
        type: "event_msg",
        payload: {
          type: "token_count",
          info: {
            total_token_usage: { total_tokens: 7 },
            last_token_usage: { total_tokens: 7 },
          },
        },
      },
    ],
    [
      14,
      join(grokHome, "sessions", "encoded"),
      {
        method: "session/update",
        params: {
          sessionId: "g",
          _meta: { agentTimestampMs: Date.now(), eventId: "x" },
          update: {
            sessionUpdate: "turn_completed",
            usage: { totalTokens: 7, modelCalls: 1 },
          },
        },
      },
    ],
  ]) {
    await mkdir(dir, { recursive: true });
    const logName = id === 14 ? "updates.jsonl" : "demo.jsonl";
    await writeFile(
      join(dir, logName),
      JSON.stringify(
        id === 14 ? entry : { ...entry, timestamp, text: "not for export" },
      ),
    );
    const { row } = await (await request(id)).json();
    assert.deepEqual(row, {
      date: row.date,
      id,
      count: 1,
      tokens: 7,
      estimatedMinutes: 1,
    });
  }
});

test("Cursor Grok structured logs sync without grok CLI sessions", async (t) => {
  const home = await mkdtemp(join(tmpdir(), "garden-cursor-grok-"));
  t.after(() => rm(home, { recursive: true, force: true }));
  const logs = join(home, "Cursor", "logs", "20260101T000000");
  await mkdir(
    join(logs, "window1", "exthost", "anysphere.cursor-always-local"),
    { recursive: true },
  );
  const date = day();
  const line = `${date} 15:30:00.000 [info] ${JSON.stringify({
    message: "Setting token details for client token ring",
    metadata: {
      modelName: "grok-4.7",
      usedTokens: "1200",
      inputTokens: "1000",
      outputTokens: "200",
    },
  })}`;
  await writeFile(
    join(logs, "window1", "exthost", "anysphere.cursor-always-local", "Cursor Structured Logs.log"),
    `${line}\n`,
  );
  const server = createServer(
    localUsage(home, {
      APPDATA: home,
      GROK_HOME: join(home, "missing-grok"),
    }),
  );
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const { row } = await (
    await fetch(`${origin}/api/garden/usage/14`, {
      method: "POST",
      headers: { origin, "X-Garden-Sync": "1" },
    })
  ).json();
  assert.equal(cursorLogsRoot(home, { APPDATA: home }), join(home, "Cursor", "logs"));
  assert.deepEqual(row, {
    date: row.date,
    id: 14,
    count: 1,
    tokens: 1200,
    estimatedMinutes: 1,
  });
});
