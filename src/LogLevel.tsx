import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
// Portalling keeps the list visible when the form is near the viewport edge.
export default function LogLevel({
  value,
  change,
}: {
  value: string;
  change: (level: string) => void;
}) {
  return (
    <div className="line">
      <label htmlFor="log-level">日志等级</label>
      <Select.Root value={value} onValueChange={change}>
        <Select.Trigger id="log-level" className="log-trigger">
          <Select.Value />
          <Select.Icon asChild>
            <ChevronDown />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            className="log-list"
            position="popper"
            sideOffset={6}
            collisionPadding={10}
          >
            <Select.Viewport>
              {["info", "warning", "error", "debug", "silent"].map((level) => (
                <Select.Item key={level} value={level} className="log-item">
                  <Select.ItemText>{level}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check size={18} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
