import { ImageResponse } from "next/og";
import { siteName } from "@/lib/site";

export const alt = "Kamida Blog — JavaScript, React, Next.js";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "80px", background: "#0f172a", color: "#f8fafc" }}>
      <div style={{ fontSize: 84, fontWeight: 700 }}>{siteName}</div>
      <div style={{ fontSize: 38, marginTop: 30, color: "#93c5fd" }}>JavaScript · React · Next.js</div>
      <div style={{ fontSize: 26, marginTop: 60 }}>Notes on frontend development</div>
    </div>,
    size,
  );
}
