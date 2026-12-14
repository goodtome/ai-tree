export const names = [
  "ChatGPT",
  "Claude",
  "Gemini",
  "豆包",
  "DeepSeek",
  "Kimi",
  "通义",
  "Grok",
  "Cursor",
  "Midjourney",
  "可灵",
  "即梦",
  "Claude Code",
  "Codex",
  "Grok Build",
  "Copilot",
  "文心一言",
  "智谱清言",
  "Perplexity",
  "Windsurf",
  "Trae",
  "腾讯元宝",
  "Mistral",
  "Suno",
  "OpenRouter",
  "Cline",
  "Qwen Code",
  "Gemini CLI",
  "Copilot CLI",
  "Augment",
  "Replit",
  "Devin",
  "Poe",
  "Runway",
  "Luma",
  "百川智能",
  "MiniMax",
  "阶跃星辰",
  "秘塔 AI",
  "Manus",
  "v0",
  "Bolt",
  "Ideogram",
  "Sora",
  "NotebookLM",
  "Flowith",
  "Pi",
  "Character.AI",
  "HuggingChat",
  "Leonardo",
  "Pika",
  "Jimeng Web",
  "通义灵码",
];
export const breeds = [
  "青苹果树",
  "橘子树",
  "紫藤树",
  "樱花树",
  "蓝花楹",
  "金桂树",
  "香樟树",
  "红枫树",
  "紫丁香",
  "桃花树",
  "蓝桉树",
  "银杏树",
  "云杉",
  "珊瑚树",
  "刀叶松",
  "榉树",
  "海棠树",
  "白桦树",
  "橄榄树",
  "棕榈树",
  "漆树",
  "蜡梅树",
  "紫薇树",
  "椴树",
  "榕树",
  "胡杨",
  "杉木",
  "侧柏",
  "龙柏",
  "水杉",
  "铁木",
  "红豆杉",
  "合欢树",
  "栾树",
  "杜梨树",
  "白杨",
  "菩提树",
  "凤凰木",
  "肉桂树",
  "扁桃树",
  "七叶树",
  "构树",
  "紫杉",
  "梧桐",
  "楸树",
  "楹树",
  "槐树",
  "木棉",
  "黄栌",
  "雪松",
  "落叶松",
  "罗汉松",
  "马尾松",
];
export const clientCount = names.length;
export type Entry = {
  id: number;
  date: string;
  count: number;
  tokens: number;
  cost: number;
  note: string;
  depth: number;
  // A manual daily total overrides the estimate; old saves have neither.
  minutes?: number;
  estimatedMinutes?: number;
};

export function day(offset = 0, base = new Date()) {
  const d = new Date(base);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

export function dailyTrees(entries: Entry[], date: string) {
  return new Map(entries.filter((e) => e.date === date).map((e) => [e.id, e]));
}

export function upsertTree(entries: Entry[], row: Entry) {
  const index = entries.findIndex(
    (e) => e.id === row.id && e.date === row.date,
  );
  return index < 0 ? [...entries, row] : entries.with(index, row);
}

type Duration = Pick<Entry, "minutes" | "estimatedMinutes">;

export function usedMinutes(entry: Duration) {
  const value = entry.minutes ?? entry.estimatedMinutes ?? 0;
  return Number.isFinite(value)
    ? Math.max(0, Math.min(1440, Math.round(value)))
    : 0;
}

export function durationBonus(entry: Duration) {
  // 10, 30 and 70 active minutes add 1, 2 and 3 points respectively.
  return Math.log2(1 + usedMinutes(entry) / 10);
}

type GrowthStats = {
  stage: string;
  level: number;
  points: number;
  width: number;
  progress: number;
};

function stageFromPoints(
  points: number,
  levels: number[],
  stages: string[],
): GrowthStats {
  const level = levels.findLastIndex((v) => points >= v);
  return {
    stage: stages[level],
    level,
    points,
    width: 5 + (16 * points) / (points + 3.5),
    progress:
      level === 5
        ? 100
        : (100 * (points - levels[level])) /
          (levels[level + 1] - levels[level]),
  };
}

/** 今日森林：仅由当天用量决定阶段（对数压缩，避免单日暴高）。 */
export function growth(e?: Entry): GrowthStats {
  const points = e
    ? Math.log2(1 + e.count) +
      Math.log2(1 + e.tokens / 1500) * 0.8 +
      (e.depth - 1) * 0.4 +
      durationBonus(e)
    : 0;
  return stageFromPoints(
    points,
    [0, 1.5, 2.5, 4, 6, 10],
    ["种子", "嫩芽", "树苗", "小树", "成树", "古树"],
  );
}

/** 树种图鉴：同一 AI 跨天累积，按日到访 + 相对个人用量的深度慢慢长高。 */
export function speciesGrowth(entries: Entry[], id: number) {
  const rows = entries
    .filter((e) => e.id === id)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!rows.length) {
    return {
      stage: "未收集",
      level: 0,
      points: 0,
      width: 5,
      progress: 0,
      days: 0,
    };
  }
  let points = 0;
  for (let i = 0; i < rows.length; i++) {
    const e = rows[i];
    const since = day(-14, new Date(e.date + "T12:00"));
    const past = rows
      .slice(0, i)
      .filter((r) => r.date >= since && r.tokens > 0);
    const avg = past.length
      ? past.reduce((n, r) => n + r.tokens, 0) / past.length
      : 10000;
    const depth = e.tokens ? Math.min(2, e.tokens / avg) : e.depth;
    points +=
      0.55 +
      Math.min(0.22, Math.log2(1 + e.count) * 0.05) +
      depth * 0.18 +
      Math.min(0.35, durationBonus(e) * 0.08);
  }
  return {
    days: rows.length,
    ...stageFromPoints(
      points,
      [0, 1.2, 3.5, 8, 16, 28],
      ["种苗", "幼芽", "青苗", "茁木", "大树", "古树"],
    ),
  };
}

export function initial() {
  const entries: Entry[] = [];
  for (let i = 44; i >= 0; i--)
    [44, 29, 21, 9].forEach((age, id) => {
      if (i <= age)
        entries.push({
          id,
          date: day(-i),
          count: [28, 14, 8, 2][id] + ((i * (id + 1)) % 11),
          tokens: [24600, 18200, 6500, 1200][id] + (i % 5) * 800,
          minutes: [65, 32, 16, 4][id] + (i % 7),
          depth: 1,
          cost: [2.4, 1.2, 0.5, 0][id],
          note: i
            ? ""
            : ["整理本周读书笔记", "写完了森林的第一版方案", "", ""][id],
        });
    });
  return {
    demo: true,
    paused: [] as number[],
    entries,
    budget: 200,
    dew: 0,
    shaken: [] as string[],
    grafts: [] as string[],
    cleared: "",
  };
}
