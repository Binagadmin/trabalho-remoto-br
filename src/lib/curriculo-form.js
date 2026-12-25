// Liga o formulário do gerador de currículo à prévia e ao PDF. Nada é enviado pela internet.
import { limpar, linhasDe, montar, paraPDF, paraSVG } from './curriculo-pdf.js';

const CHAVE = 'cv-rascunho';
const SIMPLES = ['nome', 'cargo', 'cidade', 'telefone', 'email', 'link', 'resumo', 'cursos', 'habilidades', 'idiomas'];

const EXEMPLO = {
  nome: 'Mariana Souza (exemplo)', cargo: 'Assistente de Atendimento', cidade: 'Recife, PE', telefone: '(81) 90000-0000',
  email: 'mariana@exemplo.com', link: '',
  resumo: 'Profissional de atendimento com 3 anos de experiência em suporte por chat, telefone e e-mail. Rotina organizada e experiência em trabalho remoto desde 2024.',
  experiencias: [
    { cargo: 'Assistente de Atendimento', empresa: 'Loja Exemplo', inicio: '03/2024', fim: '', atual: true, atividades: 'Atendo cerca de 40 clientes por dia por chat e e-mail\nRegistro e acompanho chamados até a solução\nCriei respostas prontas que reduziram o tempo de atendimento' },
    { cargo: 'Recepcionista', empresa: 'Clínica Exemplo', inicio: '01/2022', fim: '02/2024', atual: false, atividades: 'Agendamento de consultas e confirmação por WhatsApp\nOrganização de cadastros e planilhas' },
  ],
  formacoes: [{ curso: 'Tecnólogo em Processos Gerenciais', escola: 'Faculdade Exemplo', conclusao: '2023' }],
  cursos: 'Excel intermediário, 40h (2025)\nAtendimento ao cliente, 20h (2024)',
  habilidades: 'Boa comunicação escrita\nExcel ou Google Planilhas\nOrganização e cumprimento de prazos',
  idiomas: 'Inglês básico', estrutura: ['Computador próprio', 'Internet banda larga'], cor: '#047857',
};

/** Põe a barra sozinha em datas mês/ano: 03 vira 03/, 032022 vira 03/2022. Só o ano (2023) ou texto (cursando) ficam como estão. */
function mascaraData(campo, apagando) {
  const v = campo.value;
  if (!/^[\d/]+$/.test(v) || campo.selectionStart !== v.length) return;
  const n = v.replace(/\D/g, '').slice(0, 6);
  if (!/^(0[1-9]|1[0-2])/.test(n)) return;
  campo.value = n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n + (apagando ? '' : '/');
}

