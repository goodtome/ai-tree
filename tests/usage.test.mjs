import test from "node:test";
import assert from "node:assert/strict";
import {
  readUsage,
  mergeUsage,
  scanner,
  ingestCursorGrokLine,
  finishCursorGrokScan,
} from "../src/usage.ts";
import { day } from "../src/model.ts";

const timestamp = new Date().toISOString();
const claude = (output_tokens) =>
  JSON.stringify({
    timestamp,
    type: "assistant",
    requestId: "req",
    message: {
      id: "m",
      usage: {
        input_tokens: 10,
        output_tokens,
        cache_read_input_tokens: 5,
        cache_creation_input_tokens: 2,
      },
    },
  });
test("Claude stream fragments count once, ignore incomplete lines and other dates", async () => {
  const file = new Blob([
    [
      claude(1),
      claude(4),
      "{",
      claude(500).replace(timestamp, "2000-01-01"),
    ].join("\n"),
  ]);
  assert.deepEqual([...(await readUsage(file, 12, day()))], [["m:req", 21]]);
});
const grokTurn = (ms, { modelCalls = 2, totalTokens = 77, eventId } = {}) =>
  JSON.stringify({
    method: "session/update",
    params: {
      sessionId: "s1",
      _meta: { agentTimestampMs: ms, eventId: eventId ?? `e-${ms}` },
      update: {
        sessionUpdate: "turn_completed",
        usage: { totalTokens, modelCalls, inputTokens: 50, outputTokens: 27 },
      },
    },
  });
test("Cursor Grok ring logs count requests and token deltas", () => {
  const date = day();
  const state = { count: 0, tokens: 0, lastUsed: 0, minutes: new Set() };
  const ring = (used, input, output) =>
    `${date} 12:01:00.000 [info] ${JSON.stringify({
      message: "Setting token details for client token ring",
      metadata: {
        modelName: "grok-4.7",
        usedTokens: String(used),
        inputTokens: String(input),
        outputTokens: String(output),
      },
    })}`;
  ingestCursorGrokLine(ring(1000, 900, 100), date, state);
  ingestCursorGrokLine(
    ring(1500, 1200, 300).replace("12:01:00", "12:06:00"),
    date,
    state,
  );
  ingestCursorGrokLine(
    `${date} 12:02:00.000 [info] ${JSON.stringify({
      message: "Setting token details for client token ring",
      metadata: { modelName: "gpt-5", usedTokens: "999" },
    })}`,
    date,
    state,
  );
  const row = finishCursorGrokScan(14, date, state);
  assert.equal(row.count, 2);
  assert.equal(row.tokens, 1500);
  assert.equal(row.estimatedMinutes, 2);
});
test("Grok Build counts turn_completed usage and model calls", async () => {
  const noon = new Date(day() + "T12:00:00").valueOf();
  const file = new Blob([
  [
    grokTurn(noon),
    grokTurn(noon + 60_000, { modelCalls: 3, totalTokens: 10 }),
    JSON.stringify({ params: { update: { sessionUpdate: "other" } } }),
    grokTurn(new Date("2000-01-01").valueOf()),
  ].join("\n"),
  ]);
  const grok = { requests: 0 };
  const events = await readUsage(file, 14, day(), undefined, grok);
  assert.equal(grok.requests, 5);
  assert.equal([...events.values()].reduce((a, b) => a + b, 0), 87);
  assert.equal(events.size, 2);
});
test("Grok Build scanner only reads updates.jsonl", async () => {
  const noon = new Date(day() + "T12:00:00").valueOf();
  const updates = grokTurn(noon);
  const file = (name, text) => ({
    kind: "file",
    name,
    getFile: async () => ({
      lastModified: Date.now(),
      size: text.length,
      open: async () => new Blob([text]),
    }),
  });
  const scan = scanner(
    {
      async *values() {
        yield file("chat_history.jsonl", updates);
        yield file("updates.jsonl", updates);
      },
    },
    14,
  );
  const signal = new AbortController().signal;
  const row = await scan(signal);
  assert.equal(row.count, 2);
  assert.equal(row.tokens, 77);
});
test("Codex counts deltas, ignoring repeated totals", async () => {
  const contents = [100, 100, 130]
    .map((total_tokens) =>
      JSON.stringify({
        timestamp,
        type: "event_msg",
        payload: {
          type: "token_count",
          info: {
            total_token_usage: { total_tokens },
            last_token_usage: { total_tokens: total_tokens === 100 ? 10 : 30 },
          },
        },
      }),
    )
    .join("\n");
  assert.deepEqual(
    [...(await readUsage(new Blob([contents]), 13, day())).values()],
    [10, 30],
  );
});
test("repeated scans and nested duplicates preserve manual annotations", async () => {
  const file = {
    kind: "file",
    name: "a.jsonl",
    getFile: async () => ({
      lastModified: Date.now(),
      size: 100,
      open: async () => new Blob([claude(4)]),
    }),
  };
  const root = {
    async *values() {
      yield file;
      yield {
        kind: "directory",
        name: "nested",
        async *values() {
          yield file;
        },
      };
    },
  };
  const scan = scanner(root, 12);
  const signal = new AbortController().signal;
  const row = await scan(signal);
  assert.equal(row.count, 1);
  assert.equal(row.estimatedMinutes, 1);
  const entries = mergeUsage([], row);
  entries[0].note = "开花";
  entries[0].cost = 10;
  assert.equal(mergeUsage(entries, await scan(signal)), entries);
  assert.deepEqual(mergeUsage(entries, { ...row, count: 2, tokens: 42 }), [
    { ...entries[0], count: 2, tokens: 42 },
  ]);
});

for (const id of [12, 13]) {
  test(`client ${id} counts active minutes once, excluding idle gaps and yesterday`, async () => {
    function log(name, offsets) {
      const text = offsets
        .map((minute, index) => {
          const stamp = new Date(day() + "T12:00:00");
          stamp.setMinutes(minute);
          const event =
            id === 12
              ? {
                  type: "assistant",
                  message: {
                    id: `${name}-${index}`,
                    usage: { output_tokens: 2 },
                  },
                }
              : {
                  type: "event_msg",
                  payload: {
                    type: "token_count",
                    info: {
                      total_token_usage: { total_tokens: 2 * (index + 1) },
                      last_token_usage: { total_tokens: 2 },
                    },
                  },
                };
          return JSON.stringify({ ...event, timestamp: stamp.toISOString() });
        })
        .join("\n");
      return {
        kind: "file",
        name: name + ".jsonl",
        getFile: async () => ({
          size: text.length,
          lastModified: Date.now(),
          open: async () => new Blob([text]),
        }),
      };
    }
    const scan = scanner(
      {
        async *values() {
          yield log("first", [-1440, 0, 0, 5, 50]);
          yield log("second", [2, 6]);
          yield log("third", [9]);
        },
      },
      id,
    );
    const signal = new AbortController().signal;
    const row = await scan(signal);
    // 12:00–12:06 inclusive, 12:09 and 12:50. No bridging separate sessions.
    assert.equal(row.estimatedMinutes, 9);
    assert.equal(row.count, 7);
    assert.deepEqual(await scan(signal), row);
  });
}
