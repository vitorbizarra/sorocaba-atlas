import type { Metadata } from "next";
import { preload } from "react-dom";
import "maplibre-gl/dist/maplibre-gl.css";
import Atlas from "@/components/Atlas";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  preload("/data/atlas.json", { as: "fetch", crossOrigin: "anonymous" });
  return <Atlas />;
}
