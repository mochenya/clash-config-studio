import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parse } from "yaml";
import { defaults, templates, generate, ordered } from "./config";
for (const name of templates) {
  const raw = readFileSync(
    new URL("../configs/yaml/" + name + ".yaml", import.meta.url).pathname,
    "utf8",
  );
  const desktop = name === "desktop",
    s = { ...defaults, tail: name.includes("tailscale") };
  it(name + " preserves template", () => expect(generate(raw, s, desktop, []) === raw).toBe(true));
  it(name + " generates providers and settings", () => {
    const output = generate(
      raw,
      { ...s, ads: desktop, port: 8100, controller: false, host: "phone", routes: false },
      desktop,
      [
        {
          name: "A #B",
          url: "https://example.invalid/",
          prefix: "test",
          hours: 12,
          on: true,
          id: "abc",
        },
      ],
      true,
    );
    const doc = parse(output, { merge: true });
    expect(doc["mixed-port"]).toBe(8100);
    expect(doc["all-providers"]).toEqual(["A #B"]);
    expect(doc["proxy-providers"]["A #B"].interval).toBe(43200);
    expect(doc["external-controller"]).toBeUndefined();
    expect(doc["proxy-groups"].some((g: { name: string }) => g.name === "AdBlock")).toBe(false);
    expect(doc["rule-providers"].awavenue_ads_domain).toBeUndefined();
    expect(doc.rules.at(-1)).toBe("MATCH,Proxy");
    if (s.tail) expect(doc.proxies[0].hostname).toBe("phone");
  });
  it(name + " keeps final rule fixed", () =>
    expect(ordered(raw, { ...s, moves: [["MATCH,Proxy", "RULE-SET,filter"]] }).at(-1)).toBe(
      "MATCH,Proxy",
    ),
  );
}
