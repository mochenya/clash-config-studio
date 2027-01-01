import { useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

const options = [
  ["system", "系统", Monitor],
  ["light", "浅色", Sun],
  ["dark", "深色", Moon],
] as const;

export function Theme() {
  const [mode, setMode] = useState(document.documentElement.dataset.theme ?? "system");
  function apply(value: string) {
    document.documentElement.dataset.theme = value;
    setMode(value);
    try {
      localStorage.setItem("studio-theme", value);
    } catch {
      // 浏览器禁用本地存储时，当前标签页仍可切换主题。
    }
  }
  return (
    <div className="theme" role="group" aria-label="外观">
      {options.map(([value, label, Icon]) => (
        <button key={value} aria-pressed={mode === value} onClick={() => apply(value)}>
          <Icon aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}
