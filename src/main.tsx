import logo from "./logo.svg";
import { Author } from "./Author";
import { UserRound } from "lucide-react";
import { Theme } from "./Theme";
import { DeviceArt } from "./DeviceArt";
import {
  PanelsTopLeft,
  Radio,
  SlidersHorizontal,
  Split,
  FileCode2,
  ShieldBan,
  Network,
} from "lucide-react";
import { useState, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { useProfile, useStorage, initStorage } from "./profile";
import { StoragePanel } from "./StoragePanel";
import {
  Smartphone,
  Monitor,
  Download,
  Plus,
  ArrowUpRight,
  RefreshCw,
  Check,
  ChevronRight,
  Trash2,
  X,
  Menu,
  ArrowDownToLine,
} from "lucide-react";
import { defaults, generate, target, validate, type Settings, type Subscription } from "./config";
import { read, save, fetchBundle, type Bundle } from "./storage";
import { Toggle, Field, Dialog } from "./Controls";
import "./style.css";
const LogLevel = lazy(() => import("./LogLevel"));
const Rules = lazy(() => import("./Rules").then((m) => ({ default: m.Rules })));
const Preview = lazy(() => import("./Preview").then((m) => ({ default: m.Preview })));
const icons = [PanelsTopLeft, Radio, SlidersHorizontal, Split, FileCode2, RefreshCw, UserRound];
const pages = [
  "配置概览",
  "上游订阅",
  "通用设置",
  "分流规则",
  "预览与导出",
  "模板更新",
  "关于作者",
];
initStorage();
function App() {
  const { ready, locked, mode, status: storageStatus } = useStorage();
  const profile = useProfile(),
    { pc, subs } = profile,
    platform = pc ? "desktop" : "android",
    s = profile[platform];
  const patch = (v: Partial<Settings>) => useProfile.setState({ [platform]: { ...s, ...v } });
  const [page, go] = useState(0),
    [menu, show] = useState(false),
    [bundle, set] = useState<Bundle>(),
    [next, offer] = useState<Bundle>(),
    [previous, prior] = useState<Bundle>();
  const [status, note] = useState("正在加载模板…"),
    [modal, open] = useState(""),
    [error, fail] = useState(""),
    [diff, compare] = useState(false);
  const [draft, edit] = useState<Subscription>();
  function navigate(i: number) {
    go(i);
    show(false);
    window.scrollTo(0, 0);
  }
  function close() {
    open("");

    fail("");
    edit(undefined);
  }
  // Keep the active snapshot until the user explicitly accepts a new release.
  async function check(current?: Bundle) {
    note("正在检查更新…");
    try {
      const latest = await fetchBundle(current);
      if (!current) {
        set(latest);
        await save("current", latest);
      }
      offer(current && latest !== current ? latest : undefined);
      note(current && latest !== current ? "有新模板可用" : "已是最新模板");
    } catch {
      note("更新失败，请检查网络或浏览器存储后重试");
    }
  }
  useEffect(() => {
    (async () => {
      try {
        const cached = await read("current");
        set(cached);
        prior(await read("previous"));

        await check(cached);
      } catch {
        await check();
      }
    })();
  }, []);
  async function apply(b: Bundle) {
    try {
      await save("previous", bundle);
      await save("current", b);
      prior(bundle);
      set(b);
      offer(undefined);
      note("已切换模板，请重新下载配置");
    } catch {
      note("本机保存失败，未切换模板");
    }
  }
  const name = target(pc, s),
    source = bundle?.files[name] ?? "",
    active = subs.filter((x) => x.on).length;
  const issue = validate(s, pc, subs) || (subs.length && !active ? "请至少启用一条订阅" : "");
  let preview = "";
  if (source && page === 4 && !issue) {
    try {
      preview = generate(source, s, pc, subs);
    } catch {
      preview = "生成失败，请检查设置";
    }
  }
  const filename =
    name + (active || (pc ? s.controller && s.secret : s.tail && s.key) ? ".deploy" : "") + ".yaml";
  function download() {
    try {
      const result = generate(source, s, pc, subs, true);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([result], { type: "application/yaml" }));
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      close();
    } catch {
      fail("生成失败，请检查设置");
    }
  }
  function updateSubs(items: Subscription[]) {
    useProfile.setState({ subs: items });
  }
  function add() {
    edit({
      id: crypto.randomUUID(),
      name: "订阅 " + (subs.length + 1),
      prefix: "[A" + (subs.length + 1) + "] ",
      url: "",
      hours: 24,
      on: true,
    });
  }
  function field(title: string, k: keyof Settings, secret = false) {
    return (
      <Field
        title={title}
        value={s[k] as string | number}
        secret={secret}
        change={(v) => patch({ [k]: typeof s[k] === "number" ? Number(v) : v })}
      />
    );
  }
  function toggle(title: string, k: keyof Settings, hint?: string) {
    return (
      <Toggle
        icon={k === "ads" ? <ShieldBan /> : k === "tail" ? <Network /> : null}
        title={title}
        hint={hint}
        on={!!s[k]}
        change={(v) => patch({ [k]: v })}
      />
    );
  }
  const isAuthor = page === 6;
  const nav = (
    <nav>
      {pages.map((p, i) => {
        const Icon = icons[i];
        return (
          <button key={p} className={page === i ? "active" : ""} onClick={() => navigate(i)}>
            <Icon />
            {p}
            {i === 5 && next && <i />}
            {i === page && <ChevronRight />}
          </button>
        );
      })}
    </nav>
  );
  return (
    <>
      <header>
        <button className="brand" onClick={() => navigate(0)}>
          <img src={logo} alt="" width="44" height="44" />
          ClashConfig Studio
        </button>
        <div className="flex items-center gap-4">
          <StoragePanel />
          <button
            aria-expanded={menu}
            className="mobile"
            aria-label="导航"
            onClick={() => show(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <div className="shell">
        <aside className={menu ? "show" : ""}>
          {nav}
          <Theme />
          <button className="version" onClick={() => navigate(5)}>
            <i />
            {next ? "有新模板" : "模板版本"} <code>{bundle?.version.slice(0, 8) || "…"}</code>
          </button>
        </aside>
        <main>
          <div className="heading">
            <div>
              <h1>{pages[page]}</h1>
            </div>
            {!isAuthor && (
              <button
                className="primary"
                disabled={!ready || !source || !!issue}
                onClick={() => open("export")}
              >
                <Download />
                下载配置
              </button>
            )}
          </div>
          {!isAuthor && issue && <p role="alert">{issue}</p>}
          {isAuthor ? (
            <Author />
          ) : !ready ? (
            <p>{locked ? "配置已锁定，请点击右上角的锁图标解锁。" : storageStatus}</p>
          ) : !source ? (
            <button onClick={() => check()}>
              {status} <RefreshCw />
            </button>
          ) : (
            <Suspense fallback="加载中…">
              {page === 0 && (
                <>
                  <div className={pc ? "poster desk" : "poster"}>
                    <div>
                      <small>目标平台</small>
                      <h2>{pc ? "Desktop" : "Android"}</h2>
                      <code>{name}.yaml</code>
                    </div>
                    <DeviceArt desktop={pc} />
                  </div>
                  <div className="platform">
                    {[false, true].map((v) => (
                      <button
                        key={String(v)}
                        aria-pressed={pc === v}
                        onClick={() => useProfile.setState({ pc: v })}
                      >
                        {v ? <Monitor /> : <Smartphone />}
                        {v ? "Desktop" : "Android"}
                        {pc === v && <Check />}
                      </button>
                    ))}
                  </div>
                  <h3>平台功能</h3>
                  <div className="features">
                    {pc ? (
                      <>
                        <button className="line" onClick={() => navigate(2)}>
                          外部控制与面板 <ChevronRight />
                        </button>
                        <p>TUN 与进程分流沿用桌面模板。</p>
                      </>
                    ) : (
                      <>
                        {toggle("广告过滤", "ads", "使用 AWAvenue 规则集拦截广告")}
                        {toggle("Tailscale", "tail", "连接私有网络，启用 MagicDNS")}
                        {s.tail && (
                          <section>
                            {field("设备名称", "host")}
                            {field("Auth Key（可留空）", "key", true)}
                            {field("状态目录", "dir")}
                            <p>状态目录位于 Android 设备。密钥留空时使用交互登录。</p>
                            {toggle("接受子网路由", "routes")}
                            {toggle("临时节点", "ephemeral")}
                            {field("出口节点", "exit")}
                          </section>
                        )}
                      </>
                    )}
                  </div>
                  <h3>
                    上游订阅 <small>{active} 条已启用</small>
                  </h3>
                  <button className="line" onClick={() => (active ? navigate(1) : add())}>
                    {active ? "管理订阅" : "添加订阅"}
                    {active ? <ArrowUpRight /> : <Plus />}
                  </button>
                </>
              )}
              {page === 1 && (
                <>
                  <p>
                    订阅在两个平台间共用。
                    {mode === "session" ? "当前订阅仅本次有效。" : "完成编辑后自动加密保存。"}
                  </p>
                  {subs.map((x) => (
                    <section key={x.id}>
                      <Toggle
                        title={x.name}
                        hint={x.prefix + " · 每 " + x.hours + " 小时更新"}
                        on={x.on}
                        change={(on) =>
                          updateSubs(subs.map((t) => (t.id === x.id ? { ...t, on } : t)))
                        }
                      />
                      <div className="line">
                        <button onClick={() => edit(x)}>编辑订阅</button>
                        <button
                          aria-label="删除订阅"
                          onClick={() => updateSubs(subs.filter((t) => t.id !== x.id))}
                        >
                          <Trash2 />
                        </button>
                      </div>
                    </section>
                  ))}
                  <button className="outline" onClick={add}>
                    <Plus />
                    添加订阅
                  </button>
                </>
              )}
              {page === 2 && (
                <>
                  <h3>{pc ? "Desktop" : "Android"} · 基础监听</h3>
                  {field("混合代理端口", "port")}
                  {toggle(
                    "允许局域网连接",
                    "lan",
                    s.lan ? "同一网络的设备可能使用此代理" : "仅本机使用",
                  )}
                  {toggle("IPv6", "ipv6")}
                  <LogLevel value={s.log} change={(log) => patch({ log })} />
                  {pc && (
                    <>
                      <h3>外部控制与面板</h3>
                      {toggle("外部控制器", "controller", "仅监听 127.0.0.1")}
                      {s.controller && (
                        <>
                          {field("控制端口", "api")}
                          {field("API 密钥", "secret", true)}
                          {toggle("Web 管理面板", "panel")}
                        </>
                      )}
                    </>
                  )}
                  <h3>GeoIP / GeoSite</h3>
                  {toggle("自动更新数据库", "geo", "独立于规则集更新")}
                  {s.geo && field("更新间隔（小时）", "interval")}
                </>
              )}
              {page === 3 && <Rules source={source} s={s} patch={patch} />}
              {page === 4 && (
                <>
                  <div className="platform">
                    <button aria-pressed={!diff} onClick={() => compare(false)}>
                      YAML
                    </button>
                    <button aria-pressed={diff} onClick={() => compare(true)}>
                      修改对比
                    </button>
                  </div>
                  <p>{name}.yaml · 预览已隐藏订阅地址和密钥</p>
                  {!issue && <Preview value={preview} base={diff ? source : undefined} />}
                </>
              )}
              {page === 5 && (
                <>
                  <h3>
                    当前模板 <code>{bundle?.version.slice(0, 8)}</code>
                  </h3>
                  <p>{status}</p>
                  <button className="outline" onClick={() => check(bundle)}>
                    <RefreshCw />
                    检查更新
                  </button>
                  {next && (
                    <>
                      <h3>可用版本 {next.version.slice(0, 8)}</h3>
                      <Preview value={next.files[name]} base={source} />
                      <button className="primary" onClick={() => apply(next)}>
                        应用新模板
                      </button>
                    </>
                  )}
                  {previous && (
                    <button className="line" onClick={() => apply(previous)}>
                      切换到上一版 {previous.version.slice(0, 8)} <RefreshCw />
                    </button>
                  )}
                  <p>更新保留个人设置。已导入客户端的文件需要重新下载和导入。</p>
                </>
              )}
            </Suspense>
          )}
          {!isAuthor && ready && page !== 4 && (
            <footer>
              <button onClick={() => navigate(4)}>
                预览 YAML <ArrowUpRight />
              </button>
              <code>{name}.yaml</code>
            </footer>
          )}
        </main>
      </div>
      {(draft || modal) && (
        <Dialog close={close}>
          {draft ? (
            <>
              <h3>订阅设置</h3>
              {(["name", "url", "prefix", "hours"] as const).map((key, i) => (
                <Field
                  key={key}
                  title={["订阅名称", "订阅链接", "节点前缀", "更新间隔（小时）"][i]}
                  secret={key === "url"}
                  value={draft[key]}
                  change={(v) => edit({ ...draft, [key]: key === "hours" ? Number(v) : v })}
                />
              ))}
              <button
                className="primary"
                onClick={() => {
                  const items = subs.some((x) => x.id === draft.id)
                    ? subs.map((x) => (x.id === draft.id ? draft : x))
                    : [...subs, draft];
                  const problem = validate(
                    defaults,
                    false,
                    items.map((x) => ({ ...x, on: true })),
                  );
                  if (problem) return fail(problem);
                  updateSubs(items);
                  close();
                }}
              >
                完成
              </button>
            </>
          ) : (
            <>
              <h3>下载配置</h3>
              <p>
                {active
                  ? "文件含明文订阅地址，请仅导入可信客户端。"
                  : "尚未添加订阅。下载的模板没有可用的上游节点。"}
                {(s.key || s.secret) && " 文件中含明文密钥。"}
              </p>
              <button className="primary" onClick={download}>
                <ArrowDownToLine />
                下载 {filename}
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
