import { ImageResponse } from "next/og";
import { site } from "@/config/site";

export const alt = `${site.name}: rationalize every app, defend every decision`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CATEGORIES = [
  ["Invest", "#15803d", "#dcfce7"],
  ["Tolerate", "#b45309", "#fef3c7"],
  ["Migrate", "#1d4ed8", "#dbeafe"],
  ["Eliminate", "#b91c1c", "#fee2e2"],
] as const;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#f7f8f9", color: "#15171c" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 600 }}>
          <svg width="56" height="56" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="15" fill="#111317" />
            <path d="M32 12v40M12 32h40" stroke="#fff" strokeOpacity=".38" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="43" cy="21" r="7.5" fill="#6ee7a0" />
            <circle cx="21" cy="21" r="3.5" fill="#fff" fillOpacity=".55" />
            <circle cx="21" cy="43" r="3.5" fill="#fff" fillOpacity=".55" />
            <circle cx="43" cy="43" r="3.5" fill="#fff" fillOpacity=".55" />
          </svg>
          {site.name}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 76, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2.5 }}>
            <span>Know which apps to grow,</span>
            <span>keep, move or retire.</span>
          </div>
          <div style={{ fontSize: 28, color: "#52525b" }}>TIME framework · CJIS · StateRAMP · TX-RAMP · cost and what-if</div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {CATEGORIES.map(([label, ink, bg]) => (
            <div key={label} style={{ display: "flex", padding: "10px 22px", borderRadius: 999, background: bg, color: ink, fontSize: 26, fontWeight: 600 }}>{label}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
