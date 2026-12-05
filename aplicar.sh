#!/usr/bin/env bash
# Instala a agenda de vagas em /admin/agenda/ e coloca um botao no painel.
set -e
cd "$(dirname "$0")"
if [ ! -f src/content.config.ts ]; then
  echo "ERRO: rode este comando dentro da pasta do projeto (onde fica a pasta src)."
  exit 1
fi
mkdir -p src/pages/admin
mv -f agenda.astro src/pages/admin/agenda.astro
echo "Agenda instalada em src/pages/admin/agenda.astro"

# Botao "Agenda de vagas" dentro do painel (/admin)
python3 - <<'PY'
p = 'public/admin/index.html'
s = open(p, encoding='utf-8').read()
if 'id="atalho-agenda"' in s:
    print('Botao ja existe no painel.')
elif '</body>' not in s:
    print('AVISO: nao achei </body> em ' + p + '. O botao nao foi adicionado.')
else:
    atalho = ('<a id="atalho-agenda" href="/admin/agenda/" style="position:fixed;right:16px;bottom:16px;z-index:9999;'
              'background:#1f9d55;color:#fff;padding:12px 18px;border-radius:999px;font:600 15px system-ui,sans-serif;'
              'text-decoration:none;box-shadow:0 2px 10px rgba(0,0,0,.25)">\U0001F4C5 Agenda de vagas</a>\n')
    s = s.replace('</body>', atalho + '</body>', 1)
    open(p, 'w', encoding='utf-8').write(s)
    print('Botao "Agenda de vagas" adicionado ao painel.')
PY

npm run build
if [ -f dist/admin/agenda/index.html ]; then
  echo ""
  echo "PRONTO. Agora envie ao GitHub:"
  echo "  git add . && git commit -m \"Adiciona agenda de vagas\" && git pull --rebase && git push"
else
  echo "ERRO: a agenda nao foi gerada. Me mande o erro acima."
  exit 1
fi
