"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { AtlasData } from "@/lib/types";
import { BASE, CAMADAS, INUNDACAO, RISCO, SEM_DADO, mostra, type Escala } from "@/lib/camadas";
import { comPeriodo } from "@/lib/periodo";
import Num from "./Num";

maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

const LIMITES: [number, number, number, number] = [-47.585, -23.60, -47.30, -23.345];

/** Quadrado de hachura diagonal que se repete sem emenda. */
function hachura() {
  const n = 12, px = new Uint8Array(n * n * 4);
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [fundo, linha] = [rgb(SEM_DADO.fundo), rgb(SEM_DADO.linha)];
  for (let i = 0; i < n * n; i++) px.set([...(((i % n) + Math.floor(i / n)) % n < 3 ? linha : fundo), 255], i * 4);
  return { width: n, height: n, data: px };
}

/** Ponto no meio de cada área de risco, porque de longe o polígono some. */
function centros(g: GeoJSON.FeatureCollection): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: g.features.map((f) => {
      const b = new maplibregl.LngLatBounds();
      for (const p of (f.geometry as GeoJSON.Polygon).coordinates[0]) b.extend(p as [number, number]);
      return { type: "Feature", properties: f.properties, geometry: { type: "Point", coordinates: b.getCenter().toArray() } };
    }),
  };
}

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
      // cores cheias, por baixo das ruas: o que se vê no mapa é a cor exata da legenda, em qualquer zoom
      const ruas = m.getStyle().layers.filter((l) => l.type === "line" && /^(tunnel|highway|railway|aeroway|road)/.test(l.id));
      for (const l of ruas) {
        if (/casing|dashline|service|transit/.test(l.id)) { m.setLayoutProperty(l.id, "visibility", "none"); continue; }
        m.setPaintProperty(l.id, "line-color", "#868686");
        m.setPaintProperty(l.id, "line-opacity", ["interpolate", ["linear"], ["zoom"], 10, 0.14, 13, 0.4, 15, 0.7]);
      }
      for (const l of m.getStyle().layers) if (/^highway-name/.test(l.id)) {
        m.setPaintProperty(l.id, "text-color", "#4d4d4d");
        m.setPaintProperty(l.id, "text-halo-color", "rgba(255,255,255,0.85)");
        m.setPaintProperty(l.id, "text-halo-width", 1.2);
      }
      if (m.getLayer("aeroway-area")) m.setLayoutProperty("aeroway-area", "visibility", "none");
      const chao = ruas[0]?.id;
      m.addImage("hachura", hachura(), { pixelRatio: 2 });
      const antes = m.getStyle().layers.find((l) => l.type === "symbol")?.id;
      // o nome da cidade ficaria por cima dos bairros; os municípios vizinhos continuam
      const cidade = m.getFilter("label_city");
      if (cidade) m.setFilter("label_city", ["all", cidade, ["!=", ["get", "name"], "Sorocaba"]] as unknown as maplibregl.FilterSpecification);
      m.addSource("bairros", { type: "geojson", data: "/data/bairros.geojson", promoteId: "id" });
      m.addSource("rotulos", { type: "geojson", data: "/data/rotulos.geojson" });
      m.addSource("inundacao", { type: "geojson", data: "/data/inundacao.geojson" });
      m.addSource("risco", { type: "geojson", data: "/data/risco.geojson" });
      m.addSource("risco-centro", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      (m.getSource("risco") as maplibregl.GeoJSONSource).getData()
        .then((g) => (mapa.current?.getSource("risco-centro") as maplibregl.GeoJSONSource | undefined)?.setData(centros(g as GeoJSON.FeatureCollection)))
        .catch(() => {});
      m.addLayer({ id: "bairros-cor", type: "fill", source: "bairros", paint: { "fill-color": BASE } }, chao ?? antes);
      m.addLayer({ id: "bairros-vazio", type: "fill", source: "bairros", filter: ["==", ["get", "id"], ""], paint: { "fill-pattern": "hachura" } }, chao ?? antes);
      m.addLayer({ id: "inundacao", type: "fill", source: "inundacao", layout: { visibility: "none" }, paint: { "fill-color": ["match", ["get", "classe"], "alta", INUNDACAO[0][2], INUNDACAO[1][2]] } }, antes);
      // contorno branco separa a mancha da cor do bairro
      m.addLayer({ id: "inundacao-linha", type: "line", source: "inundacao", layout: { visibility: "none" }, paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.3, 14, 1.2] } }, antes);
      m.addLayer({ id: "bairros-linha", type: "line", source: "bairros", paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.7, 14, 2] } }, antes);
      const grau = ["match", ["get", "grau"], RISCO[0][0], RISCO[0][2], RISCO[1][2]] as unknown as maplibregl.ExpressionSpecification;
      m.addLayer({ id: "risco", type: "fill", source: "risco", minzoom: 13.5, layout: { visibility: "none" }, paint: { "fill-color": grau } }, antes);
      m.addLayer({ id: "risco-linha", type: "line", source: "risco", minzoom: 13.5, layout: { visibility: "none" }, paint: { "line-color": "#10233f", "line-width": 1.5 } }, antes);
      m.addLayer({ id: "passagem", type: "line", source: "bairros", paint: { "line-color": "#10233f", "line-width": ["case", ["boolean", ["feature-state", "sobre"], false], 2, 0] } }, antes);
      m.addLayer({ id: "escolhido-halo", type: "line", source: "bairros", filter: ["==", ["get", "id"], ""], paint: { "line-color": "#ffffff", "line-width": 7 } }, antes);
      m.addLayer({ id: "escolhido", type: "line", source: "bairros", filter: ["==", ["get", "id"], ""], paint: { "line-color": "#10233f", "line-width": 3.5 } }, antes);
      m.addLayer({ id: "circulos", type: "circle", source: "rotulos", filter: ["==", ["get", "id"], ""], paint: { "circle-opacity": 0.8, "circle-stroke-color": "#ffffff", "circle-stroke-width": 1 } }, antes);
      m.addLayer({ id: "risco-ponto", type: "circle", source: "risco-centro", maxzoom: 13.5, layout: { visibility: "none" }, paint: { "circle-color": grau, "circle-radius": 5, "circle-stroke-color": "#10233f", "circle-stroke-width": 1.5 } }, antes);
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
        // o círculo pode passar por cima do vizinho: vale o bairro do círculo
        const id = (m.queryRenderedFeatures(e.point, { layers: ["circulos"] })[0] ?? e.features?.[0])?.properties.id as string | undefined;
        if (!id) return;
        if (id !== sobre) {
          limpa();
          sobre = id;
          m.setFeatureState({ source: "bairros", id }, { sobre: true });
        }
        const r = m.queryRenderedFeatures(e.point, { layers: ["risco", "risco-ponto"] })[0]?.properties;
        m.getCanvas().style.cursor = "pointer";
        setDica({ x: e.point.x, y: e.point.y, id, risco: r ? `${r.tipo}, risco ${String(r.grau).toLowerCase()}: ${r.local}` : undefined });
      });
      m.on("mouseleave", "bairros-cor", () => {
        limpa();
        m.getCanvas().style.cursor = "";
        setDica(null);
      });
      m.on("click", (e) => {
        const f = m.queryRenderedFeatures(e.point, { layers: ["circulos"] })[0] ?? m.queryRenderedFeatures(e.point, { layers: ["bairros-cor"] })[0];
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
    const m = mapa.current;
    if (!pronto || !m) return;
    const valores = Object.entries(dados.bairros).map(([id, b]) => [id, b[camada] as number | null] as const);
    const porBairro = (pares: (string | number)[], resto: string | number) =>
      (pares.length ? ["match", ["get", "id"], ...pares, resto] : resto) as unknown as maplibregl.ExpressionSpecification;
    const so = (ids: string[]) => ["in", ["get", "id"], ["literal", ids]] as unknown as maplibregl.FilterSpecification;
    const { circulos } = escala;
    m.setPaintProperty("bairros-cor", "fill-color", porBairro(valores.flatMap(([id, v]) => [id, escala.cor(v) ?? SEM_DADO.fundo]), BASE));
    m.setFilter("bairros-vazio", so(valores.filter(([, v]) => v === null).map(([id]) => id)));
    const comCirculo = circulos ? valores.filter((x): x is readonly [string, number] => (x[1] ?? 0) > 0) : [];
    m.setFilter("circulos", so(comCirculo.map(([id]) => id)));
    if (circulos) {
      m.setPaintProperty("circulos", "circle-color", circulos.cor);
      m.setPaintProperty("circulos", "circle-radius", porBairro(comCirculo.flatMap(([id, v]) => [id, circulos.raio(v)]), 0));
      // os menores ficam por cima
      m.setLayoutProperty("circulos", "circle-sort-key", porBairro(comCirculo.flatMap(([id, v]) => [id, -v]), 0));
    }
  }, [pronto, camada, escala, dados]);

  useEffect(() => {
    if (!pronto) return;
    for (const l of ["inundacao", "inundacao-linha"]) mapa.current?.setLayoutProperty(l, "visibility", mostraInundacao ? "visible" : "none");
    for (const l of ["risco", "risco-linha", "risco-ponto"]) mapa.current?.setLayoutProperty(l, "visibility", mostraRisco ? "visible" : "none");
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