/** `baixar(bytes, nome)` pode ser trocado; por padrão usa o download do navegador. */
export function iniciarCurriculo(raiz, { baixar = baixarNoNavegador } = {}) {
  const $ = (s) => raiz.querySelector(s);
  const $$ = (s, r = raiz) => [...r.querySelectorAll(s)];
  const form = $('[data-cv-form]');
  const guardar = $('[data-cv-guardar]');
  let seq = 0;

  function novoItem(tipo, dados = {}, focar = false) {
    const el = $(`template[data-cv-modelo="${tipo}"]`).content.firstElementChild.cloneNode(true);
    const id = ++seq;
    $$('[data-c]', el).forEach((c) => {
      c.id = `cv-${tipo}-${id}-${c.dataset.c}`;
      c.closest('.campo, .cv-check')?.querySelector('label')?.setAttribute('for', c.id);
      const v = dados[c.dataset.c];
      if (c.type === 'checkbox') c.checked = !!v;
      else c.value = v ?? '';
    });
    $(`[data-cv-lista="${tipo}"]`).append(el);
    numerar();
    if (focar) $$('input', el)[0].focus();
  }
  const numerar = () => ['experiencias', 'formacoes'].forEach((tipo) => {
    const itens = $$(`[data-cv-lista="${tipo}"] > .cv-item`);
    itens.forEach((el, i) => {
      const nome = `${tipo === 'experiencias' ? 'Experiência' : 'Formação'} ${i + 1}`;
      el.querySelector('[data-cv-num]').textContent = nome;
      el.querySelector('[data-cv-tirar]').setAttribute('aria-label', `Remover ${nome.toLowerCase()}`);
      const fim = el.querySelector('[data-c="fim"]');
      if (fim) fim.disabled = el.querySelector('[data-c="atual"]').checked;
    });
  });

  function ler() {
    const d = {};
    SIMPLES.forEach((n) => { d[n] = form.elements[n].value; });
    ['experiencias', 'formacoes'].forEach((tipo) => {
      d[tipo] = $$(`[data-cv-lista="${tipo}"] > .cv-item`).map((el) =>
        Object.fromEntries($$('[data-c]', el).map((c) => [c.dataset.c, c.type === 'checkbox' ? c.checked : c.value])));
    });
    d.estrutura = $$('[name="estrutura"]:checked').map((c) => c.value);
    d.cor = $('[name="cor"]:checked').value;
    return d;
  }
  function preencher(d) {
    SIMPLES.forEach((n) => { form.elements[n].value = d[n] ?? ''; });
    ['experiencias', 'formacoes'].forEach((tipo) => {
      $(`[data-cv-lista="${tipo}"]`).replaceChildren();
      (d[tipo]?.length ? d[tipo] : [{}]).forEach((i) => novoItem(tipo, i));
    });
    $$('[name="estrutura"]').forEach((c) => { c.checked = (d.estrutura ?? []).includes(c.value); });
    $$('[name="cor"]').forEach((c, i) => { c.checked = d.cor ? c.value === d.cor : i === 0; });
  }
  const vazio = (d) => SIMPLES.every((n) => !d[n].trim()) && !d.estrutura.length &&
    [...d.experiencias, ...d.formacoes].every((i) => Object.values(i).every((v) => !v || !String(v).trim()));

  // Rascunho: por padrão some ao fechar a aba; só fica no aparelho se a pessoa marcar a opção.
  function salvar(d) {
    try {
      const txt = JSON.stringify(d);
      if (vazio(d)) { sessionStorage.removeItem(CHAVE); localStorage.removeItem(CHAVE); return; }
      sessionStorage.setItem(CHAVE, txt);
      if (guardar.checked) localStorage.setItem(CHAVE, txt); else localStorage.removeItem(CHAVE);
    } catch { /* navegador sem armazenamento: o gerador funciona igual */ }
  }
  function carregar() {
    try {
      const fixo = localStorage.getItem(CHAVE);
      guardar.checked = !!fixo;
      return JSON.parse(sessionStorage.getItem(CHAVE) ?? fixo ?? 'null');
    } catch { return null; }
  }

  function atualizar() {
    const d = ler();
    const paginas = montar(d);
    $('[data-cv-previa]').innerHTML = paraSVG(paginas);
    $('[data-cv-paginas]').textContent = paginas.length === 1 ? '1 página' : `${paginas.length} páginas`;
    $('[data-cv-longo]').hidden = paginas.length < 3;
    $('[data-cv-exemplo]').hidden = !vazio(d);
    const hab = linhasDe(d.habilidades).map((h) => h.toLowerCase());
    $$('[data-cv-hab]').forEach((b) => b.setAttribute('aria-pressed', String(hab.includes(b.textContent.toLowerCase()))));
    salvar(d);
    return { d, paginas };
  }

  function avisar(texto, erro = false) {
    const el = $('[data-cv-msg]');
    el.textContent = texto;
    el.classList.toggle('cv-msg--erro', erro);
  }
  function arquivo() {
    const { d, paginas } = atualizar();
    if (!limpar(d.nome)) { avisar('Preencha seu nome para baixar o currículo.', true); form.elements.nome.focus(); return null; }
    if (!limpar(d.telefone) && !limpar(d.email)) { avisar('Informe um telefone ou e-mail para a empresa falar com você.', true); form.elements.telefone.focus(); return null; }
    const nome = limpar(d.nome);
    const arq = 'Curriculo-' + (nome.normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/ +/g, '-') || 'meu') + '.pdf';
    return { bytes: paraPDF(paginas, `Currículo - ${nome}`), arq };
  }

  form.addEventListener('submit', (e) => e.preventDefault());
  raiz.addEventListener('input', (e) => {
    if (['inicio', 'fim', 'conclusao'].includes(e.target.dataset.c)) mascaraData(e.target, e.inputType?.startsWith('delete'));
    avisar(''); numerar(); atualizar(); });
  raiz.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cvMais) { novoItem(b.dataset.cvMais, {}, true); atualizar(); }
    else if ('cvTirar' in b.dataset) {
      const lista = b.closest('[data-cv-lista]');
      b.closest('.cv-item').remove();
      if (!lista.children.length) novoItem(lista.dataset.cvLista);
      numerar(); atualizar();
    } else if ('cvHab' in b.dataset) {
      const campo = form.elements.habilidades, t = b.textContent.toLowerCase();
      const l = linhasDe(campo.value);
      const tem = l.some((h) => h.toLowerCase() === t);
      campo.value = (tem ? l.filter((h) => h.toLowerCase() !== t) : [...l, b.textContent]).join('\n');
      atualizar();
    } else if ('cvExemplo' in b.dataset) { preencher(EXEMPLO); atualizar(); avisar('Este é um exemplo. Troque pelos seus dados ou toque em Apagar tudo.'); }
    else if ('cvApagar' in b.dataset) {
      if (b.dataset.certeza) { delete b.dataset.certeza; b.textContent = 'Apagar tudo'; guardar.checked = false; preencher({}); atualizar(); avisar('Pronto, seus dados foram apagados deste aparelho.'); }
      else { b.dataset.certeza = '1'; b.textContent = 'Toque de novo para apagar'; setTimeout(() => { delete b.dataset.certeza; b.textContent = 'Apagar tudo'; }, 4000); }
    } else if ('cvBaixar' in b.dataset) {
      const a = arquivo();
      if (!a) return;
      try { await baixar(a.bytes, a.arq); avisar('PDF gerado. Procure na pasta Downloads do aparelho.'); }
      catch { avisar('Não deu para baixar aqui. Abra esta página no Chrome ou no Safari e tente de novo.', true); }
    } else if ('cvEnviar' in b.dataset) {
      const a = arquivo();
      if (!a) return;
      try { await navigator.share({ files: [new File([a.bytes], a.arq, { type: 'application/pdf' })] }); }
      catch (err) { if (err?.name !== 'AbortError') avisar('Não deu para compartilhar aqui. Use o botão Baixar PDF.', true); }
    }
  });

  try {
    const teste = new File([''], 'a.pdf', { type: 'application/pdf' });
    $('[data-cv-enviar]').hidden = !navigator.canShare?.({ files: [teste] });
  } catch { /* sem suporte: o botão continua escondido */ }

  preencher(carregar() ?? {});
  atualizar();
}

function baixarNoNavegador(bytes, nome) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
