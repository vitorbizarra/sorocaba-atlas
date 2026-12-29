"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { AtlasData, Risco } from "@/lib/types";
import { CAMADAS, INUNDACAO, PADRAO, RISCO, TEMAS, escala, mostra, semAcento } from "@/lib/camadas";
import { comPeriodo, quando } from "@/lib/periodo";
import { procura, type Ruas } from "@/lib/ruas";
import Bairro from "./Bairro";
import Legenda from "./Legenda";
import Num from "./Num";
import Sobre from "./Sobre";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="mapa" /> });

export default function Atlas() {
  const [dados, setDados] = useState<AtlasData | null>(null);
  const [riscos, setRiscos] = useState<Risco[]>([]);
  const [erro, setErro] = useState(false);
  const [camada, setCamada] = useState(PADRAO);
  const [bairro, setBairro] = useState<string | null>(null);
  const [inundacao, setInundacao] = useState(false);
  const [risco, setRisco] = useState(false);
  const [busca, setBusca] = useState("");
  const [ruas, setRuas] = useState<Ruas | null>(null);
  const [crescente, setCrescente] = useState(false);
  const [todos, setTodos] = useState(false);
  const [estreito, setEstreito] = useState(false);
  const painel = useRef<HTMLElement>(null);
  const sobre = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const abre = async (u: string) => {
      const r = await fetch(u);
      if (!r.ok) throw new Error(u);
      return r.json();
    };
    abre("/data/atlas.json")
      .then((d: AtlasData) => {
        const q = new URLSearchParams(location.search);
        const c = q.get("camada"), b = q.get("bairro");
        if (c && CAMADAS[c]) {
          setCamada(c);
          if (CAMADAS[c].tema.id === "agua") { setInundacao(true); setRisco(true); }
        }
        if (b && d.bairros[b]) setBairro(b);
        if (q.get("ordem") === "menor") setCrescente(true);
        setDados(d);
      })
      .catch(() => setErro(true));
    abre("/data/risco.geojson")
      .then((g: GeoJSON.FeatureCollection) => setRiscos(g.features.map((f) => f.properties as Risco)))
      .catch(() => setRiscos([]));
  }, []);

  // vem antes do efeito que reescreve o endereço, porque ele apaga o #calculos
  useEffect(() => {
    if (!dados || location.hash !== "#calculos") return;
    sobre.current?.showModal();
    document.getElementById("calculos")?.scrollIntoView();
  }, [dados]);

  useEffect(() => {
    if (!dados) return;
    const q = new URLSearchParams();
    if (camada !== PADRAO) q.set("camada", camada);
    if (bairro) q.set("bairro", bairro);
    if (crescente) q.set("ordem", "menor");
    history.replaceState(null, "", q.size ? `?${q}` : location.pathname);
  }, [dados, camada, bairro, crescente]);

  // na tela pequena a cidade encolhe, e os círculos encolhem junto, no mapa e na legenda
  useEffect(() => {
    const m = matchMedia("(max-width: 860px)");
    const muda = () => setEstreito(m.matches);
    muda();
    m.addEventListener("change", muda);
    return () => m.removeEventListener("change", muda);
  }, []);

  // o índice de ruas só é baixado por quem usa a busca
  const pediuRuas = useRef(false);
  const carregaRuas = () => {
    if (pediuRuas.current) return;
    pediuRuas.current = true;
    fetch("/data/ruas.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(setRuas).catch(() => { pediuRuas.current = false; });
  };

  const troca = (id: string) => {
    if (CAMADAS[id].tema.id !== CAMADAS[camada].tema.id) {
      const agua = CAMADAS[id].tema.id === "agua";
      setInundacao(agua);
      setRisco(agua);
    }
    setCamada(id);
  };
  const escolhe = useCallback((id: string | null) => {
    setBairro(id);
    painel.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, []);

  const esc = useMemo(() => (dados ? escala(dados, camada, estreito ? 14 : undefined) : null), [dados, camada, estreito]);
  const lista = useMemo(() => {
    if (!dados) return [];
    const q = semAcento(busca.trim());
    return Object.entries(dados.bairros)
      .map(([id, b]) => ({ id, nome: b.nome, v: b[camada] as number | null }))
      .filter((l) => semAcento(l.nome).includes(q))
      .sort((a, b) => (a.v === null ? 1 : b.v === null ? -1 : (crescente ? a.v - b.v : b.v - a.v) || a.nome.localeCompare(b.nome)));
  }, [dados, camada, busca, crescente]);

  const enderecos = useMemo(() => (ruas ? procura(ruas, busca) : { achados: [], varios: false }), [ruas, busca]);

  if (erro) return <main className="aviso-geral"><p>Os dados não carregaram. Verifique a conexão e recarregue a página.</p></main>;
  const c = CAMADAS[camada];
  const texto = (s: string) => (dados ? comPeriodo(s, dados.meta) : "");
  const visiveis = todos || busca.trim() ? lista : lista.slice(0, 10);

  return (
    <main className="atlas">
      <section className="controles" aria-label="Camadas do mapa">
        <h1>Atlas de Sorocaba</h1>
        <div className="temas" role="group" aria-label="Tema">
          {TEMAS.map((t) => (
            <button key={t.id} type="button" aria-pressed={t.id === c.tema.id} onClick={() => troca(t.camadas[0].id)}>
              {t.nome}
            </button>
          ))}
        </div>
        <fieldset className="camadas">
          <legend className="oculto">Dado mostrado no mapa</legend>
          {c.tema.camadas.map((x) => (
            <label key={x.id} data-ativa={x.id === camada || undefined}>
              <input type="radio" name="camada" checked={x.id === camada} onChange={() => troca(x.id)} />{x.divergente ? texto(x.nome) : x.nome}
            </label>
          ))}
        </fieldset>
        <div className="legenda" role="group" aria-label={`Legenda: ${texto(c.nome)}`}>
          <p>{texto(c.explica)}</p>
          {dados && <p>Período: {quando(c, dados.meta)}.</p>}
          {esc && <Legenda escala={esc} camada={c} />}
        </div>
        <div className="sobreposicoes">
          <label><input type="checkbox" checked={inundacao} onChange={(e) => setInundacao(e.target.checked)} />Manchas de inundação</label>
          {inundacao && <ul>{INUNDACAO.map(([k, nome, cor]) => <li key={k}><i style={{ background: cor }} />{nome}</li>)}</ul>}
          <label><input type="checkbox" checked={risco} onChange={(e) => setRisco(e.target.checked)} />Áreas de risco vistoriadas</label>
          {risco && <ul>{RISCO.map(([k, nome, cor]) => <li key={k}><i className="ponto" style={{ background: cor }} />{nome}</li>)}</ul>}
        </div>
        <button type="button" className="link" onClick={() => sobre.current?.showModal()}>Fontes e limites dos dados</button>
      </section>

      {dados && esc ? (
        <Mapa dados={dados} camada={camada} escala={esc} bairro={bairro} mostraInundacao={inundacao} mostraRisco={risco} aoEscolher={escolhe} />
      ) : (
        <div className="mapa"><p className="mapa-aviso">Carregando os dados…</p></div>
      )}

      <aside className="painel" ref={painel} aria-label={bairro ? "Detalhes do bairro" : "Lista de bairros"}>
        {dados && bairro ? (
          <Bairro key={bairro} dados={dados} id={bairro} riscos={riscos.filter((r) => r.bairro === bairro)} aoFechar={() => escolhe(null)} />
        ) : (
          <>
            <div className="lista-topo">
              <label className="oculto" htmlFor="busca">Buscar bairro ou rua</label>
              <input id="busca" type="search" placeholder="Buscar bairro ou rua" value={busca} onFocus={carregaRuas} onChange={(e) => { carregaRuas(); setBusca(e.target.value); }} autoComplete="off" />
              <div className="lista-titulo">
                <h2>{texto(c.nome)}</h2>
                <button type="button" className="link" onClick={() => setCrescente(!crescente)}>{crescente ? "Menor primeiro" : "Maior primeiro"}</button>
              </div>
              {dados && !c.divergente && <p className="nota">Sorocaba: <Num>{mostra(camada, dados.cidade[camada] as number | null)}</Num> ({quando(c, dados.meta)})</p>}
            </div>
            <ol className="lista">
              {visiveis.map((l) => (
                <li key={l.id}>
                  <button type="button" onClick={() => escolhe(l.id)}>
                    {!esc?.circulos && <i className={l.v === null ? "hachura" : undefined} style={{ background: esc?.cor(l.v) ?? undefined }} />}<span>{l.nome}</span><span className="valor"><Num>{mostra(camada, l.v)}</Num></span>
                    <svg className="seta" viewBox="0 0 8 12" aria-hidden="true"><path d="M1.5 1.5 6 6l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                  </button>
                </li>
              ))}
            </ol>
            {visiveis.length < lista.length && <button type="button" className="mostrar" onClick={() => setTodos(true)}>Mostrar todos os bairros</button>}
            {dados && enderecos.achados.length > 0 && (
              <section className="enderecos" aria-label="Ruas encontradas">
                <h2>Ruas</h2>
                {enderecos.varios && <p className="nota">Se a rua passar por mais de um bairro, digite também o número.</p>}
                <ul className="lista">
                  {enderecos.achados.map((a) => (
                    <li key={a.rua + a.bairro}>
                      <button type="button" onClick={() => escolhe(a.bairro)}>
                        <span>{a.rua}<small>{dados.bairros[a.bairro].nome}</small></span>
                        <svg className="seta" viewBox="0 0 8 12" aria-hidden="true"><path d="M1.5 1.5 6 6l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {dados && !lista.length && !enderecos.achados.length && <p className="nota vazio">Nenhum bairro ou rua com “{busca}”. Loteamentos pequenos aparecem dentro do bairro vizinho maior.</p>}
          </>
        )}
      </aside>
      <Sobre ref={sobre} meta={dados?.meta} sexuais={dados?.cidade.crimes_sexuais_n ?? null} exemplo={dados?.bairros["jardim-leocadia"]} />
    </main>
  );
}
