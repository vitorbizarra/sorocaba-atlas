import type { Ref } from "react";
import type { Lugar, Meta } from "@/lib/types";
import { periodo } from "@/lib/periodo";

const n = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

type Props = { ref: Ref<HTMLDialogElement>; meta?: Meta; sexuais: number | null; exemplo?: Lugar };

export default function Sobre({ ref, meta, sexuais, exemplo }: Props) {
  return (
    <dialog ref={ref} className="sobre" aria-labelledby="sobre-titulo" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div>
        <h2 id="sobre-titulo">Fontes e limites dos dados</h2>
        <h3>Os bairros</h3>
        <p>O IBGE não tem limites oficiais de bairro para Sorocaba. Aqui, cada setor do Censo entrou no bairro mais citado nos endereços dele, conferido com o <a href="https://planejamento.sorocaba.sp.gov.br/mapas-camadas-simples-consulta/">mapa de loteamentos da prefeitura</a>.{meta && ` Os dois concordam em ${n.format(meta.loteamentos)}% dos endereços que deu para comparar.`} Os contornos são aproximados e podem diferir do uso local. Áreas com menos de {meta?.minPop ?? 400} moradores foram somadas ao vizinho.</p>
        <h3>População, renda e estrutura</h3>
        <p>Censo Demográfico 2022, <a href="https://www.ibge.gov.br/estatisticas/sociais/populacao/22827-censo-demografico-2022.html">IBGE</a>. Escolas, locais de saúde, templos e obras vêm do cadastro de endereços do mesmo Censo. O bairro pode ter mudado desde então.</p>
        <h3>Crimes</h3>
        <p>Boletins de ocorrência da <a href="https://www.ssp.sp.gov.br/estatistica/consultas">Secretaria da Segurança Pública de São Paulo</a>{meta && `, de ${periodo(meta)}`}. {meta && `${n.format(meta.porCoordenada)}% foram localizados pela coordenada e ${n.format(meta.localizados - meta.porCoordenada)}% pelo nome do bairro escrito no boletim. Os outros ${n.format(100 - meta.localizados)}% não puderam ser localizados e ficaram fora dos bairros.`}</p>
        {meta && <p>O local é aproximado. Nos boletins que trazem coordenada e nome de bairro, os dois apontam o mesmo bairro em {n.format(meta.nomeIgual)}% dos casos, e o mesmo ou um vizinho em {n.format(meta.nomeVizinho)}%. Diferenças pequenas entre bairros próximos podem não ser reais.</p>}
        {meta && <p>A taxa por morador não aparece em bairros com menos de {n.format(meta.minPopTaxa)} moradores, onde poucos casos já a fariam disparar.</p>}
        <p>Só entram casos registrados. Mais boletins pode significar mais crime ou mais denúncia. Os meses recentes ainda podem ser corrigidos pela secretaria.</p>
        {sexuais !== null && <p>Os {n.format(sexuais)} registros de estupro do período não aparecem nos bairros. A secretaria oculta o local para proteger as vítimas.</p>}
        <h3>Alagamento e risco</h3>
        <p>As manchas são da carta de suscetibilidade do IPT e do <a href="https://geoportal.sgb.gov.br">Serviço Geológico do Brasil</a>. Elas mostram onde o relevo favorece a inundação de rios e córregos, e não onde já alagou. Alagamento por falha de drenagem na rua pode ficar de fora. As áreas de risco foram vistoriadas em outubro de 2023.</p>
        <p>Em emergência, ligue 199 (Defesa Civil) ou 193 (Bombeiros).</p>
        <h3 id="calculos">Como calculamos</h3>
        {meta && <p><strong>Taxa de crimes.</strong> O total soma os {meta.meses.length} meses do período. A taxa é a média de um ano para cada mil moradores do Censo 2022.{exemplo && exemplo.crimes !== null && <Conta b={exemplo} meses={meta.meses.length} />}</p>}
        <p><strong>O que entra na soma.</strong> Furtos, roubos, veículos, agressões e crimes contra a vida. Vítimas no trânsito, drogas e armas aparecem à parte e não contam no total nem na taxa geral.</p>
        <p><strong>Cores do mapa.</strong> Nas taxas e médias, cada cor reúne uma quantidade parecida de bairros. O tom mais escuro quer dizer “entre os valores mais altos da cidade”, e não “perigoso”. A variação dos crimes usa faixas fixas, e os totais aparecem em círculos.</p>
        <p><strong>Renda.</strong> É a média dos setores do Censo no bairro. Setores com mais responsáveis por domicílio pesam mais. O valor é aproximado.</p>
        <form method="dialog"><button type="submit" className="botao">Fechar</button></form>
      </div>
    </dialog>
  );
}

/** A conta da taxa com números reais, para o leitor poder refazer. */
function Conta({ b, meses }: { b: Lugar; meses: number }) {
  const total = b.crimes_n as number;
  return <> No {b.nome}, são {n.format(total)} ocorrências ÷ {meses} meses × 12 = {n.format((total / meses) * 12)} por ano. Dividindo por {n.format(b.populacao as number)} moradores e multiplicando por mil, a taxa é {n.format(b.crimes as number)}.</>;
}
