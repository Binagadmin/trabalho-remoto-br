#!/usr/bin/env bash
# Instala a agenda de vagas em /admin/agenda/
set -e
cd "$(dirname "$0")"
if [ ! -f src/content.config.ts ]; then
  echo "ERRO: rode este comando dentro da pasta do projeto (onde fica a pasta src)."
  exit 1
fi
mkdir -p src/pages/admin
mv -f agenda.astro src/pages/admin/agenda.astro
echo "Arquivo instalado em src/pages/admin/agenda.astro"
npm run build
if [ -f dist/admin/agenda/index.html ]; then
  echo ""
  echo "PRONTO. A agenda foi gerada. Agora envie ao GitHub:"
  echo "  git add . && git commit -m \"Adiciona agenda de vagas\" && git pull --rebase && git push"
else
  echo "ERRO: a agenda nao foi gerada. Me mande o erro acima."
  exit 1
fi
