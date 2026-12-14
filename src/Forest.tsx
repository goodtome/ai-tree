import { useState, useEffect, useEffectEvent, useRef } from "react";
import {
  Sprout,
  BookOpen,
  NotebookPen,
  Settings,
  Plus,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Droplet,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Leaf,
  Coins,
  Shovel,
  Flower2,
  CloudFog,
  ChartNoAxesColumn,
  CalendarDays,
  Clock3,
  Menu,
} from "lucide-react";
import { Seedling } from "./Seedling";
import "./home.css";
import { Picture, Woodland } from "./Grove";
import { automatic, mergeUsage, sources } from "./usage";
import {
  day,
  durationBonus,
  growth,
  speciesGrowth,
  names,
  breeds,
  initial,
  dailyTrees,
  upsertTree,
  usedMinutes,
  type Entry,
} from "./model";

const key = "bud-forest-v1";
const legacyKey = "bud-island-v1";
const spots = [
  [17, 73],
  [39, 71],
  [61, 73],
  [83, 71],
];
const number = (n: number) => n.toLocaleString("en-US");
const money = (n: number) => "¥" + n.toFixed(2);
function sum(rows: Entry[], field: "cost" | "tokens" | "count") {
  return rows.reduce((n, r) => n + r[field], 0);
}
function durationText(rows: Entry[]) {
  const minutes = rows.reduce((total, row) => total + usedMinutes(row), 0);
  const estimated = rows.some(
    (row) => row.minutes == null && row.estimatedMinutes,
  );
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return (
    (estimated ? "约 " : "") +
    (hours ? `${hours} 小时` : "") +
    (rest || !hours ? `${hours ? " " : ""}${rest} 分钟` : "")
  );
}

function DurationField({ entry }: { entry?: Entry }) {
  const [text, change] = useState(String(entry?.minutes ?? ""));
  const estimated = entry?.estimatedMinutes;
  const bonus = durationBonus({
    minutes: text === "" ? estimated : Number(text),
  });
  return (
    <div className="duration-field">
      <label>
        使用时长（分）
        <input
          name="minutes"
          type="number"
          min="0"
          step="1"
          max="1440"
          inputMode="numeric"
          value={text}
          onChange={(e) => change(e.target.value)}
          placeholder={
            estimated == null
              ? "今日累计分钟数（可选）"
              : `自动估算 ${estimated} 分钟`
          }
          aria-describedby="duration-help"
        />
      </label>
      <small id="duration-help">
        <Clock3 size={14} />{" "}
        <span aria-live="polite">时长 +{bonus.toFixed(1)} 成长值</span>
        {estimated == null
          ? "10 分钟 +1，30 分钟 +2"
          : `留空使用估算值（${estimated} 分钟）`}
      </small>
    </div>
  );
}
function load(): ReturnType<typeof initial> {
  try {
    let stored = localStorage.getItem(key);
    if (stored == null) {
      const legacy = localStorage.getItem(legacyKey);
      if (legacy != null) {
        stored = legacy;
        localStorage.setItem(key, legacy);
      }
    }
    const saved: ReturnType<typeof initial> =
      JSON.parse(stored || "null") ?? initial();
    saved.paused ??= [];
    saved.grafts = saved.grafts.map((id) =>
      typeof id === "number"
        ? `${saved.entries.findLast((e) => e.id === id)?.date}:${id}`
        : id,
    );
    return saved;
  } catch {
    return initial();
  }
}
type Screen = "home" | "forest" | "species";

