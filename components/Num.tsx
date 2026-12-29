const VALOR = /([+−]?(?:R\$ )?\d[\d.,]*%?)/;

/** Mostra em fonte mono só os números de um valor: "1.900 a 4.100", "R$ 2.937", "poucos moradores". */
export default function Num({ children }: { children: string }) {
  return children.split(VALOR).map((t, i) => (i % 2 ? <span key={i} className="num">{t}</span> : t));
}
