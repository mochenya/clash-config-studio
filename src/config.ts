import { parse, parseDocument } from "yaml";
import { z } from "zod/mini";
export const templates = ["android", "android.tailscale", "desktop"] as const;
export type Template = (typeof templates)[number];
export type Subscription = {
  id: string;
  name: string;
  url: string;
  prefix: string;
  hours: number;
  on: boolean;
};
export const defaults = {
  ads: true,
  tail: false,
  host: "mihomo-android",
  dir: "./tailscale",
  key: "",
  routes: true,
  ephemeral: false,
  exit: "",
  port: 7890,
  lan: false,
  ipv6: false,
  log: "info",
  geo: false,
  interval: 24,
  controller: true,
  panel: true,
  api: 9090,
  secret: "",
  disabled: [] as string[],
  removed: [] as string[],
  moves: [] as [string, string][],
};
export type Settings = typeof defaults;
export const target = (desktop: boolean, s: Settings): Template =>
  desktop ? "desktop" : s.tail ? "android.tailscale" : "android";
export const locked = (r: string) => r.startsWith("MATCH,") || r.includes(",Tailscale");
export const ruleId = (r: string) =>
  r.startsWith("RULE-SET,") ? r.split(",").slice(0, 2).join(",") : r;
export function ordered(source: string, s: Settings) {
  const rules: string[] = parse(source).rules;
  const list = rules.filter(
    (r) => (s.ads || !r.endsWith(",AdBlock")) && !s.removed.includes(ruleId(r)),
  );
  // Replay relative moves on the new template so newly shipped rules survive.
  for (const [from, to] of s.moves) {
    const a = list.findIndex((r) => ruleId(r) === from),
      b = list.findIndex((r) => ruleId(r) === to);
    if (a >= 0 && b >= 0 && a !== b && !locked(list[a]) && !locked(list[b]))
      list.splice(b, 0, list.splice(a, 1)[0]);
  }
  return list;
}
const port = z.int().check(z.minimum(1), z.maximum(65535));
export function validate(s: Settings, desktop: boolean, subs: Subscription[]) {
  if (
    !port.safeParse(s.port).success ||
    (desktop && s.controller && (!port.safeParse(s.api).success || s.api === s.port))
  )
    return "端口应在 1–65535 之间，且不能重复";
  if (s.geo && (!Number.isInteger(s.interval) || s.interval < 1)) return "更新间隔必须为正整数";
  if (
    !desktop &&
    s.tail &&
    (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(s.host) || !s.dir.trim())
  )
    return "请检查设备名称与状态目录";
  const active = subs.filter((x) => x.on);
  if (
    active.some(
      (x) =>
        !x.name.trim() ||
        !z.url({ protocol: /^https?$/ }).safeParse(x.url).success ||
        !Number.isInteger(x.hours) ||
        x.hours < 1,
    )
  )
    return "请填写订阅名称、有效链接和正整数更新间隔";
  if (new Set(active.map((x) => x.name.trim())).size !== active.length) return "订阅名称不能重复";
  return "";
}
// Keep untouched lines byte-for-byte, including merge anchors and comments.
export function generate(
  source: string,
  s: Settings,
  desktop: boolean,
  subs: Subscription[],
  privateFile = false,
) {
  let text = source;
  function set(field: string, value: string | number | boolean, base: unknown, indent = "") {
    if (value === base) return;
    const re = new RegExp("^" + indent + field + ": (.*?)( +#.*)?$", "m");
    text = text.replace(
      re,
      (_, old, comment) => indent + field + ": " + JSON.stringify(value) + (comment ?? ""),
    );
  }
  for (const [field, k] of Object.entries({
    "mixed-port": "port",
    "allow-lan": "lan",
    ipv6: "ipv6",
    "log-level": "log",
    "geo-auto-update": "geo",
    "geo-update-interval": "interval",
  } as const))
    set(field, s[k], defaults[k]);
  if (desktop) {
    if (!s.controller) text = text.replace(/^(external-.*|secret:.*)\n/gm, "");
    else {
      if (!s.panel) text = text.replace(/^external-ui.*\n/gm, "");
      set("external-controller", "127.0.0.1:" + s.api, "127.0.0.1:9090");
      if (s.secret) set("secret", privateFile ? s.secret : "••••••", "");
    }
  } else {
    if (!s.ads)
      text = text
        .replace(/^  - name: AdBlock\n(?:    .*\n)+/m, "")
        .replace(/^  awavenue_ads_domain:\n(?:    .*\n)+/m, "")
        .replace(/^  # .*广告拦截.*\n|^  # .*AdBlock.*\n/gm, "");
    if (s.tail) {
      set("hostname", s.host, defaults.host, "    ");
      set("state-dir", s.dir, defaults.dir, "    ");
      set("accept-routes", s.routes, true, "    ");
      set("ephemeral", s.ephemeral, false, "    ");
      if (s.key) set("auth-key", privateFile ? s.key : "••••••", "", "    ");
      if (s.exit)
        text = text.replace(
          /^    # exit-node:.*$/m,
          () => "    exit-node: " + JSON.stringify(s.exit),
        );
    }
  }
  if (subs.length) {
    const active = subs.filter((x) => x.on);
    const providers = active.map((x) =>
      [
        "  " + JSON.stringify(x.name.trim()) + ":",
        "    <<: *provider-base",
        "    url: " + JSON.stringify(privateFile ? x.url : "••••••"),
        '    path: "./providers/' + x.id + '.yaml"',
        "    interval: " + x.hours * 3600,
        "    override:",
        "      additional-prefix: " + JSON.stringify(x.prefix),
      ].join("\n"),
    );
    text = text.replace(
      /^proxy-providers:\n[\s\S]*?(?=^\S)/m,
      () => "proxy-providers:" + (active.length ? "\n" + providers.join("\n\n") : " {}") + "\n\n",
    );
    text = text.replace(
      /^all-providers: &all-providers\n(?:  - .*\n)+/m,
      () =>
        "all-providers: &all-providers" +
        (active.length
          ? "\n" + active.map((x) => "  - " + JSON.stringify(x.name.trim())).join("\n")
          : " []") +
        "\n",
    );
  }
  if (s.disabled.length || s.moves.length || s.removed.length || !s.ads) {
    const rules = ordered(source, s).filter((r) => !s.disabled.includes(ruleId(r)));
    text =
      text.slice(0, text.indexOf("\nrules:\n")) +
      "\nrules:\n" +
      rules.map((r) => "  - " + r).join("\n") +
      "\n";
  }
  if (parseDocument(text).errors.length) throw Error("配置格式错误");
  return text;
}
