import type { ReactNode } from "react";
import { X } from "lucide-react";
export function Toggle({
  icon,
  title,
  hint,
  on,
  change,
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
  on: boolean;
  change: (v: boolean) => void;
}) {
  return (
    <label className="line">
      {icon}
      <span className="flex-1 min-w-0 break-words">
        {title}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={on} onChange={() => change(!on)} />
    </label>
  );
}
export function Field({
  title,
  value,
  change,
  secret = false,
}: {
  title: string;
  value: string | number;
  change: (v: string) => void;
  secret?: boolean;
}) {
  return (
    <label className="line">
      {title}
      <input
        autoComplete="off"
        inputMode={typeof value === "number" ? "numeric" : undefined}
        type={secret ? "password" : typeof value === "number" ? "number" : "text"}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
export function Dialog({ children, close }: { children: ReactNode; close: () => void }) {
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={close}
    >
      <button className="float-right" aria-label="关闭" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
