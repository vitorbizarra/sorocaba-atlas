// Refaz as imagens do README em docs/imagens, com os dados de public/data e as cores do site.
// uso: npm run imagens [-- nomes] [-- endereço]   ex.: npm run imagens -- banner tela-crimes
// As telas precisam do site rodando em http://localhost:3000. A variável CHROME aponta outro navegador.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BASE, CRIMES, INUNDACAO, escala } from "../lib/camadas.ts";

const args = process.argv.slice(2);
const SITE = args.find((a) => a.startsWith("http")) ?? "http://localhost:3000";
const nomes = args.filter((a) => !a.startsWith("http"));
const quer = ([nome]) => !nomes.length || nomes.includes(nome);
const SAIDA = "docs/imagens";
const le = (nome) => JSON.parse(readFileSync(`public/data/${nome}`, "utf8"));
const dados = le("atlas.json"), bairros = le("bairros.geojson").features, inundacao = le("inundacao.geojson").features;
const { cidade, meta } = dados;
const total = Object.keys(dados.bairros).length;

// ---------------------------------------------------------------- mapa em SVG
const aneisDe = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).flat();
const pontos = bairros.flatMap((f) => aneisDe(f.geometry).flat());
const lim = (i, f) => pontos.reduce((a, p) => f(a, p[i]), pontos[0][i]);
const [x0, x1, y0, y1] = [lim(0, Math.min), lim(0, Math.max), lim(1, Math.min), lim(1, Math.max)];
// um grau de longitude é mais curto que um de latitude fora do equador
const kx = Math.cos((((y0 + y1) / 2) * Math.PI) / 180);
const LARG = 1000, k = LARG / ((x1 - x0) * kx), ALT = (y1 - y0) * k;
const caminho = (g) => aneisDe(g).map((r) => `M${r.map((p) => `${((p[0] - x0) * kx * k).toFixed(1)} ${((y1 - p[1]) * k).toFixed(1)}`).join("L")}Z`).join("");
function mapa(cor, largura, extra = "") {
  const formas = bairros.map((f) => `<path d="${caminho(f.geometry)}" fill="${cor(f.properties.id)}"/>`).join("");
  return `<svg width="${largura}" viewBox="0 0 ${LARG} ${ALT}" fill-rule="evenodd" stroke="#fff" stroke-width="1.6"><defs><pattern id="h" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="9" height="9" fill="#f6f6f6"/><path d="M0 0H9" stroke="#a3a3a3" stroke-width="3"/></pattern></defs>${formas}${extra}</svg>`;
}
const porCamada = (id) => {
  const e = escala(dados, id);
  return { ...e, pinta: (b) => e.cor(dados.bairros[b][id]) ?? "url(#h)" };
};

const pagina = (w, h, corpo) => ({ w, h, html: `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;500;600&display=block"><style>
*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;position:relative;overflow:hidden;background:#fff;color:#10233f;font:400 18px/1.4 "IBM Plex Sans"}
h1{font-weight:600;letter-spacing:-.02em;line-height:1.05}h2{font-size:23px;font-weight:600;line-height:1.25}p{color:#4a5b72}text{font-family:"IBM Plex Sans";fill:#10233f}.abs{position:absolute}
.cx{position:absolute;border:1px solid #cbd5e0;border-radius:4px;background:#fff;padding:14px 18px}.cx b{display:block;font-weight:600;font-size:19px}.cx span{display:block;color:#4a5b72;font-size:16px;line-height:1.35}
.cx code{display:block;font:400 16px/1.75 "IBM Plex Mono";color:#10233f}.t{position:absolute;font-weight:600;font-size:17px;color:#4a5b72}</style>${corpo}` });

