/** Used when a website has no clear colour of its own. */
export const DEFAULT_BRAND = "#2d7a68";

export const isColor = (v: string | null | undefined): v is string => /^#[0-9a-f]{6}$/i.test(v ?? "");

function mix(hex: string, ratio: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * ratio));
  return `#${ch.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** Colours of the prospect's brand, applied as CSS variables (set at runtime, so no inline style in the markup). */
export function themeVars(brand: string | null) {
  const hex = isColor(brand) ? brand : DEFAULT_BRAND;
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return {
    "--demo-brand": hex,
    "--demo-light": mix(hex, 0.28),
    "--demo-soft": mix(hex, 0.88),
    "--demo-on": lum > 0.62 ? "#111827" : "#ffffff",
  };
}
