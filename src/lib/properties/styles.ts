// Shared inline styles for property cells / editors.
// Plain objects so consumers can spread/override.

import type { CSSProperties } from "react";
import type { SelectColor } from "@/types/schema";

export const cellStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  minHeight: 20,
  fontSize: 13,
  color: "#37352f",
};

export const mutedStyle: CSSProperties = {
  color: "#9ca3af",
};

export const inputStyle: CSSProperties = {
  font: "inherit",
  color: "inherit",
  width: "100%",
  border: "1px solid #d1d5db",
  borderRadius: 4,
  padding: "4px 6px",
  background: "#fff",
  boxSizing: "border-box",
};

export const selectStyle: CSSProperties = {
  font: "inherit",
  border: "1px solid #d1d5db",
  borderRadius: 4,
  padding: "4px 6px",
  background: "#fff",
};

export const chipStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  padding: "2px 8px",
  borderRadius: 999,
  fontSize: 12,
  lineHeight: "16px",
  fontWeight: 500,
  whiteSpace: "nowrap",
};

export const chipRowStyle: CSSProperties = {
  display: "inline-flex",
  flexWrap: "wrap",
  gap: 4,
};

export const avatarStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 20,
  height: 20,
  borderRadius: "50%",
  background: "#e5e7eb",
  color: "#374151",
  fontSize: 10,
  fontWeight: 600,
};

// Light tint + readable text per palette color, used for chips.
export const colorPalette: Record<SelectColor, { bg: string; fg: string }> = {
  default: { bg: "#e5e7eb", fg: "#374151" },
  gray:    { bg: "#e5e7eb", fg: "#4b5563" },
  brown:   { bg: "#efe5dc", fg: "#7c5e3b" },
  orange:  { bg: "#fde4d0", fg: "#a3461b" },
  yellow:  { bg: "#fef3c7", fg: "#92400e" },
  green:   { bg: "#d1fae5", fg: "#065f46" },
  blue:    { bg: "#dbeafe", fg: "#1d4ed8" },
  purple:  { bg: "#e9d5ff", fg: "#6b21a8" },
  pink:    { bg: "#fbcfe8", fg: "#9d174d" },
  red:     { bg: "#fee2e2", fg: "#991b1b" },
};