/** Os quatro desenhos, em português ou em inglês. */
function desenha(en) {
const t = (pt, ingles) => (en ? ingles : pt);
const n = (v) => new Intl.NumberFormat(t("pt-BR", "en-US"), { maximumFractionDigits: 1 }).format(v);
const MES = t("jan fev mar abr mai jun jul ago set out nov dez", "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec").split(" ");
const mesAno = (m) => `${MES[Number(m.slice(5)) - 1]}${t("/", " ")}${m.slice(0, 4)}`;
const PERIODO = `${mesAno(meta.meses[0])} ${t("a", "to")} ${mesAno(meta.meses.at(-1))}`;
// os rótulos das classes vêm prontos do site, em português
const rotulo = (s) => (en ? s.replace(/[.,]/g, (c) => (c === "." ? "," : ".")).replace(/^menos de (.+)$/, "under $1").replace(/^(.+) ou mais$/, "$1 or more") : s);
const TIPOS = { furto: "Thefts", agressao: "Assaults", veiculo: "Stolen vehicles", roubo: "Robberies", transito: "Traffic victims", drogas: "Drugs and weapons", vida: "Crimes against life" };

// ---------------------------------------------------------------- banner
const banner = pagina(1280, 420, `
<div class="abs" style="left:64px;top:118px;width:580px"><h1 style="font-size:68px">Atlas de Sorocaba</h1>
<p style="font-size:25px;margin-top:22px;line-height:1.35">${t(`População, renda, crimes e áreas inundáveis em cada um dos ${total} bairros da cidade.`, `Population, income, crime and flood-prone areas in the ${total} neighborhoods of Sorocaba, Brazil.`)}</p></div>
<div class="abs" style="left:700px;top:-42px">${mapa(porCamada("densidade").pinta, 560)}</div>`);

// ---------------------------------------------------------------- seis mapas
const MAPAS = [["densidade", t("Moradores por km²", "Residents per km²")], ["idade_mediana", t("Idade mediana", "Median age")], ["renda", t("Renda média", "Average income")], ["crimes", t("Crimes por mil moradores", "Crimes per 1,000 residents")], ["arvores", t("Ruas com árvores", "Streets with trees")]];
const amostra = (cores, a, b) => `<div style="display:flex;margin:10px 0 4px">${cores.map((c) => `<i style="flex:1;height:12px;background:${c}"></i>`).join("")}</div><div style="display:flex;justify-content:space-between;font-size:16px;color:#4a5b72"><span>${a}</span><span>${b}</span></div>`;
const quadros = MAPAS.map(([id, nome]) => {
  const e = porCamada(id);
  return `<div><h2>${nome}</h2>${amostra(e.classes.map((c) => c.cor), rotulo(e.classes[0].rotulo), rotulo(e.classes.at(-1).rotulo))}<div style="margin-top:14px">${mapa(e.pinta, 350)}</div></div>`;
});
const manchas = [...inundacao].reverse().map((f) => `<path d="${caminho(f.geometry)}" fill="${INUNDACAO.find((i) => i[0] === f.properties.classe)[2]}" stroke="none"/>`).join("");
quadros.push(`<div><h2>${t("Áreas inundáveis", "Flood-prone areas")}</h2>${amostra(INUNDACAO.map((i) => i[2]).reverse(), t("chance média", "medium chance"), t("chance alta", "high chance"))}<div style="margin-top:14px">${mapa(() => BASE, 350, manchas)}</div></div>`);
const altoQuadro = Math.ceil(110 + (350 * ALT) / LARG);
const mapas = pagina(1200, 80 + altoQuadro * 2 + 36, `<div style="padding:40px;display:grid;grid-template-columns:repeat(3,350px);gap:36px 35px">${quadros.join("")}</div>`);

// ---------------------------------------------------------------- gráficos
// faixas de dez anos: o Censo separa os mais novos de cinco em cinco, o que deformaria a pirâmide
const dez = (v) => [v[0] + v[1], v[2] + v[3], v[4] + v[5], ...v.slice(6)];
const FAIXAS = ["0 a 9", "10 a 19", "20 a 29", "30 a 39", "40 a 49", "50 a 59", "60 a 69", t("70 ou mais", "70 or over")].map((f) => t(f, f.replace(" a ", " to ")));
const [H, M] = [dez(cidade.homens), dez(cidade.mulheres)], maxIdade = Math.max(...H, ...M);
const barra = (x, y, w, h, cor, lado) => {
  const r = Math.min(4, w), s = lado === "e" ? -1 : 1;
  return `<path d="M${x} ${y}h${s * (w - r)}q${s * r} 0 ${s * r} ${r}v${h - 2 * r}q0 ${r} ${-s * r} ${r}h${-s * (w - r)}z" fill="${cor}"/>`;
};
const piramide = FAIXAS.map((f, i) => {
  const y = 40 + (7 - i) * 38, h = (H[i] / maxIdade) * 150, m = (M[i] / maxIdade) * 150;
  return `${barra(222, y, h, 26, "#257de0", "e")}${barra(328, y, m, 26, "#f47230", "d")}<text x="275" y="${y + 19}" text-anchor="middle" font-size="16">${f}</text>
<text x="${214 - h}" y="${y + 19}" text-anchor="end" font-size="15">${n(Math.round(H[i] / 1000))}</text><text x="${336 + m}" y="${y + 19}" font-size="15">${n(Math.round(M[i] / 1000))}</text>`;
}).join("");
const tipos = CRIMES.map(([id, nome]) => [t(nome, TIPOS[id]), cidade.tipos[id]]).sort((a, b) => b[1] - a[1]);
const barras = tipos.map(([nome, v], i) => `<text x="200" y="${59 + i * 43}" text-anchor="end" font-size="16">${nome}</text>${barra(212, 40 + i * 43, (v / tipos[0][1]) * 240, 26, "#b52f36", "d")}<text x="${220 + (v / tipos[0][1]) * 240}" y="${59 + i * 43}" font-size="16">${n(v)}</text>`).join("");
const passo = 1064 / cidade.mensal.length, topo = Math.ceil(Math.max(...cidade.mensal) / 500) * 500;
const altura = (v) => (v / topo) * 200;
const pico = cidade.mensal.indexOf(Math.max(...cidade.mensal)), piso = cidade.mensal.indexOf(Math.min(...cidade.mensal));
const linhas = Array.from({ length: topo / 500 + 1 }, (_, i) => `<path d="M56 ${230 - altura(i * 500)}H1120" stroke="${i ? "#e3e8ed" : "#4a5b72"}"/><text x="46" y="${235 - altura(i * 500)}" text-anchor="end" font-size="15" style="fill:#4a5b72">${n(i * 500)}</text>`).join("");
const colunas = cidade.mensal.map((v, i) => {
  const x = 56 + i * passo + passo * 0.2, w = passo * 0.6, h = altura(v), [a, m] = meta.meses[i].split("-");
  return `<path d="M${x} 230v${-(h - 4)}q0 -4 4 -4h${w - 8}q4 0 4 4v${h - 4}z" fill="#b52f36"/><text x="${x + w / 2}" y="252" text-anchor="middle" font-size="15">${MES[m - 1]}</text>${i === 0 || m === "01" ? `<text x="${x}" y="276" font-size="16" font-weight="600">${a}</text>` : ""}${i === pico || i === piso ? `<text x="${x + w / 2}" y="${222 - h}" text-anchor="middle" font-size="16" font-weight="600" stroke="#fff" stroke-width="5" paint-order="stroke">${n(v)}</text>` : ""}`;
}).join("");
const chave = (cor, t) => `<span style="display:inline-flex;align-items:center;gap:8px;margin-right:20px"><i style="width:14px;height:14px;border-radius:3px;background:${cor}"></i>${t}</span>`;
const graficos = pagina(1200, 880, `
<div class="abs" style="left:40px;top:36px;width:550px"><h2>${t("Quem mora em Sorocaba", "Who lives in Sorocaba")}</h2><p style="font-size:16px">${t("Milhares de moradores por idade, Censo 2022", "Thousands of residents by age, 2022 Census")}</p><p style="font-size:16px;margin-top:8px">${chave("#257de0", t("Homens", "Men"))}${chave("#f47230", t("Mulheres", "Women"))}</p><svg width="550" height="350" style="margin-top:-24px">${piramide}</svg></div>
<div class="abs" style="left:640px;top:36px;width:540px"><h2>${t("O que foi registrado", "What was reported")}</h2><p style="font-size:16px">${t("Ocorrências de", "Incidents from")} ${PERIODO}</p><svg width="540" height="350" style="margin-top:10px">${barras}</svg></div>
<div class="abs" style="left:40px;top:506px;width:1130px"><h2>${t("Ocorrências por mês", "Incidents per month")}</h2><p style="font-size:16px">${t("Furtos, roubos, veículos, agressões e crimes contra a vida. Os meses recentes ainda podem ser corrigidos pela SSP.", "Thefts, robberies, stolen vehicles, assaults and crimes against life. Recent months may still be revised by the source.")}</p><svg width="1130" height="290" style="margin-top:6px">${linhas}${colunas}</svg></div>`);

// ---------------------------------------------------------------- arquitetura
const fontes = [["IBGE", t("Censo, renda, endereços", "census and addresses")], ["SSP-SP", t("boletins de ocorrência", "police reports")], [t("SGB e IPT", "SGB and IPT"), t("inundação e risco", "floods and hazards")], [t("Prefeitura", "City hall"), t("loteamentos", "subdivisions")], ["OpenStreetMap", t("nomes com acento", "accented names")]];
const arquivos = ["atlas.json", "bairros.geojson", "rotulos.geojson", "inundacao.geojson", "risco.geojson", "ruas.json"];
const arquitetura = pagina(1200, 620, `
<div class="t" style="left:40px;top:34px">${t("Fontes públicas", "Public sources")}</div><div class="t" style="left:350px;top:34px">${t("Pipeline em Python", "Python pipeline")}</div><div class="t" style="left:640px;top:34px">public/data</div><div class="t" style="left:930px;top:34px">${t("Site", "Website")}</div>
<svg class="abs" style="left:0;top:0" width="1200" height="620" fill="none" stroke="#677a8e" stroke-width="1.8"><defs><marker id="s" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#677a8e" stroke="none"/></marker></defs>
${fontes.map((_, i) => `<path d="M270 ${114 + i * 92}H310"/>`).join("")}<path d="M310 114V482"/><path d="M310 144H346" marker-end="url(#s)"/>
<path d="M455 212V254" marker-end="url(#s)"/><path d="M560 330H636" marker-end="url(#s)"/>
<path d="M850 150H926" marker-end="url(#s)"/><path d="M850 330H926" marker-end="url(#s)"/><path d="M1045 216V254" marker-end="url(#s)"/><path d="M850 532H1045V430" marker-end="url(#s)"/></svg>
${fontes.map(([a, b], i) => `<div class="cx" style="left:40px;top:${76 + i * 92}px;width:230px;height:76px"><b>${a}</b><span>${b}</span></div>`).join("")}
<div class="cx" style="left:350px;top:76px;width:210px;height:136px"><b>baixa.py</b><span>${t("busca só o que mudou e recorta Sorocaba", "fetches only what changed and clips Sorocaba")}</span></div>
<div class="cx" style="left:350px;top:258px;width:210px;height:144px"><b>build.py</b><span>${t("monta os bairros e calcula os indicadores", "builds the neighborhoods and computes the indicators")}</span></div>
<div class="cx" style="left:640px;top:76px;width:210px;height:326px"><b>${t("Seis arquivos", "Six files")}</b><span style="margin-bottom:14px">${t("versionados no Git", "tracked in Git")}</span>${arquivos.map((a) => `<code>${a}</code>`).join("")}</div>
<div class="cx" style="left:930px;top:76px;width:230px;height:140px"><b>${t("Build do Next.js", "Next.js build")}</b><span>${total} ${t("páginas de bairro, imagens de prévia e sitemap", "neighborhood pages, preview images and sitemap")}</span></div>
<div class="cx" style="left:930px;top:258px;width:230px;height:168px"><b>${t("Navegador", "Browser")}</b><span>${t("mapa com MapLibre, comparação e busca de ruas, sem servidor próprio", "MapLibre map, comparison and street search, with no backend")}</span></div>
<div class="cx" style="left:640px;top:494px;width:210px;height:76px"><b>OpenFreeMap</b><span>${t("mapa de fundo", "basemap")}</span></div>`);

return { banner, mapas, graficos, arquitetura };
}

