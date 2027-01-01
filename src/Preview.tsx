import { useEffect, useRef } from "react";
import { EditorView } from "@codemirror/view";
import { yaml } from "@codemirror/lang-yaml";
import { diffLines } from "diff";
export function Preview({ value, base }: { value: string; base?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || base) return;
    const view = new EditorView({
      doc: value,
      parent: ref.current,
      extensions: [yaml(), EditorView.editable.of(false), EditorView.lineWrapping],
    });
    return () => view.destroy();
  }, [value, base]);
  if (base)
    return (
      <pre>
        {base === value
          ? "与模板一致"
          : diffLines(base, value)
              .filter((p) => p.added || p.removed)
              .map((p, i) => (
                <span className={p.added ? "added" : "removed"} key={i}>
                  {p.value
                    .trimEnd()
                    .split("\n")
                    .map((l) => (p.added ? "+ " : "− ") + l)
                    .join("\n") + "\n"}
                </span>
              ))}
      </pre>
    );
  return <div className="preview" ref={ref} />;
}
