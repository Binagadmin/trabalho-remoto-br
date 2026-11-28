/**
 * TABELAS OFICIAIS USADAS NAS CALCULADORAS
 *
 * Este é o ÚNICO arquivo que precisa ser atualizado quando as tabelas mudam
 * (normalmente todo mês de janeiro). Depois de mudar os valores, atualize também
 * `atualizadoEm` e `ano`: a data aparece nas páginas das calculadoras.
 *
 * Fontes a conferir: Receita Federal (tabela do IRRF) e Portaria Interministerial
 * do INSS / Ministério da Previdência (faixas e teto do INSS).
 */
export const TABELAS = {
  ano: 2026,
  atualizadoEm: '25 de novembro de 2026',
  salarioMinimo: 1621.0,

  inss: {
    teto: 8475.55,
    // Cada alíquota vale só para a parte do salário dentro da faixa.
    faixas: [
      { ate: 1621.0, aliquota: 0.075 },
      { ate: 2902.84, aliquota: 0.09 },
      { ate: 4354.27, aliquota: 0.12 },
      { ate: 8475.55, aliquota: 0.14 },
    ],
  },

  ir: {
    // Tabela progressiva mensal: imposto = base x alíquota - parcela a deduzir.
    faixas: [
      { ate: 2428.8, aliquota: 0, deduzir: 0 },
      { ate: 2826.65, aliquota: 0.075, deduzir: 182.16 },
      { ate: 3751.05, aliquota: 0.15, deduzir: 394.16 },
      { ate: 4664.68, aliquota: 0.225, deduzir: 675.49 },
      { ate: Infinity, aliquota: 0.275, deduzir: 908.73 },
    ],
    dependente: 189.59, // dedução mensal por dependente
    simplificado: 607.2, // desconto simplificado mensal (alternativa às deduções legais)
    // Redução da Lei 15.270/2025 (isenção até R$ 5 mil, redução gradual até R$ 7.350).
    isencaoAte: 5000,
    reducaoMax: 312.89,
    reducaoAte: 7350,
    reducaoA: 978.62,
    reducaoB: 0.133145,
  },
};