// ---------------------------------------------------------------- Chrome, pelo protocolo de depuração
const CHROME = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((c) => c && existsSync(c));
if (!CHROME) throw new Error("Chrome não encontrado. Defina a variável CHROME com o caminho dele.");
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const perfil = mkdtempSync(join(tmpdir(), "atlas-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${perfil}`, "--hide-scrollbars", "--no-first-run", "--lang=pt-BR", "--enable-unsafe-swiftshader", "about:blank"], { stdio: "ignore" });

async function conecta() {
  const porta = join(perfil, "DevToolsActivePort");
  for (let i = 0; i < 100 && !existsSync(porta); i++) await espera(100);
  await espera(200);
  const abas = await (await fetch(`http://127.0.0.1:${readFileSync(porta, "utf8").split("\n")[0]}/json`)).json();
  const ws = new WebSocket(abas.find((a) => a.type === "page").webSocketDebuggerUrl);
  await new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = erro; });
  const pedidos = new Map();
  let id = 0;
  ws.onmessage = ({ data }) => {
    const r = JSON.parse(data), p = pedidos.get(r.id);
    if (p) r.error ? p[1](new Error(r.error.message)) : p[0](r.result);
  };
  return (method, params = {}) => new Promise((...p) => { pedidos.set(++id, p); ws.send(JSON.stringify({ id, method, params })); });
}

