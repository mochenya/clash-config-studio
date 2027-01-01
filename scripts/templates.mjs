import { copyFileSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { parse } from "yaml";

// Only these public files may cross the build boundary. Never glob this directory.
const files = ["android", "android.tailscale", "desktop"];
const data = files.map((name) => {
  const source = readFileSync("configs/yaml/" + name + ".yaml", "utf8");
  const doc = parse(source);
  if (
    doc.secret ||
    doc.proxies?.some((p) => p["auth-key"]) ||
    Object.values(doc["proxy-providers"]).some((p) => p.url)
  )
    throw Error("Public template contains private settings");
  return source;
});
const version = createHash("sha256").update(data.join("\0")).digest("hex");
const dir = ".generated/templates/" + version;
mkdirSync(dir, { recursive: true });
files.forEach((name, i) => writeFileSync(dir + "/" + name + ".yaml", data[i]));
writeFileSync(".generated/manifest.json", JSON.stringify({ schema: 1, version }));
copyFileSync(
  "node_modules/@fontsource-variable/noto-sans-sc/LICENSE",
  ".generated/NotoSansSC-LICENSE.txt",
);
