/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { StatusConfig, StatusGroup, StatusOption, StatusValue } from "./types";
import { cellStyle, chipStyle, colorPalette, mutedStyle, selectStyle } from "./styles";
import { isTaggedObject } from "./parse";

// Stable seed IDs so the Kanban view doesn't lose column state on rename.
// New databases land with three groups: To-do, In progress, Complete.
const DEFAULT_STATUS_CONFIG: StatusConfig = {
  groups: [
    {
      id: "group_todo",
      name: "To-do",
      color: "gray",
      options: [{ id: "opt_todo", name: "To-do" }],
    },
    {
      id: "group_in_progress",
      name: "In progress",
      color: "yellow",
      options: [{ id: "opt_in_progress", name: "In progress" }],
    },
    {
      id: "group_complete",
      name: "Complete",
      color: "green",
      options: [{ id: "opt_complete", name: "Complete" }],
    },
  ],
};

// Public helper consumed by the Views lane to build Kanban columns.
// Returns groups in their config order -- that order *is* column order.
export function getStatusGroups(config: StatusConfig): StatusGroup[] {
  return config.groups;
}

// Find an option + its containing group by option id.
export function findStatusOption(
  config: StatusConfig,
  optionId: string | null,
): { group: StatusGroup; option: StatusOption } | null {
  if (!optionId) return null;
  for (const group of config.groups) {
    const option = group.options.find((o) => o.id === optionId);
    if (option) return { group, option };
  }
  return null;
}

interface StatusChipProps {
  group: StatusGroup;
  option: StatusOption;
}

function StatusChipInner({ group, option }: StatusChipProps) {
  const palette = colorPalette[group.color];
  return (
    <span
      style={{
        ...chipStyle,
        background: palette.bg,
        color: palette.fg,
      }}
    >
      {option.name}
    </span>
  );
}

function StatusCell({ value, config }: CellProps<"status">) {
  const found = findStatusOption(config, value.value);
  if (!found) {
    return <span style={{ ...cellStyle, ...mutedStyle }}>Empty</span>;
  }
  return <StatusChipInner group={found.group} option={found.option} />;
}

// Chip wrapper used directly by views (Kanban card pill, board header).
function StatusChip({ value, config }: CellProps<"status">) {
  const found = findStatusOption(config, value.value);
  if (!found) return null;
  return <StatusChipInner group={found.group} option={found.option} />;
}

function StatusEditor({ value, config, onChange }: EditorProps<"status">) {
  return (
    <select
      style={selectStyle}
      value={value.value ?? ""}
      onChange={(e) => {
        const v = e.target.value === "" ? null : e.target.value;
        const next: StatusValue = { type: "status", value: v };
        onChange(next);
      }}
    >
      <option value="">— None —</option>
      {config.groups.map((group) => (
        <optgroup key={group.id} label={group.name}>
          {group.options.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export const statusDef = defineProperty<"status">({
  kind: "status",
  label: "Status",
  defaultConfig: (): StatusConfig =>
    // Deep clone so callers can mutate safely.
    JSON.parse(JSON.stringify(DEFAULT_STATUS_CONFIG)) as StatusConfig,
  defaultValue: (config) => ({
    type: "status",
    // Seed with the first option of the first group ("To-do") so new rows
    // land in the leftmost kanban column instead of "Empty".
    value: config.groups[0]?.options[0]?.id ?? null,
  }),
  parseValue: (raw): StatusValue => {
    if (isTaggedObject(raw, "status")) {
      const v = raw.value;
      if (typeof v === "string") return { type: "status", value: v };
      if (v === null) return { type: "status", value: null };
    }
    return { type: "status", value: null };
  },
  serializeValue: (value) => ({ type: "status", value: value.value ?? null }),
  components: {
    Cell: lazy(async () => ({ default: StatusCell })),
    Editor: lazy(async () => ({ default: StatusEditor })),
    Chip: lazy(async () => ({ default: StatusChip })),
  },
});