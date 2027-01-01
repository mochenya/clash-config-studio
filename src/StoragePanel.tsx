import { useState } from "react";
import { Check, Database, FileUp, LockKeyhole } from "lucide-react";
import { Dialog, Field } from "./Controls";
import {
  backup,
  importBackup,
  restore,
  switchProtection,
  resetProfile,
  lock,
  useStorage,
} from "./profile";
import type { Protection } from "./storage";

const modes = [
  ["device", "本机自动加密", "下次打开自动载入。能使用此浏览器的人也能查看配置。"],
  ["password", "主密码保护", "每次重新打开都要解锁。忘记密码无法找回。"],
  [
    "session",
    "不保存敏感数据",
    "仅保存普通设置。应用后删除已存订阅和密钥，本次仍可用，刷新后清空。",
  ],
] as const;
type Action = Protection | "backup" | "import" | "clear" | "unlock" | "lock";
export function StoragePanel() {
  const { mode, status, locked, ready } = useStorage();
  const [open, show] = useState(false),
    [action, select] = useState<Action>(),
    [password, set] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [file, pick] = useState<File>();
  function choose(next?: Action) {
    select(next);
    set("");
    fail("");
    pick(undefined);
  }
  function close() {
    if (!busy) {
      show(false);
      choose();
    }
  }
  async function confirm() {
    if (!action || busy) return;
    if ((action === "password" || action === "backup") && password.length < 8)
      return fail("主密码至少需要 8 个字符");
    wait(true);
    fail("");
    try {
      switch (action) {
        case "unlock":
          await restore(password);
          break;
        case "lock":
          await lock();
          break;
        case "clear":
          await resetProfile();
          break;
        case "import":
          if (!file) return fail("请选择备份文件");
          await importBackup(file, password);
          break;
        case "backup": {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob([await backup(password)], { type: "application/json" }),
          );
          a.download = "clashconfig-backup.json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 30000);
          break;
        }
        default:
          await switchProtection(action, password);
      }
      show(false);
      choose();
    } catch {
      fail(
        action === "unlock" || action === "import"
          ? "无法解锁，请检查密码和数据。"
          : "操作失败，请检查浏览器存储或刷新后重试。",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        className="save"
        data-failed={status.includes("失败")}
        title={status}
        aria-label={"本地存储，" + status}
        onClick={() => {
          choose(locked ? "unlock" : undefined);
          show(true);
        }}
      >
        {locked ? <LockKeyhole /> : <Database />}
        <span aria-live="polite">{locked ? "解锁" : status}</span>
      </button>
      {open && (
        <Dialog close={close}>
          <h3>{locked ? "解锁本地配置" : "本地存储"}</h3>
          <p>{status}</p>
          <fieldset disabled={busy}>
            {ready && !action && (
              <>
                {modes.map(([id, title, hint]) => (
                  <button
                    key={id}
                    className="line"
                    aria-pressed={mode === id}
                    onClick={() => choose(id)}
                  >
                    <span>
                      <strong>{title}</strong>
                      <small>{hint}</small>
                    </span>
                    {mode === id && <Check />}
                  </button>
                ))}
                {mode === "password" && (
                  <button className="line" onClick={() => choose("lock")}>
                    锁定配置
                    <LockKeyhole />
                  </button>
                )}
                <button className="line" onClick={() => choose("backup")}>
                  导出加密备份
                </button>
                <button className="line" onClick={() => choose("import")}>
                  恢复加密备份
                </button>
                <button className="line" onClick={() => choose("clear")}>
                  清除本地配置
                </button>
              </>
            )}
            {action && (
              <>
                {modes
                  .filter(([id]) => id === action)
                  .map(([id, title, hint]) => (
                    <p key={id}>
                      <strong>{title}</strong>　{hint}
                    </p>
                  ))}
                {action === "backup" && <p>备份包含当前设置、订阅和密钥。请单独设置备份密码。</p>}
                {action === "clear" && (
                  <p>
                    确认删除此浏览器中的个人设置、订阅和密钥？此操作无法撤销，主题和公开模板缓存会保留。
                  </p>
                )}
                {action === "lock" && <p>锁定后需输入主密码才能继续使用。</p>}
                {action === "import" && (
                  <>
                    <p>恢复会替换当前设置和订阅，沿用当前存储方式。</p>
                    <label className="line">
                      <FileUp />
                      {file?.name ?? "选择备份文件"}
                      <input
                        className="sr-only"
                        type="file"
                        accept=".json"
                        onChange={(e) => pick(e.target.files?.[0])}
                      />
                    </label>
                  </>
                )}
                {["unlock", "password", "backup", "import"].includes(action) && (
                  <Field
                    title={action === "import" || action === "backup" ? "备份密码" : "主密码"}
                    value={password}
                    change={set}
                    secret
                  />
                )}
                <button className="primary" onClick={confirm}>
                  {busy ? "处理中…" : "确认"}
                </button>
                {!locked && <button onClick={() => choose()}>返回</button>}
              </>
            )}
          </fieldset>
          {error && <p role="alert">{error}</p>}
        </Dialog>
      )}
    </>
  );
}
