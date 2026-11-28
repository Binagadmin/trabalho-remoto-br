import { TABELAS } from './tabelas';

const arred = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const brl = (n: number) =>
  n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Lê valores digitados no formato brasileiro: "3.500,50", "3500,5", "3500". */
export function lerReais(texto: string): number {
  let t = texto.replace(/R\$/gi, '').replace(/\s/g, '');
  if (!t) return 0;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** INSS do empregado: alíquotas progressivas, limitado ao teto. */
export function calcularInss(bruto: number): number {
  const base = Math.min(bruto, TABELAS.inss.teto);
  let total = 0;
  let anterior = 0;
  for (const f of TABELAS.inss.faixas) {
    if (base > anterior) total += (Math.min(base, f.ate) - anterior) * f.aliquota;
    anterior = f.ate;
  }
  return arred(total);
}

export interface EntradaSalario {
  bruto: number;
  dependentes?: number;
  pensao?: number;
  valeTransporte?: boolean;
  outros?: number;
}

export function calcularSalarioLiquido(e: EntradaSalario) {
  const t = TABELAS.ir;
  const bruto = e.bruto;
  const dependentes = Math.max(0, Math.floor(e.dependentes ?? 0));
  const pensao = Math.max(0, e.pensao ?? 0);
  const outros = Math.max(0, e.outros ?? 0);

  const inss = calcularInss(bruto);

  // Base do IR: vale a dedução que der a menor base (a mais vantajosa).
  const deducoesLegais = inss + dependentes * t.dependente + pensao;
  const baseLegal = bruto - deducoesLegais;
  const baseSimplificada = bruto - t.simplificado;
  const usouSimplificado = baseSimplificada < baseLegal;
  const base = Math.max(0, Math.min(baseLegal, baseSimplificada));

  const faixa = t.faixas.find((f) => base <= f.ate)!;
  const impostoTabela = Math.max(0, base * faixa.aliquota - faixa.deduzir);

  let reducao = 0;
  if (bruto <= t.isencaoAte) reducao = Math.min(impostoTabela, t.reducaoMax);
  else if (bruto < t.reducaoAte) reducao = Math.max(0, Math.min(impostoTabela, t.reducaoA - t.reducaoB * bruto));

  const ir = arred(Math.max(0, impostoTabela - reducao));
  const vt = e.valeTransporte ? arred(bruto * 0.06) : 0;
  const liquido = arred(bruto - inss - ir - vt - outros);

  return {
    bruto,
    inss,
    ir,
    vt,
    outros,
    liquido,
    baseIr: arred(base),
    usouSimplificado,
    reducao: arred(reducao),
    percentualDescontado: bruto > 0 ? ((bruto - liquido) / bruto) * 100 : 0,
  };
}
