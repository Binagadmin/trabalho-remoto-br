// Monta o currículo (textos e posições) e gera o PDF no próprio aparelho, sem biblioteca externa.
// O mesmo desenho serve para a prévia (SVG) e para o PDF, então os dois ficam sempre iguais.

// Largura das letras da Helvetica (códigos 32 a 255), usada para quebrar as linhas.
const LARGURA = {
  normal: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,278,222,556,333,1000,556,556,333,1000,667,333,1000,278,611,278,278,222,222,333,333,350,556,1000,333,1000,500,333,944,278,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],
  negrito: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,278,278,556,500,1000,556,556,333,1000,667,333,1000,278,611,278,278,278,278,500,500,350,556,1000,333,1000,556,333,944,278,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556],
};

// Caracteres do Windows-1252 que ficam fora do Latin-1.
const EXTRAS = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '™': 153 };
const EXTRAS_INV = Object.fromEntries(Object.entries(EXTRAS).map(([c, n]) => [n, c]));

/** Texto -> códigos aceitos pela fonte do PDF. Emojis e símbolos sem suporte são retirados. */
function codigos(texto) {
  const saida = [];
  for (const c of String(texto).normalize('NFC')) {
    const n = c.codePointAt(0);
    if (EXTRAS[c]) saida.push(EXTRAS[c]);
    else if ((n >= 32 && n <= 126) || (n >= 160 && n <= 255)) saida.push(n === 160 || n === 173 ? 32 : n);
    else if (n === 9 || n === 10 || n === 13 || (n >= 0x2000 && n <= 0x200a) || n === 0x202f) saida.push(32);
    else if (n === 0x2010 || n === 0x2011 || n === 0x2212) saida.push(45);
  }
  return saida;
}

export const limpar = (texto) =>
  codigos(texto ?? '').map((n) => EXTRAS_INV[n] ?? String.fromCharCode(n)).join('').replace(/ +/g, ' ').trim();

function largura(texto, tamanho, negrito) {
  const t = LARGURA[negrito ? 'negrito' : 'normal'];
  return (codigos(texto).reduce((s, n) => s + (t[n - 32] ?? 556), 0) * tamanho) / 1000;
}

