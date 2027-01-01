import { create } from "zustand";
import { defaults, type Subscription } from "./config";
import {
  clearVault,
  commitVault,
  createSession,
  decrypt,
  encrypt,
  passwordSession,
  read,
  type Protection,
  type Session,
} from "./storage";

const initial = { android: defaults, desktop: defaults, subs: [] as Subscription[], pc: false };
type Profile = typeof initial;
export const useProfile = create<Profile>(() => initial);
export const useStorage = create(() => ({
  mode: "device" as Protection,
  status: "正在读取",
  locked: false,
  ready: false,
}));
const update = useStorage.setState;
let active: Session | undefined;
let revision: string | undefined;
let queue = Promise.resolve();
let pending = 0;

// 不保存敏感数据时整条订阅留在内存，避免下次载入缺少 URL 的无效记录。
function strip(profile: Profile) {
  const clean = (s: Profile["android"]) => ({ ...s, key: "", secret: "" });
  return { ...profile, android: clean(profile.android), desktop: clean(profile.desktop), subs: [] };
}
async function persist(profile: Profile, session: Session) {
  const data =
    session.mode === "session"
      ? { mode: session.mode, profile: strip(profile) }
      : await encrypt(profile, session);
  revision = await commitVault(revision, data);
}
function ready(session: Session) {
  active = session;
  update({
    mode: session.mode,
    status: session.mode === "session" ? "仅保存设置" : "已自动保存",
    ready: true,
    locked: false,
  });
}
export async function restore(password?: string) {
  const data = await read("vault");
  revision = data?.revision;
  if (!data) {
    ready(await createSession("device"));
    update({ status: "自动保存已开启" });
    return;
  }
  let session: Session, profile: Profile;
  if (data.mode === "session") {
    session = { mode: "session" };
    profile = data.profile;
  } else {
    // 旧版没有 mode，仍按原主密码解密。只有解密成功后才能开启自动保存。
    if (data.mode !== "device" && password === undefined) {
      update({ ready: false, locked: true, mode: "password", status: "已锁定" });
      return;
    }
    session =
      data.mode === "device"
        ? { mode: "device", key: data.key }
        : await passwordSession(data, password!);
    profile = await decrypt(data, session.key);
    if (!data.mode) await persist(profile, session);
  }
  useProfile.setState(profile, true);
  ready(session);
}
export function initStorage() {
  restore().catch(() => update({ status: "读取失败，未覆盖本地数据" }));
}

// 按输入顺序串行写入，较慢的加密操作不能覆盖后来的修改。
useProfile.subscribe((profile) => {
  const session = active;
  if (!session) return;
  pending++;
  update({ status: "保存中…" });
  queue = queue.then(async () => {
    try {
      await persist(profile, session);
      if (pending === 1) ready(session);
    } catch {
      update({ status: "保存失败，请刷新后重试" });
    } finally {
      pending--;
    }
  });
});
export async function switchProtection(mode: Protection, password: string) {
  if (!active) throw Error();
  const session = await createSession(mode, password);
  await queue;
  await persist(useProfile.getState(), session);
  ready(session);
}
export async function lock() {
  await queue;
  if (useStorage.getState().status.startsWith("保存失败")) throw Error();
  active = undefined;
  useProfile.setState(initial, true);
  update({ locked: true, ready: false, status: "已锁定" });
}
export async function backup(password: string) {
  const session = await createSession("password", password);
  if (session.mode !== "password") throw Error();
  const { iv, encrypted } = await encrypt(useProfile.getState(), session);
  return JSON.stringify({
    version: 1,
    salt: [...session.salt],
    iv: [...iv],
    encrypted: [...new Uint8Array(encrypted)],
  });
}

export async function importBackup(file: File, password: string) {
  const data = JSON.parse(await file.text());
  if (
    data.version !== 1 ||
    data.salt?.length !== 16 ||
    data.iv?.length !== 12 ||
    !Array.isArray(data.encrypted)
  )
    throw Error();
  const session = await passwordSession({ salt: new Uint8Array(data.salt) }, password);
  const profile = await decrypt(
    { iv: new Uint8Array(data.iv), encrypted: new Uint8Array(data.encrypted).buffer },
    session.key,
  );
  if (
    typeof profile.pc !== "boolean" ||
    !profile.android ||
    !profile.desktop ||
    ![profile.android, profile.desktop].every((settings) =>
      Object.entries(defaults).every(([key, base]) =>
        Array.isArray(base) ? Array.isArray(settings[key]) : typeof settings[key] === typeof base,
      ),
    ) ||
    !Array.isArray(profile.subs) ||
    profile.subs.some(
      (sub: Subscription) =>
        typeof sub.name !== "string" ||
        typeof sub.url !== "string" ||
        typeof sub.prefix !== "string" ||
        typeof sub.on !== "boolean" ||
        !Number.isInteger(sub.hours) ||
        !/^[a-f0-9-]{36}$/.test(sub.id),
    )
  )
    throw Error();
  const sessionBeforeImport = active;
  if (!sessionBeforeImport) throw Error();
  await queue;
  await persist(profile, sessionBeforeImport);
  active = undefined;
  useProfile.setState(profile, true);
  ready(sessionBeforeImport);
}
export async function resetProfile() {
  await queue;
  await clearVault(revision);
  active = undefined;
  revision = undefined;
  useProfile.setState(initial, true);
  ready(await createSession("device"));
  update({ status: "已清除个人配置" });
}
