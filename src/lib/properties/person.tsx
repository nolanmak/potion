/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { PersonValue } from "./types";
import { avatarStyle, cellStyle, chipRowStyle, mutedStyle, selectStyle } from "./styles";
import { isTaggedObject } from "./parse";

// Minimal candidate shape the editor wires to. The real picker will be
// powered by workspace_memberships (see TODO below).
interface PersonCandidate {
  id: string;
  name: string;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]!}${parts[parts.length - 1]![0]!}`.toUpperCase();
}

// Cell receives the raw id list. Without a directory, we render the id
// truncated. Views that have a directory should compose their own
// avatar component and call `findPerson` themselves.
function PersonCell({ value }: CellProps<"person">) {
  if (value.value.length === 0) {
    return <span style={{ ...cellStyle, ...mutedStyle }}>Unassigned</span>;
  }
  return (
    <span style={chipRowStyle}>
      {value.value.map((id) => (
        <span key={id} style={avatarStyle} title={id}>
          {initials(id)}
        </span>
      ))}
    </span>
  );
}

function PersonEditor({ value, config, onChange, extras }: EditorProps<"person">) {
  // TODO: replace with live workspace_memberships query once that lane lands.
  // For now we accept a prop-passed candidate list via `extras.candidates`,
  // defaulting to []; renders as a single- or multi-select stub.
  const candidates = Array.isArray(extras?.candidates)
    ? (extras!.candidates as PersonCandidate[])
    : [];

  if (config.allowMultiple) {
    return (
      <select
        multiple
        style={{ ...selectStyle, minWidth: 140 }}
        value={value.value}
        onChange={(e) => {
          const selected = Array.from(e.target.selectedOptions, (o) => o.value);
          const next: PersonValue = { type: "person", value: selected };
          onChange(next);
        }}
      >
        {candidates.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    );
  }

  return (
    <select
      style={selectStyle}
      value={value.value[0] ?? ""}
      onChange={(e) => {
        const v = e.target.value;
        const next: PersonValue = { type: "person", value: v === "" ? [] : [v] };
        onChange(next);
      }}
    >
      <option value="">— Unassigned —</option>
      {candidates.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}

export const personDef = defineProperty<"person">({
  kind: "person",
  label: "Person",
  defaultConfig: () => ({ allowMultiple: false }),
  defaultValue: () => ({ type: "person", value: [] }),
  parseValue: (raw): PersonValue => {
    if (isTaggedObject(raw, "person")) {
      const v = raw.value;
      if (Array.isArray(v) && v.every((x) => typeof x === "string")) {
        return { type: "person", value: v as string[] };
      }
    }
    return { type: "person", value: [] };
  },
  serializeValue: (value) => ({
    type: "person",
    value: Array.isArray(value.value) ? value.value.filter((s) => typeof s === "string") : [],
  }),
  components: {
    Cell: lazy(async () => ({ default: PersonCell })),
    Editor: lazy(async () => ({ default: PersonEditor })),
  },
});