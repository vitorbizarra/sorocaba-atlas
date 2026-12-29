"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { AtlasData } from "@/lib/types";
import { CAMADAS, mostra, type Escala } from "@/lib/camadas";
import { comPeriodo } from "@/lib/periodo";
import Num from "./Num";

maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

const LIMITES: [number, number, number, number] = [-47.585, -23.60, -47.30, -23.345];

type Props = {
  dados: AtlasData;
  camada: string;
  escala: Escala;
  bairro: string | null;
  mostraInundacao: boolean;
  mostraRisco: boolean;
  aoEscolher: (id: string | null) => void;
};

export default function Mapa({ dados, camada, escala, bairro, mostraInundacao, mostraRisco, aoEscolher }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const mapa = useRef<maplibregl.Map | null>(null);
  const [pronto, setPronto] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [dica, setDica] = useState<{ x: number; y: number; id: string; risco?: string } | null>(null);
  const escolher = useRef(aoEscolher);
  escolher.current = aoEscolher;

  useEffect(() => {
    if (!caixa.current) return;
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({
        container: caixa.current,
        style: "https://tiles.openfreemap.org/styles/positron",
        bounds: LIMITES,
        fitBoundsOptions: { padding: 12 },
        minZoom: 9.5,
        maxZoom: 17,
        attributionControl: { compact: true, customAttribution: "IBGE, SSP-SP, SGB/IPT" },
        dragRotate: false,
        pitchWithRotate: false,
      });
    } catch {
      setFalhou(true);
      return;
    }
    mapa.current = m;
    m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    m.addControl(new maplibregl.ScaleControl({ maxWidth: 90, unit: "metric" }), "top-left");

    // style.load dispara assim que o estilo chega; load esperaria todo o mapa de fundo
    m.once("style.load", () => {
      for (const l of m.getStyle().layers) if (/^(label_other|label_village|label_town|highway-shield|road_shield|water_name|waterway_line_label)/.test(l.id)) m.setLayoutProperty(l.id, "visibility", "none");
      // no mapa de fundo, água em azul e vegetação em verde
      for (const [id, tipo, cor] of [["water", "fill", "#a9cde6"], ["waterway", "line", "#a9cde6"], ["park", "fill", "#d5e6d0"], ["landcover_wood", "fill", "#cfe2ca"]] as const)
        if (m.getLayer(id)) m.setPaintProperty(id, `${tipo}-color`, cor);
      const antes = m.getStyle().layers.find((l) => l.type === "symbol")?.id;
      // o nome da cidade ficaria por cima dos bairros; os municípios vizinhos continuam
      const cidade = m.getFilter("label_city");
      if (cidade) m.setFilter("label_city", ["all", cidade, ["!=", ["get", "name"], "Sorocaba"]] as unknown as maplibregl.FilterSpecification);
      m.addSource("bairros", { type: "geojson", data: "/data/bairros.geojson", promoteId: "id" });
      m.addSource("rotulos", { type: "geojson", data: "/data/rotulos.geojson" });
      m.addSource("inundacao", { type: "geojson", data: "/data/inundacao.geojson" });
      m.addSource("risco", { type: "geojson", data: "/data/risco.geojson" });
      m.addLayer({ id: "bairros-cor", type: "fill", source: "bairros", paint: { "fill-color": "#e6e8eb", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0.88, 13, 0.72, 15.5, 0.45] } }, antes);
      m.addLayer({ id: "inundacao", type: "fill", source: "inundacao", layout: { visibility: "none" }, paint: { "fill-color": ["match", ["get", "classe"], "alta", "#123c9c", "#3f74d9"], "fill-opacity": ["match", ["get", "classe"], "alta", 0.75, 0.55] } }, antes);
      m.addLayer({ id: "bairros-linha", type: "line", source: "bairros", paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.7, 14, 2] } }, antes);
      m.addLayer({ id: "risco", type: "fill", source: "risco", layout: { visibility: "none" }, paint: { "fill-color": "#f2a600", "fill-opacity": 0.9 } }, antes);
      m.addLayer({ id: "risco-linha", type: "line", source: "risco", layout: { visibility: "none" }, paint: { "line-color": "#10233f", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 4, 14, 1.5] } }, antes);
      m.addLayer({ id: "passagem", type: "line", source: "bairros", paint: { "line-color": "#10233f", "line-width": ["case", ["boolean", ["feature-state", "sobre"], false], 2, 0] } }, antes);
      m.addLayer({ id: "escolhido-halo", type: "line", source: "bairros", filter: ["==", ["get", "id"], ""], paint: { "line-color": "#ffffff", "line-width": 7 } }, antes);
      m.addLayer({ id: "escolhido", type: "line", source: "bairros", filter: ["==", ["get", "id"], ""], paint: { "line-color": "#10233f", "line-width": 3.5 } }, antes);
      m.addLayer({
        id: "nomes", type: "symbol", source: "rotulos", minzoom: 11.2,
        layout: { "text-field": ["get", "nome"], "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 11, 10.5, 15, 15], "text-max-width": 7, "symbol-sort-key": ["-", 0, ["get", "pop"]], "text-padding": 4 },
        paint: { "text-color": "#10233f", "text-halo-color": "rgba(255,255,255,0.92)", "text-halo-width": 1.6 },
      });

      let sobre: string | null = null;
      const limpa = () => {
        if (sobre) m.setFeatureState({ source: "bairros", id: sobre }, { sobre: false });
        sobre = null;
      };
      m.on("mousemove", "bairros-cor", (e) => {
        const id = e.features?.[0]?.properties.id as string | undefined;
        if (!id) return;
        if (id !== sobre) {
          limpa();
          sobre = id;
          m.setFeatureState({ source: "bairros", id }, { sobre: true });
        }
        const r = m.queryRenderedFeatures(e.point, { layers: ["risco"] })[0]?.properties;
        m.getCanvas().style.cursor = "pointer";
        setDica({ x: e.point.x, y: e.point.y, id, risco: r ? `${r.tipo}, risco ${String(r.grau).toLowerCase()}: ${r.local}` : undefined });
      });
      m.on("mouseleave", "bairros-cor", () => {
        limpa();
        m.getCanvas().style.cursor = "";
        setDica(null);
      });
      m.on("click", (e) => {
        const f = m.queryRenderedFeatures(e.point, { layers: ["bairros-cor"] })[0];
        escolher.current(f ? (f.properties.id as string) : null);
      });
      setPronto(true);
    });

    return () => {
      mapa.current = null;
      setPronto(false);
      m.remove();
    };
  }, []);

  useEffect(() => {
    if (!pronto) return;
    const pares = Object.entries(dados.bairros).flatMap(([id, b]) => [id, escala.cor(b[camada] as number | null)]);
    mapa.current?.setPaintProperty("bairros-cor", "fill-color", ["match", ["get", "id"], ...pares, "#e6e8eb"] as unknown as maplibregl.ExpressionSpecification);
  }, [pronto, camada, escala, dados]);

  useEffect(() => {
    if (!pronto) return;
    mapa.current?.setLayoutProperty("inundacao", "visibility", mostraInundacao ? "visible" : "none");
    for (const l of ["risco", "risco-linha"]) mapa.current?.setLayoutProperty(l, "visibility", mostraRisco ? "visible" : "none");
  }, [pronto, mostraInundacao, mostraRisco]);

  useEffect(() => {
    const m = mapa.current;
    if (!pronto || !m) return;
    for (const l of ["escolhido", "escolhido-halo"]) m.setFilter(l, ["==", ["get", "id"], bairro ?? ""]);
    if (!bairro) return;
    let vivo = true;
    (m.getSource("bairros") as maplibregl.GeoJSONSource).getData().then((gj) => {
      const f = (gj as GeoJSON.FeatureCollection).features.find((x) => x.properties?.id === bairro);
      if (!vivo || !f) return;
      const b = new maplibregl.LngLatBounds();
      const anda = (c: unknown): void => {
        if (Array.isArray(c) && typeof c[0] === "number") b.extend(c as [number, number]);
        else if (Array.isArray(c)) c.forEach(anda);
      };
      anda((f.geometry as GeoJSON.Polygon).coordinates);
      const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      m.fitBounds(b, { padding: 70, maxZoom: 14, duration: calmo ? 0 : 700 });
    });
    return () => {
      vivo = false;
    };
  }, [pronto, bairro]);

  const d = dica && dados.bairros[dica.id];
  return (
    <div className="mapa">
      <div ref={caixa} className="mapa-tela" role="region" aria-label="Mapa dos bairros de Sorocaba" />
      {!pronto && !falhou && <p className="mapa-aviso">Carregando o mapa…</p>}
      {falhou && <p className="mapa-aviso">Este navegador não conseguiu abrir o mapa (WebGL desligado). A lista de bairros continua funcionando.</p>}
      {dica && d && (
        <div className="dica" style={{ left: dica.x, top: dica.y }} data-esquerda={dica.x > (caixa.current?.clientWidth ?? 0) - 260 || undefined}>
          <strong>{d.nome}</strong>
          <span>{comPeriodo(CAMADAS[camada].nome, dados.meta)}: <Num>{mostra(camada, d[camada] as number | null)}</Num></span>
          {dica.risco && <span>{dica.risco}</span>}
        </div>
      )}
    </div>
  );
}