try {
  const cdp = await conecta();
  const roda = async (expression) => {
    const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const tamanho = (width, height, mobile = false) => cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile });
  const grava = async (nome) => {
    const { data } = await cdp("Page.captureScreenshot", { format: "webp", quality: 88 });
    writeFileSync(`${SAIDA}/${nome}.webp`, Buffer.from(data, "base64"));
    console.log(`${SAIDA}/${nome}.webp`);
  };
  /** O mapa de fundo chega em pedaços: espera 2 s seguidos sem pedido novo, até 25 s. */
  const assenta = async () => {
    let antes = -1, parado = 0;
    for (let t = 0; t < 50 && parado < 4; t++) {
      await espera(500);
      const agora = await roda("document.readyState === 'complete' ? performance.getEntriesByType('resource').length : -1");
      parado = agora === antes && agora > 0 ? parado + 1 : 0;
      antes = agora;
    }
  };
  mkdirSync(SAIDA, { recursive: true });
  await cdp("Page.enable");
  const { frameTree } = await cdp("Page.getFrameTree");

  for (const [nome, { w, h, html }] of [...Object.entries(desenha(false)), ...Object.entries(desenha(true)).map(([nome, p]) => [`${nome}-en`, p])].filter(quer)) {
    await tamanho(w, h);
    await cdp("Page.setDocumentContent", { frameId: frameTree.frame.id, html });
    await espera(700);
    await roda("document.fonts.ready.then(() => true)");
    await grava(nome);
  }

  const busca = `(() => { const i = document.querySelector("#busca"); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "Av. Itavuvu 1500"); i.dispatchEvent(new Event("input", { bubbles: true })); })()`;
  const TELAS = [
    ["tela-inicio", "/", 1440, 860], ["tela-bairro", "/?camada=renda&bairro=parque-campolim", 1440, 860],
    ["tela-crimes", "/?camada=crimes", 1440, 860], ["tela-alagamento", "/?camada=inund_dom", 1440, 860], ["tela-busca", "/", 1440, 860, busca],
    ["celular-mapa", "/?camada=idade_mediana", 390, 800], ["celular-bairro", "/bairro/centro", 390, 800],
  ];
  for (const [nome, url, w, h, acao] of TELAS.filter(quer)) {
    await tamanho(w, h, w < 500);
    const { errorText } = await cdp("Page.navigate", { url: SITE + url });
    if (errorText) throw new Error(`${SITE} não respondeu (${errorText}). Rode "npm run build" e "npm start" antes.`);
    await assenta();
    if (acao) { await roda(acao); await espera(2500); }
    await grava(nome);
  }
  await cdp("Browser.close").catch(() => {});
} finally {
  chrome.kill();
  await espera(800);
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); } catch { /* o Windows às vezes segura o perfil; é pasta temporária */ }
}