export default function Forest() {
  const [menu, toggleMenu] = useState(false);
  const [screen, go] = useState<Screen>("home");
  const [data, update] = useState(load);
  const [today, date] = useState(day);
  const latest = useRef(data);
  const [status, report] = useState<
    Record<number, { found: boolean; text: string }>
  >({});
  const connected = sources.filter(
    ({ id }) => !data.paused.includes(id) && status[id]?.found,
  );
  const [retry, rescan] = useState(0);
  const accept = useEffectEvent((row: Parameters<typeof mergeUsage>[1]) => {
    const state = latest.current;
    if (state.demo || state.paused.includes(row.id) || row.date !== day())
      return;
    const entries = mergeUsage(state.entries, row);
    if (entries !== state.entries) {
      set({ ...state, entries });
      date(row.date);
      animate(row.id);
    }
  });
  useEffect(() => {
    if (data.demo) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timers = new Map<number, number>();
    async function refresh(id: number) {
      let found = false;
      let text = "本机服务不可用，请使用本地开发或预览地址";
      try {
        const response = await fetch(`/api/forest/usage/${id}`, {
          method: "POST",
          headers: { "X-Forest-Sync": "1" },
          signal,
        });
        if (response.ok) {
          const { row } = await response.json();
          if (signal.aborted) return;
          if (row === null) text = "未发现日志目录 · 每分钟自动重试";
          else if (row?.id === id) {
            accept(row);
            found = true;
            text = `${new Date().toLocaleTimeString()} · ${row.count} 次 · ${number(row.tokens)} Tokens · ${durationText([row])}`;
          }
        } else if (response.status === 503)
          text = "日志暂时无法读取 · 每分钟自动重试";
      } catch {
        /* An offline preview can still use manual watering. */
      }
      if (signal.aborted) return;
      report((s) => ({ ...s, [id]: { found, text } }));
      timers.set(
        id,
        window.setTimeout(() => void refresh(id), 60000),
      );
    }
    for (const { id } of sources)
      if (!data.paused.includes(id)) void refresh(id);
    return () => {
      controller.abort();
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [data.demo, data.paused, retry]);
  const [archive, browse] = useState("");
  const selected = archive || today;
  const past = selected !== today;
  function visit(value: string) {
    browse(value && value < today ? value : "");
    turn(0);
    open("");
  }
  function pick(view: Screen) {
    toggleMenu(false);
    if (view === "forest") visit("");
    go(view);
  }
  const tabs: { id: Screen; label: string; icon: typeof Leaf }[] = [
    { id: "home", label: "首页", icon: Sprout },
    { id: "forest", label: "我的森林", icon: Leaf },
    { id: "species", label: "树种图鉴", icon: BookOpen },
  ];
  const [modal, open] = useState("");
  const [id, select] = useState(0);
  const [page, turn] = useState(0);
  const [night, darken] = useState(false);
  const [sound, mute] = useState(false);
  const [pulse, flash] = useState(-1);
  const [error, warn] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const timer = setInterval(() => date(day()), 15000);
    return () => clearInterval(timer);
  }, []);
  function set(next: ReturnType<typeof initial>) {
    latest.current = next;
    update(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
    }
  }
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  const { entries, dew, budget } = data;
  const daily = dailyTrees(entries, selected);
  const current = [...daily.values()];
  const todayRows = past ? [...dailyTrees(entries, today).values()] : current;
  const monthly = entries.filter((e) =>
    e.date.startsWith(selected.slice(0, 7)),
  );
  const bill = sum(monthly, "cost");
  const trees = [...daily.keys()];
  const collected = new Set(entries.map((e) => e.id));
  const record = (i: number) => daily.get(i);
  const stats = names.map((_, i) => growth(record(i)));
  const species = names.map((_, i) => speciesGrowth(entries, i));
  const existing = record(id);
  const shaken = (i: number) => data.shaken.includes(today + ":" + i);
  const fog =
    !past &&
    entries.length > 0 &&
    entries.at(-1)!.date < day(-6) &&
    data.cleared !== today;
  const pages = Math.max(1, Math.ceil(trees.length / 4));
  const activePage = Math.min(page, pages - 1);
  const visible = trees.slice(activePage * 4, activePage * 4 + 4);
  const week = entries.filter((r) => r.date >= day(-6));
  function show(i: number) {
    if (past) {
      select(i);
      open("memory");
      return;
    }
    select(i);
    open("tree");
  }
  function animate(i: number) {
    flash(i);
    setTimeout(() => flash(-1), 1100);
    if (sound && window.AudioContext) {
      const ctx = new AudioContext(),
        o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.value = 660;
      o.frequency.setValueAtTime(990, ctx.currentTime + 0.12);
      g.gain.value = 0.08;
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.5);
      o.onended = () => void ctx.close();
    }
  }
  function water(i: number, fields?: FormData) {
    if (past || day() !== today) {
      date(day());
      visit("");
      return;
    }
    const prior = record(i);
    if (automatic(i) && !prior && !fields) return;
    const minutes = fields?.get("minutes");
    const row: Entry = {
      ...prior,
      date: day(),
      id: i,
      count: automatic(i)
        ? Number(fields?.get("count") || prior?.count || 1)
        : Number(fields?.get("count") || (prior?.count ?? 0) + 1),
      tokens: automatic(i)
        ? Number(fields?.get("tokens") ?? prior?.tokens ?? 0)
        : Number(fields?.get("tokens") ?? prior?.tokens ?? 0),
      cost: Number(fields?.get("cost") ?? prior?.cost ?? 0),
      minutes:
        minutes == null
          ? prior?.minutes
          : minutes === ""
            ? undefined
            : Number(minutes),
      depth: Number(fields?.get("depth") ?? prior?.depth ?? 1),
      note: String(fields?.get("note") ?? prior?.note ?? "").trim(),
    };
    const next = upsertTree(entries, row);
    set({
      ...data,
      entries: next,
      dew: dew - Number(!trees.includes(i) && dew > 0),
    });
    date(row.date);
    turn(Math.floor((prior ? trees.indexOf(i) : trees.length) / 4));
    open("");
    animate(i);
  }
  return (
    <div className={night ? "night" : ""}>
      <header
        className={
          screen === "species"
            ? "home-head home-head--catalog"
            : screen === "forest"
              ? "home-head home-head--forest"
              : "home-head"
        }
      >
        <div className="wrap bar">
          <button
            type="button"
            className="logo"
            aria-label="芽屿首页"
            onClick={() => pick("home")}
          >
            <span>
              <Sprout size={25} />
            </span>
            芽屿
          </button>
          <nav
            className={menu ? "expanded" : ""}
            onClick={() => toggleMenu(false)}
          >
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={screen === id ? "nav-active" : ""}
                aria-current={screen === id ? "page" : undefined}
                onClick={() => pick(id)}
              >
                <Icon />
                {label}
              </button>
            ))}
            <button type="button" onClick={() => open("log")}>
              <NotebookPen />
              成长日记
            </button>
          </nav>
          <div className="tools">
            <button
              title="露水可用于新种子"
              onClick={() => {
                visit("");
                open("plant");
              }}
            >
              <Droplet fill="#75c9ff" color="#368fc6" />
              {dew}
            </button>
            <button title="设置" onClick={() => open("settings")}>
              <Settings />
            </button>
            <button
              className="hamburger"
              aria-label="菜单"
              aria-expanded={menu}
              onClick={() => toggleMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {screen === "home" && (
      <section className="intro app-panel" aria-label="芽屿首页">
        <div className="intro-content">
          <div className="intro-copy">
            <h1>
              让每一次 AI 对话，
              <br />
              长成一片<em>森林</em>。
            </h1>
            <p>
              每日森林看今天的树；树种图鉴里，
              <br />
              同一种 AI 会随很多天的到访慢慢长成古树。
            </p>
          </div>
          <button
            className="seedlight"
            aria-label="进入我的森林"
            onClick={() => pick("forest")}
          >
            <Seedling />
          </button>
          <div className="intro-foot">
            <div className="intro-actions">
              <button type="button" onClick={() => pick("forest")}>
                <Sprout />
                进入森林
              </button>
              <button type="button" onClick={() => open(data.demo ? "start" : "sync")}>
                <Droplet />
                {data.demo ? "开始种植" : "自动浇水"}
              </button>
            </div>
            <p>
              {data.demo ? "示例森林" : "今日森林"} <i>·</i> {todayRows.length}{" "}
              棵树 <i>·</i> {number(sum(todayRows, "count"))} 次请求 <i>·</i>{" "}
              {durationText(todayRows)}
            </p>
          </div>
        </div>
      </section>
      )}
      {screen === "species" && (
      <main id="species-forest" className="species-forest app-panel wrap">
        <header>
          <h2>
            <BookOpen />
            树种图鉴 · {collected.size}/{names.length}
          </h2>
          <p>
            与每日森林分开：这里按<strong>历史所有天数</strong>
            累积成长，常用的一种 AI 大约数十天从种苗到古树；单日用量再大也只贡献一天份额。
          </p>
        </header>
        <div className="species-grid">
          {names.map((n, i) => {
            const s = species[i];
            return (
              <article
                key={i}
                className={collected.has(i) ? "" : "locked"}
              >
                <Picture id={i} level={collected.has(i) ? s.level : 0} />
                <div>
                  <b>{n}</b>
                  <small>{breeds[i]}</small>
                  <span>
                    {s.stage}
                    {s.days ? ` · ${s.days} 天` : ""}
                  </span>
                </div>
                {collected.has(i) && (
                  <progress value={s.progress} max="100" aria-hidden />
                )}
              </article>
            );
          })}
        </div>
      </main>
      )}
      {screen === "forest" && (
      <main id="daily-forest" className="app-panel">
        {error && <p role="alert">浏览器无法保存，刷新后记录可能丢失。</p>}
        <section className="scene" aria-label="互动森林">
          <Woodland />
          <div className="world">
            {visible.map((i, k) => {
              const s = stats[i];
              return (
                <button
                  key={selected + ":" + i}
                  className={"tree " + (!past && pulse === i ? "grow" : "")}
                  style={{
                    left: spots[k][0] + (4 - visible.length) * 11 + "%",
                    top: spots[k][1] + "%",
                    width: s.width + "%",
                  }}
                  onClick={() => show(i)}
                >
                  <Picture id={i} level={s.level} />
                  <span>
                    {data.grafts.includes(`${selected}:${i}`) ? "🌸 " : ""}
                    {names[i]}
                  </span>
                  {!past && pulse === i && <b>+ 成长</b>}
                </button>
              );
            })}
            {!past && !trees.length && (
              <button
                className="plot"
                title="种下新树"
                onClick={() => open("plant")}
              >
                <Picture id={0} level={1} />
              </button>
            )}
          </div>
          <div className="weather">
            <button onClick={() => darken(!night)} title="切换昼夜">
              {night ? <Moon /> : <Sun color="#e89418" fill="#ffcf57" />}
              {night ? "夜晚" : "晴天"}
            </button>
            <button
              title={sound ? "关闭音效" : "开启音效"}
              onClick={() => mute(!sound)}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
          </div>
          {data.demo && (
            <button className="demo" onClick={() => open("start")}>
              示例森林 · 开始种植 <ChevronRight />
            </button>
          )}
          {pages > 1 && (
            <div className="pager">
              <button onClick={() => turn((activePage + pages - 1) % pages)}>
                <ChevronLeft />
              </button>
              {activePage + 1}/{pages}
              <button onClick={() => turn((activePage + 1) % pages)}>
                <ChevronRight />
              </button>
            </div>
          )}
          {fog && (
            <button
              className="fog"
              onClick={() => set({ ...data, cleared: today })}
            >
              <CloudFog />
              拨雾除草
            </button>
          )}
        </section>
        <div className="heading">
          <h2>
            {past ? "那天的" : "今天的"}
            <em> AI 森林</em>
          </h2>
          <div className="calendar">
            <button
              title="前一天"
              onClick={() => visit(day(-1, new Date(selected + "T12:00")))}
            >
              <ChevronLeft />
            </button>
            <input
              aria-label="森林日期"
              type="date"
              value={selected}
              max={today}
              onChange={(e) => visit(e.target.value)}
            />
            <button
              title="后一天"
              disabled={!past}
              onClick={() => visit(day(1, new Date(selected + "T12:00")))}
            >
              <ChevronRight />
            </button>
          </div>
          {past ? (
            <button className="primary" onClick={() => visit("")}>
              <CalendarDays />
              回到今天
            </button>
          ) : (
            <button className="primary" onClick={() => open("plant")}>
              <Plus />
              种下新树
            </button>
          )}
        </div>
        <div className="layout wrap">
          <div className="cards">
            {visible.map((i) => (
              <article key={i}>
                <button className="preview" onClick={() => show(i)}>
                  <Picture id={i} level={stats[i].level} />
                  <div>
                    {names[i]}
                    <small>
                      {stats[i].stage} · {number(record(i)!.count)} 次
                    </small>
                    <small className="tree-duration">
                      <Clock3 />
                      {durationText([record(i)!])}
                    </small>
                  </div>
                </button>
                <progress value={stats[i].progress} max="100" />
                <button
                  className={past || automatic(i) ? "done" : "water"}
                  onClick={() => (past || automatic(i) ? show(i) : water(i))}
                >
                  {past || automatic(i) ? (
                    <>
                      <Check />
                      {past ? "查看记录" : "自动记录"}
                    </>
                  ) : (
                    <>
                      <Droplet />
                      浇水 +1 次
                    </>
                  )}
                </button>
              </article>
            ))}
            {!trees.length && (
              <button
                className="empty"
                onClick={() => (past ? visit("") : open("plant"))}
              >
                <Shovel />
                {past
                  ? "这天还没有树 · 回到今天"
                  : "选择今天用过的 AI，种下第一棵树"}
              </button>
            )}
          </div>
          <aside>
            <button onClick={() => open("log")}>
              <ChartNoAxesColumn />
              {past ? "当日用量" : "今日用量"}
              <ChevronRight />
            </button>
            <p>
              请求次数<b>{number(sum(current, "count"))} 次</b>
            </p>
            <p>
              Tokens<b>{number(sum(current, "tokens"))}</b>
            </p>
            <p title="每棵树的使用时长相加，不同 AI 同时使用时分别计算">
              累计时长<b>{durationText(current)}</b>
            </p>
            <button onClick={() => open("bill")}>
              {bill > budget ? "🍎 账单果" : past ? "当日花费" : "今日花费"}
              <b>{money(sum(current, "cost"))}</b>
            </button>
          </aside>
        </div>
        <button className="sync-link wrap" onClick={() => open("sync")}>
          <Droplet />
          自动浇水 ·{" "}
          {connected.length
            ? `已连接 ${connected.length} 个工具`
            : "自动识别 Claude Code / Codex / Grok Build"}
          <ChevronRight />
        </button>
      </main>
      )}
      <dialog
        ref={dialog}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <section key={modal + id + selected}>
          <button className="close" title="关闭" onClick={() => open("")}>
            <X />
          </button>
          {modal === "sync" && (
            <>
              <h2>
                <Droplet />
                自动浇水
              </h2>
              <p>
                个人森林自动识别本机日志目录，打开时立即同步，之后每分钟更新。刷新后自动恢复。
              </p>
              <p>
                在本机解析
                JSONL，只保存今日汇总，不上传对话。按用量事件估算请求数，Token
                含缓存，实付金额请点树补填。
              </p>
              <p>
                同一日志内相隔不超过 5
                分钟的用量记录按连续使用估算，较长空档不计。同一工具并行使用的分钟只计一次。点树可填写实际时长。
              </p>
              {data.demo ? (
                <button className="primary" onClick={() => open("start")}>
                  先退出示例森林
                </button>
              ) : (
                sources.map((source) => (
                  <div className="item" key={source.id}>
                    <b>{names[source.id]}</b>
                    <small>
                      默认 ~/{source.folder}
                      {"also" in source && source.also
                        ? ` · 兼读 ${source.also}`
                        : ""}
                    </small>
                    <p role="status">
                      {data.paused.includes(source.id)
                        ? "已暂停 · 历史记录保留"
                        : status[source.id]?.text || "正在自动检测…"}
                    </p>
                    <button
                      onClick={() =>
                        set({
                          ...data,
                          paused: data.paused.includes(source.id)
                            ? data.paused.filter((i) => i !== source.id)
                            : [...data.paused, source.id],
                        })
                      }
                    >
                      {data.paused.includes(source.id)
                        ? "恢复同步"
                        : "暂停同步"}
                    </button>
                  </div>
                ))
              )}
            </>
          )}
          {modal === "sync" && !data.demo && (
            <button
              className="primary"
              onClick={() => {
                report({});
                rescan((n) => n + 1);
              }}
            >
              立即重新检测
            </button>
          )}
          {modal === "start" && (
            <>
              <h2>开始自己的森林</h2>
              <p>
                清空示例及其中新增的记录，自动统计本机 Claude Code、Codex 与
                Grok Build 的今日用量。仅保存汇总，可在自动浇水中暂停。
              </p>
              <button
                className="primary"
                onClick={() => {
                  set({ ...initial(), demo: false, entries: [], budget });
                  visit("");
                  open("sync");
                }}
              >
                清空示例，开始种植
              </button>
            </>
          )}
          {modal === "plant" && (
            <>
              <h2>
                种下新树 · {trees.length}/{names.length}
              </h2>
              <p>
                {trees.length === names.length
                  ? "所有树种均已收集"
                  : `选择今天使用的 AI，确认后记一次请求。${dew ? "自动使用 1 滴露水。" : ""}`}
              </p>
              <p className="sync-hint">
                今日阶段由当天用量决定；跨天缓慢长高请查看树种图鉴。
              </p>
              <div className="list">
                {names.map((n, i) =>
                  trees.includes(i) ? null : (
                    <button key={i} onClick={() => show(i)}>
                      <Picture id={i} />
                      {n}
                      <small>
                        {breeds[i]} ·{" "}
                        {collected.has(i)
                          ? species[i].stage
                          : automatic(i)
                            ? "自动"
                            : "未种"}
                      </small>
                    </button>
                  ),
                )}
              </div>
            </>
          )}
          {modal === "memory" && (
            <>
              <h2>
                {names[id]} · {breeds[id]}
              </h2>
              <p>
                {selected} · {existing ? stats[id].stage : "当天未种植"}
              </p>
              {existing && (
                <>
                  <b>
                    {existing.count} 次 · {number(existing.tokens)} Tokens ·{" "}
                    {durationText([existing])} · {money(existing.cost)}
                  </b>
                  <small>
                    时长贡献 +{durationBonus(existing).toFixed(1)} 成长值
                  </small>
                  <p>{existing.note}</p>
                </>
              )}
              <button className="primary" onClick={() => visit("")}>
                回到今天
              </button>
            </>
          )}
          {modal === "tree" && (
            <>
              <h2>
                {names[id]} · {breeds[id]}
              </h2>
              <p>
                {trees.includes(id)
                  ? `${today} · 今日 ${stats[id].stage} · ${stats[id].points.toFixed(1)} 成长值`
                  : "新种子 · 首次浇水后加入森林"}
              </p>
              {collected.has(id) && (
                <p className="sync-hint">
                  图鉴 {species[id].stage} · 累积 {species[id].points.toFixed(1)}{" "}
                  点 · {species[id].days} 天
                </p>
              )}
              {automatic(id) && (
                <p className="sync-hint">
                  {existing
                    ? "次数与 Tokens 随本机日志自动更新；可补填时长与花费。"
                    : "支持自动浇水。若暂未检测到日志，可先手动种下，连接本地开发服务后会自动累加。"}
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  water(id, new FormData(e.currentTarget));
                }}
              >
                <label>
                  今日请求数
                  <input
                    name="count"
                    readOnly={automatic(id) && !!existing}
                    type="number"
                    min="1"
                    max="99999999"
                    defaultValue={existing?.count ?? 1}
                    required
                  />
                </label>
                <label>
                  今日 Tokens
                  <input
                    name="tokens"
                    readOnly={automatic(id) && !!existing}
                    type="number"
                    min="0"
                    max="999999999999"
                    defaultValue={existing?.tokens || ""}
                    placeholder="可选"
                  />
                </label>
                <DurationField entry={existing} />
                <label>
                  使用深度
                  <select name="depth" defaultValue={existing?.depth ?? 1}>
                    <option value=".5">随便聊聊</option>
                    <option value="1">做完一件事</option>
                    <option value="2">深度协作</option>
                  </select>
                </label>
                <label>
                  今日花费 ¥
                  <input
                    name="cost"
                    type="number"
                    min="0"
                    max="9999999"
                    step=".01"
                    defaultValue={existing?.cost || ""}
                    placeholder="含订阅日均分摊（可选）"
                  />
                </label>
                <input
                  name="note"
                  defaultValue={existing?.note}
                  maxLength={100}
                  placeholder="今天一起做了什么？（可选）"
                />
                <button className="primary">
                  <Droplet />
                  {existing
                    ? "更新今日记录"
                    : trees.includes(id)
                      ? "浇水"
                      : "种下并浇水"}
                </button>
              </form>
              {existing && (
                <div className="actions">
                  <button
                    disabled={shaken(id)}
                    onClick={() => {
                      set({
                        ...data,
                        shaken: [
                          ...data.shaken.filter((k) => k.startsWith(today)),
                          today + ":" + id,
                        ],
                        dew: dew + 1,
                      });
                      open("");
                      animate(id);
                    }}
                  >
                    <Droplet />
                    {shaken(id) ? "已收露水" : "摇树收露水"}
                  </button>
                  {current.length > 1 &&
                    !data.grafts.includes(`${today}:${id}`) && (
                      <button
                        onClick={() => {
                          set({
                            ...data,
                            grafts: [...data.grafts, `${today}:${id}`],
                          });
                          open("");
                        }}
                      >
                        <Flower2 />
                        嫁接开花
                      </button>
                    )}
                </div>
              )}
            </>
          )}
          {modal === "log" && (
            <>
              <h2>成长日记</h2>
              <p>
                🍎 近七日纪念果 ·{" "}
                {[...new Set(week.map((e) => names[e.id]))].join("、") ||
                  "等待浇水"}
              </p>
              {entries
                .slice()
                .reverse()
                .map((e) => (
                  <div className="item" key={e.date + e.id}>
                    <b>
                      {names[e.id]} · {e.date}
                    </b>
                    <small>
                      {e.count} 次 · {number(e.tokens)} Tokens ·{" "}
                      {durationText([e])} · {money(e.cost)}
                    </small>
                    {e.note}
                    <button
                      onClick={() => {
                        visit(e.date);
                        turn(
                          Math.floor(
                            [...dailyTrees(entries, e.date).keys()].indexOf(
                              e.id,
                            ) / 4,
                          ),
                        );
                      }}
                    >
                      查看当天森林 <ChevronRight />
                    </button>
                  </div>
                ))}
            </>
          )}
          {modal === "bill" && (
            <>
              <h2>
                <Coins />
                {selected.slice(0, 7)} 账单
              </h2>
              <p>
                {money(bill)} / {money(budget)}{" "}
                {bill > budget ? "已超预算" : ""}
              </p>
              {[...new Set(monthly.map((e) => e.id))].map((i) => (
                <p key={i}>
                  {names[i]} ·{" "}
                  {money(
                    sum(
                      monthly.filter((e) => e.id === i),
                      "cost",
                    ),
                  )}
                </p>
              ))}
              <button onClick={() => open("settings")}>修改预算</button>
            </>
          )}
          {modal === "settings" && (
            <>
              <h2>森林设置</h2>
              <button className="done" onClick={() => open("sync")}>
                <Droplet />
                自动浇水
              </button>
              <p>
                仅在本浏览器保存。点击树木填写今日总量，重复保存会更新当天记录。请求数、Token、使用时长和深度共同决定树高，费用只记账。
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  set({
                    ...data,
                    budget: Number(new FormData(e.currentTarget).get("budget")),
                  });
                  open("");
                }}
              >
                <label>
                  月预算 ¥
                  <input
                    type="number"
                    name="budget"
                    required
                    min="0"
                    step=".01"
                    defaultValue={budget}
                  />
                </label>
                <button className="primary">保存设置</button>
              </form>
              {data.demo && (
                <button onClick={() => open("start")}>退出示例森林</button>
              )}
            </>
          )}
        </section>
      </dialog>
    </div>
  );
}
