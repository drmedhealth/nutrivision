import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";
export const alt = `${SITE.name}: ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Generated at build time (static export). Solid colours only. */
export default function OpengraphImage() {
  const dot = (bg: string, s: number, top: number, left: number) => (
    <div
      style={{
        position: "absolute",
        top,
        left,
        width: s,
        height: s,
        borderRadius: s,
        background: bg,
      }}
    />
  );
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#0b0f0a",
        color: "#eef5e8",
        padding: 80,
        position: "relative",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 680 }}
      >
        <div style={{ fontSize: 34, color: "#a3e635", fontWeight: 700, letterSpacing: 2 }}>
          NUTRIVISION
        </div>
        <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05, marginTop: 24 }}>
          Snap a meal. Get condition-aware coaching.
        </div>
        <div style={{ fontSize: 28, color: "#a9b7a0", marginTop: 28 }}>
          Open source · Local-first · Bring your own AI key
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 120,
          top: 155,
          width: 320,
          height: 320,
          borderRadius: 320,
          border: "6px solid #ecfccb",
          display: "flex",
        }}
      />
      {dot("#a3e635", 220, 205, 870)}
      {dot("#fb923c", 64, 150, 1060)}
      {dot("#facc15", 44, 440, 860)}
      {dot("#2dd4bf", 34, 470, 1080)}
    </div>,
    size,
  );
}
