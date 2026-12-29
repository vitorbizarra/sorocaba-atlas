import { ImageResponse } from "next/og";

export const TAMANHO = { width: 1200, height: 630 };

/** Imagem de prévia dos links: a mesma placa de rua do site. */
export function placa(nome: string, linhas: string[]) {
  const corpo = nome.length > 26 ? 84 : nome.length > 16 ? 104 : 132;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: 48, background: "#edf1f5" }}>
        <div style={{ flex: 1, display: "flex", padding: 10, borderRadius: 36, background: "#12408f" }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 56px", borderRadius: 28, border: "8px solid #fff", color: "#fff" }}>
            <div style={{ display: "flex", fontSize: corpo, lineHeight: 1.05 }}>{nome}</div>
            {linhas.map((l) => <div key={l} style={{ display: "flex", marginTop: 20, fontSize: 40 }}>{l}</div>)}
          </div>
        </div>
      </div>
    ),
    TAMANHO,
  );
}
