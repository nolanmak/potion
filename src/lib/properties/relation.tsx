/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { RelationValue } from "./types";
import { cellStyle, chipRowStyle, chipStyle, colorPalette, mutedStyle } from "./styles";
import { isTaggedObject } from "./parse";

interface RelationCandidate {
  id: string;
  title: string;
}

// Cell shows linked doc titles. Without a directory we render the page id.
// The Views/cell-polish lane will pass an `extras.titles` map.
function RelationCell({ value }: CellProps<"relation">) {
  if (value.value.length === 0) {
    return <span style={{ ...cellStyle, ...mutedStyle }}>No relations</span>;
  }
  const palette = colorPalette.blue;
  return (
    <span style={chipRowStyle}>
      {value.value.map((id) => (
        <span
          key={id}
          style={{ ...chipStyle, background: palette.bg, color: palette.fg }}
        >
          {id}
        </span>
      ))}
    </span>
  );
}

// TODO(#40): Replace this placeholder with the real relation picker UI
// (searchable list of pages in `config.targetDatabaseId`). For now this
// editor is a non-functional stub that surfaces the candidate list a
// caller passes via `extras.candidates`.
function RelationEditor({ value, onChange, extras }: EditorProps<"relation">) {
  const candidates = Array.isArray(extras?.candidates)
    ? (extras!.candidates as RelationCandidate[])
    : [];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <em style={mutedStyle}>Relation picker — see #40</em>
      <select
        multiple
        style={{ minWidth: 160, padding: 4 }}
        value={value.value}
        onChange={(e) => {
          const selected = Array.from(e.target.selectedOptions, (o) => o.value);
          const next: RelationValue = { type: "relation", value: selected };
          onChange(next);
        }}
      >
        {candidates.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </select>
    </div>
  );
}

export const relationDef = defineProperty<"relation">({
  kind: "relation",
  label: "Relation",
  defaultConfig: () => ({ targetDatabaseId: null }),
  defaultValue: () => ({ type: "relation", value: [] }),
  parseValue: (raw): RelationValue => {
    if (isTaggedObject(raw, "relation")) {
      const v = raw.value;
      if (Array.isArray(v) && v.every((x) => typeof x === "string")) {
        return { type: "relation", value: v as string[] };
      }
    }
    return { type: "relation", value: [] };
  },
  serializeValue: (value) => ({
    type: "relation",
    value: Array.isArray(value.value) ? value.value.filter((s) => typeof s === "string") : [],
  }),
  components: {
    Cell: lazy(async () => ({ default: RelationCell })),
    Editor: lazy(async () => ({ default: RelationEditor })),
  },
});