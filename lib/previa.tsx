import { ImageResponse } from "next/og";

export const TAMANHO = { width: 1200, height: 630 };

/** Imagem de prévia dos links: só texto, no mesmo tom do site. */
export function previa(titulo: string, linha: string, rodape?: string) {
  const corpo = titulo.length > 26 ? 76 : titulo.length > 16 ? 92 : 112;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 96px", background: "#fff", color: "#10233f" }}>
        <div style={{ display: "flex", fontSize: corpo, lineHeight: 1.1 }}>{titulo}</div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 40, color: "#4a5b72" }}>{linha}</div>
        {rodape && <div style={{ display: "flex", marginTop: 56, paddingTop: 28, borderTop: "2px solid #cbd5e0", fontSize: 32, color: "#4a5b72" }}>{rodape}</div>}
      </div>
    ),
    TAMANHO,
  );
}