function quebrar(texto, tamanho, negrito, max) {
  const linhas = [];
  let atual = '';
  for (let palavra of limpar(texto).split(' ')) {
    // Palavra maior que a linha (ex.: link comprido): corta em pedaços.
    while (largura(palavra, tamanho, negrito) > max) {
      if (atual) { linhas.push(atual); atual = ''; }
      let n = palavra.length;
      while (n > 1 && largura(palavra.slice(0, n), tamanho, negrito) > max) n--;
      linhas.push(palavra.slice(0, n));
      palavra = palavra.slice(n);
    }
    const teste = atual ? atual + ' ' + palavra : palavra;
    if (atual && largura(teste, tamanho, negrito) > max) { linhas.push(atual); atual = palavra; }
    else atual = teste;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

export const linhasDe = (texto) =>
  String(texto ?? '').split('\n').map((l) => limpar(l).replace(/^[-•*–]\s*/, '')).filter(Boolean);

const LARG = 595, ALT = 842, MARGEM = 52, UTIL = LARG - MARGEM * 2;
const TEXTO = '#1f2937', APOIO = '#4b5563';

/** Dados do formulário -> páginas com as posições de cada texto e linha. */
export function montar(d) {
  const cor = /^#[0-9a-f]{6}$/i.test(d.cor) ? d.cor : '#047857';
  const paginas = [[]];
  let y = MARGEM;
  const pag = () => paginas[paginas.length - 1];
  const caber = (h) => { if (y + h > ALT - MARGEM) { paginas.push([]); y = MARGEM; } };
  const texto = (t, { s = 10.5, b = false, c = TEXTO, x = 0, alt = s * 1.4 } = {}) => {
    for (const l of quebrar(t, s, b, UTIL - x)) {
      caber(alt);
      pag().push({ x: MARGEM + x, y: y + s, s, b, c, t: l, w: largura(l, s, b) });
      y += alt;
    }
  };
  const titulo = (t) => {
    caber(62); // o título nunca fica sozinho no fim da página
    y += 11;
    texto(t, { s: 12, b: true, c: cor, alt: 16 });
    pag().push({ linha: true, x: MARGEM, x2: LARG - MARGEM, y: y + 1, c: cor });
    y += 9;
  };
  const topicos = (itens) => itens.forEach((i) => {
    caber(15);
    pag().push({ x: MARGEM + 4, y: y + 10.5, s: 10.5, b: false, c: cor, t: '•', w: largura('•', 10.5, false) });
    texto(i, { x: 15 });
  });

  texto(d.nome || 'Seu nome', { s: 22, b: true, alt: 27 });
  if (limpar(d.cargo)) texto(d.cargo, { s: 12.5, c: cor, b: true, alt: 18 });
  const contato = [d.cidade, d.telefone, d.email, d.link].map(limpar).filter(Boolean);
  if (contato.length) { y += 2; texto(contato.join('  |  '), { s: 10, c: APOIO }); }

  if (limpar(d.resumo)) { titulo('Resumo profissional'); linhasDe(d.resumo).forEach((l) => texto(l)); }

  const exps = (d.experiencias ?? []).filter((e) => limpar(e.cargo) || limpar(e.empresa) || limpar(e.atividades));
  if (exps.length) {
    titulo('Experiência profissional');
    exps.forEach((e, i) => {
      if (i) y += 8;
      caber(46);
      texto([e.cargo, e.empresa].map(limpar).filter(Boolean).join(' - ') || 'Experiência', { s: 11, b: true });
      const periodo = [limpar(e.inicio), e.atual ? 'atual' : limpar(e.fim)].filter(Boolean).join(' a ');
      if (periodo && periodo !== 'atual') texto(periodo, { s: 9.5, c: APOIO });
      else if (periodo) texto('Emprego atual', { s: 9.5, c: APOIO });
      y += 2;
      topicos(linhasDe(e.atividades));
    });
  }

  const form = (d.formacoes ?? []).filter((f) => limpar(f.curso) || limpar(f.escola));
  if (form.length) {
    titulo('Formação');
    form.forEach((f, i) => {
      if (i) y += 5;
      caber(30);
      texto(limpar(f.curso) || limpar(f.escola), { s: 10.5, b: true });
      const apoio = [limpar(f.curso) ? f.escola : '', f.conclusao].map(limpar).filter(Boolean).join(' - ');
      if (apoio) texto(apoio, { s: 10, c: APOIO });
    });
  }

  const lista = (nome, valor) => { const l = linhasDe(valor); if (l.length) { titulo(nome); topicos(l); } };
  lista('Cursos e certificados', d.cursos);
  const hab = linhasDe(d.habilidades);
  if (hab.length) { titulo('Habilidades'); texto(hab.join(', ')); }
  lista('Idiomas', d.idiomas);
  if (d.estrutura?.length) { titulo('Estrutura para home office'); topicos(d.estrutura); }
  return paginas;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function paraSVG(paginas) {
  return paginas.map((ops, i) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LARG} ${ALT}" role="img" aria-label="Prévia do currículo, página ${i + 1} de ${paginas.length}">` +
    `<rect width="${LARG}" height="${ALT}" fill="#fff"/>` +
    ops.map((o) => o.linha
      ? `<line x1="${o.x}" x2="${o.x2}" y1="${o.y}" y2="${o.y}" stroke="${o.c}" stroke-width="0.8"/>`
      : `<text x="${o.x}" y="${o.y}" font-size="${o.s}"${o.b ? ' font-weight="700"' : ''} fill="${o.c}" textLength="${o.w.toFixed(2)}" lengthAdjust="spacingAndGlyphs">${esc(o.t)}</text>`).join('') +
    '</svg>').join('');
}

/** Gera o arquivo PDF (Uint8Array) com texto de verdade, que os sistemas de seleção conseguem ler. */
export function paraPDF(paginas, tituloDoc) {
  const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
  const str = (t) => '(' + codigos(t).map((n) => (n === 40 || n === 41 || n === 92 ? '\\' : '') + String.fromCharCode(n)).join('') + ')';
  const n = paginas.length;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) >>',
    `<< /Type /Pages /Count ${n} /Kids [${paginas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Title ${str(tituloDoc)} /Creator (Trabalho Remoto BR) >>`,
  ];
  paginas.forEach((ops, i) => {
    const corpo = ops.map((o) => o.linha
      ? `${rgb(o.c)} RG 0.8 w ${o.x} ${(ALT - o.y).toFixed(2)} m ${o.x2} ${(ALT - o.y).toFixed(2)} l S`
      : `BT ${rgb(o.c)} rg /${o.b ? 'F2' : 'F1'} ${o.s} Tf ${o.x} ${(ALT - o.y).toFixed(2)} Td ${str(o.t)} Tj ET`).join('\n');
    objs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARG} ${ALT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`,
      `<< /Length ${corpo.length} >>\nstream\n${corpo}\nendstream`,
    );
  });
  let pdf = '%PDF-1.4\n';
  const pos = objs.map((o, i) => { const p = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + pos.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Uint8Array.from(pdf, (c) => c.charCodeAt(0));
}
