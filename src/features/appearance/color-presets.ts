export type ColorPreset = { label: string; value: string };

export const backgroundColors: ColorPreset[] = [
  { label: "Slate", value: "#4a5260" },
  { label: "Plum", value: "#6a4c61" },
  { label: "Dusty blue", value: "#7096bd" },
  { label: "Sage", value: "#c4cebb" },
  { label: "Sand", value: "#dfcdb2" },
];

export const lineColors: ColorPreset[] = [
  { label: "Slate", value: "#7d8794" },
  { label: "Plum", value: "#a0748f" },
  { label: "Dusty blue", value: "#7096bd" },
  { label: "Sage", value: "#8ea583" },
  { label: "Sand", value: "#c2a071" },
];

export function nextConnectionColor(connections: { color?: string }[] = []) {
  const presetIndex = (color?: string) => lineColors.findIndex((preset) => preset.value === color);
  const previous = connections.findLast((connection) => presetIndex(connection.color) >= 0);
  return lineColors[(presetIndex(previous?.color) + 1) % lineColors.length].value;
}
