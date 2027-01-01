import Dexie from "dexie";
import { z } from "zod/mini";
import { templates, type Template } from "./config";
export type Bundle = { version: string; files: Record<Template, string> };
// 保留旧数据库名，让更名前保存的订阅和密钥仍可解锁。
const db = new Dexie("mihomo-studio");
db.version(1).stores({ records: "id" });
const records = db.table("records");
export async function read(id: string) {
  return (await records.get(id))?.data;
}
export async function save(id: string, data: unknown) {
  await records.put({ id, data });
}
export async function fetchBundle(current?: Bundle): Promise<Bundle> {
  const get = async (path: string) => {
    const res = await fetch("./" + path, { cache: "no-store" });
    if (!res.ok) throw Error();
    return res;
  };
  const { version } = z
    .object({ schema: z.literal(1), version: z.string().check(z.regex(/^[a-f0-9]{64}$/)) })
    .parse(await (await get("manifest.json")).json());
  if (current?.version === version) return current;
  const raw = await Promise.all(
    templates.map(async (name) =>
      (await get("templates/" + version + "/" + name + ".yaml")).text(),
    ),
  );
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw.join("\0")));
  if (
    Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("") !== version
  )
    throw Error();
  return {
    version,
    files: Object.fromEntries(templates.map((name, i) => [name, raw[i]])) as Bundle["files"],
  };
}
// 主密码仅用于派生密钥，不写入数据库。
const encode = new TextEncoder();
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const raw = await crypto.subtle.importKey("raw", encode.encode(password), "PBKDF2", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export type Protection = "device" | "password" | "session";
export type Session =
  | { mode: "device"; key: CryptoKey }
  | { mode: "password"; key: CryptoKey; salt: Uint8Array<ArrayBuffer> }
  | { mode: "session" };
export async function createSession(mode: Protection, password = ""): Promise<Session> {
  if (mode === "session") return { mode };
  if (mode === "device")
    return {
      mode,
      key: await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
        "encrypt",
        "decrypt",
      ]),
    };
  if (password.length < 8) throw Error("主密码至少需要 8 个字符");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { mode, salt, key: await derive(password, salt) };
}
export async function decrypt(data: Cipher, key: CryptoKey) {
  const bytes = await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.iv }, key, data.encrypted);
  return JSON.parse(new TextDecoder().decode(bytes));
}
type Cipher = { iv: Uint8Array<ArrayBuffer>; encrypted: ArrayBuffer };
export async function encrypt(profile: unknown, session: Exclude<Session, { mode: "session" }>) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    session.key,
    encode.encode(JSON.stringify(profile)),
  );
  // 只有本机模式保存不可导出的 CryptoKey。主密码模式只保存派生参数。
  return {
    iv,
    encrypted,
    ...(session.mode === "device"
      ? { mode: session.mode, key: session.key }
      : { mode: session.mode, salt: session.salt }),
  };
}
export async function passwordSession(
  data: { salt: Uint8Array<ArrayBuffer> },
  password: string,
): Promise<Session & { mode: "password" }> {
  return { mode: "password", salt: data.salt, key: await derive(password, data.salt) };
}

// 同一事务内检查版本并提交，避免旧标签页覆盖刚切换的保护方式。
export async function commitVault(revision: string | undefined, data: object) {
  const next = crypto.randomUUID();
  await db.transaction("rw", records, async () => {
    const current = await read("vault");
    if (current?.revision !== revision) throw Error("其他页面已修改设置，请刷新");
    await save("vault", { ...data, revision: next });
  });
  return next;
}

export async function clearVault(revision: string | undefined) {
  await db.transaction("rw", records, async () => {
    if ((await read("vault"))?.revision !== revision) throw Error();
    await records.delete("vault");
  });
}
