import { useState } from "react";
import { DndContext, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowUp, ArrowDown, GripVertical, Trash2, LockKeyhole } from "lucide-react";
import { locked, ordered, ruleId, type Settings } from "./config";
function Row({
  rule,
  edit,
  disabled,
  act,
}: {
  rule: string;
  edit: boolean;
  disabled: boolean;
  act: (op: string) => void;
}) {
  const fixed = locked(rule) || !edit;
  const { setNodeRef, transform, transition, attributes, listeners } = useSortable({
    id: ruleId(rule),
    disabled: fixed,
  });
  return (
    <div
      className="rule"
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      {fixed ? (
        <LockKeyhole size={15} />
      ) : (
        <button className="grip" aria-label="拖动" {...attributes} {...listeners}>
          <GripVertical />
        </button>
      )}
      <code style={{ opacity: disabled ? 0.45 : 1 }}>{rule}</code>
      {!fixed && (
        <div className="flex items-center">
          <button onClick={() => act("toggle")}>{disabled ? "启用" : "停用"}</button>
          <button aria-label="上移" onClick={() => act("up")}>
            <ArrowUp />
          </button>
          <button aria-label="下移" onClick={() => act("down")}>
            <ArrowDown />
          </button>
          <button aria-label="移除" onClick={() => act("remove")}>
            <Trash2 />
          </button>
        </div>
      )}
    </div>
  );
}
export function Rules({
  source,
  s,
  patch,
}: {
  source: string;
  s: Settings;
  patch: (v: Partial<Settings>) => void;
}) {
  const [edit, set] = useState(false),
    [q, search] = useState("");
  const rows = ordered(source, s),
    ids = rows.map(ruleId);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  function move(id: string, to: string) {
    if (to && id !== to && !locked(rows[ids.indexOf(to)])) patch({ moves: [...s.moves, [id, to]] });
  }
  return (
    <>
      <div className="line">
        <button className="outline" onClick={() => set(!edit)}>
          {edit ? "完成编辑" : "开启高级编辑"}
        </button>
        <button onClick={() => patch({ disabled: [], removed: [], moves: [] })}>恢复模板</button>
      </div>
      <p>从上到下依次匹配。调整顺序会改变流量出口，私网专用规则与最终兜底已锁定。</p>
      <input placeholder="搜索规则或策略组" value={q} onChange={(e) => search(e.target.value)} />
      <DndContext
        sensors={sensors}
        onDragEnd={({ active, over }) => over && move(String(active.id), String(over.id))}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {rows.map((r, i) => {
            const id = ids[i],
              disabled = s.disabled.includes(id);
            return (
              r.toLowerCase().includes(q.toLowerCase()) && (
                <Row
                  key={id}
                  rule={r}
                  disabled={disabled}
                  edit={edit && !q}
                  act={(op) => {
                    if (op === "toggle")
                      patch({
                        disabled: disabled
                          ? s.disabled.filter((x) => x !== id)
                          : [...s.disabled, id],
                      });
                    else if (op === "remove") patch({ removed: [...s.removed, id] });
                    else move(id, ids[i + (op === "up" ? -1 : 1)]);
                  }}
                />
              )
            );
          })}
        </SortableContext>
      </DndContext>
      {edit &&
        s.removed.map((id) => (
          <div className="line" key={id}>
            {id}
            <button onClick={() => patch({ removed: s.removed.filter((x) => x !== id) })}>
              恢复
            </button>
          </div>
        ))}
    </>
  );
}
