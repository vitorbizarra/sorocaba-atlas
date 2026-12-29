import type { Camada, Escala } from "@/lib/camadas";
import Num from "./Num";

/** Legenda do dado pintado no mapa: classes de cor ou círculos, com os mesmos tamanhos e cores da tela. */
export default function Legenda({ escala, camada }: { escala: Escala; camada: Camada }) {
  const { circulos: c, classes, temVazio } = escala;
  const maior = c?.marcas[0]?.raio ?? 0;
  const altura = Math.max(2 * maior + 2, (c?.marcas.length ?? 0) * 19);
  return (
    <>
      {c && (
        <svg className="circulos" width="200" height={altura + 2} role="img" aria-label={`Círculos: ${c.marcas.map((m) => m.rotulo).join(", ")}`}>
          {c.marcas.map((m, i) => {
            const y = 10 + i * 19, topo = altura - 2 * m.raio;
            return (
              <g key={m.rotulo}>
                <circle cx={maior + 1} cy={altura - m.raio} r={m.raio} fill={c.cor} fillOpacity="0.25" stroke={c.cor} />
                <path d={`M${maior + 1} ${topo}L${2 * maior + 14} ${y}H${2 * maior + 20}`} fill="none" stroke="#7f8a99" />
                <text x={2 * maior + 26} y={y + 4.5}>{m.rotulo}</text>
              </g>
            );
          })}
        </svg>
      )}
      {c?.temZero && <p className="sem-circulo">Sem círculo: nenhum.</p>}
      <ul>
        {classes.map((k) => <li key={k.rotulo}><i style={{ background: k.cor }} /><span><Num>{k.rotulo}</Num></span></li>)}
        {temVazio && <li><i className="hachura" />{camada.vazio ?? "sem dado"}</li>}
      </ul>
    </>
  );
}
