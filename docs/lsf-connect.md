# LSF Connect

Portal e tablets do evento **LSF Connect** da Ápice360 — 13 de janeiro de 2027, 19:00 (Lisboa).
Briefing original: `../LSF-CONNECT-BRIEFING.md`.

> **Estado: protótipo para validar com o cliente.** As obras, as fotografias e o sinal das câmaras
> são de demonstração. O domínio final do portal ainda não está decidido; por agora vive em `/lsfconnect`.

## Páginas

| Endereço | O que é |
| --- | --- |
| `/lsfconnect` | Contagem regressiva → abertura no segundo zero → portal das obras. Depois da hora do evento, abre direto no portal. |
| `/lsfconnect?demo=1` | Corre os últimos 10 s da contagem e a abertura (o mesmo que o botão "Ver abertura"). |
| `/lsfconnect?portal=1` | Salta direto para o portal. |
| `/lsfconnect?modo=evento` | Portal em rotação automática, uma obra de cada vez (14 s cada). Para o ecrã grande da sala. Um toque sai do modo. |
| `/lsfconnect?obra=<slug>` | Abre a ficha de uma obra. É para onde aponta o QR de cada obra. |
| `/lsfconnect/estimativa` | O simulador da `/lp` em modo quiosque, para os tablets do evento. |
| `/api/public/lsfconnect/hora` | A hora oficial do servidor (os ecrãs sincronizam por aqui). |

Tudo fica fora do Google (`noindex`) enquanto for protótipo.

## Hora do evento

Vem do servidor, nunca do relógio do dispositivo: cada ecrã mede a diferença para o relógio do
servidor ao abrir e a cada 5 minutos, por isso todos abrem no mesmo segundo.

- Valor por omissão: `src/lib/lsf-connect.ts` (`LSF_CONNECT_DEFAULT_EVENT_AT`).
- Para mudar sem alterar código: variável de ambiente `LSF_CONNECT_EVENT_AT` (ISO 8601, ex.:
  `2027-01-13T19:00:00+00:00` — em janeiro Lisboa está em UTC+0).

## Tablets (`/lsfconnect/estimativa`)

O que a página faz sozinha:

- Abre num ecrã de convite ("Toque para começar"). O primeiro toque entra em ecrã inteiro; se
  alguém sair do ecrã inteiro, o toque seguinte volta a pô-lo.
- Sem menu, rodapé, links para fora nem botões do WhatsApp. O resultado mostra um **QR** para a
  pessoa levar a estimativa no próprio telemóvel (o QR só leva a área e os valores, sem dados pessoais).
- 60 s sem toques → aviso "Ainda está aí?" → 15 s depois apaga tudo e volta ao convite.
- Sem zoom, sem menu de toque longo, sem "puxar para atualizar", sem deslizar para trás; o botão
  "voltar" fica preso na página; o ecrã não adormece (Wake Lock).
- As leads ficam no painel com a origem **`/lsfconnect/estimativa`** (Leads e dashboard → Origem).
- Saída para a equipa: **5 toques seguidos no logótipo** (em menos de 3 s) → vai para o portal.

O que **nenhuma página web consegue bloquear** — botão de início, barra de notificações, mudar de
app — tem de ser fechado no próprio tablet. Uma destas opções:

### iPad — Acesso Guiado (recomendado, grátis)
1. Definições → Acessibilidade → Acesso Guiado → ativar; definir um código.
2. Safari → abrir `/lsfconnect/estimativa` → Partilhar → **Adicionar ao ecrã principal** (abre sem barras).
3. Abrir a app criada → carregar 3 vezes no botão lateral/início → **Iniciar**.
4. Para sair: 3 vezes no botão + código.

### Android — Fixar aplicação (grátis)
1. Definições → Segurança → **Fixar aplicação** (ou "Afixar ecrã") → ativar, com pedido de PIN ao soltar.
2. Chrome → abrir `/lsfconnect/estimativa` → menu → **Adicionar ao ecrã principal / Instalar app**
   (abre em ecrã inteiro, pelo `tablet.webmanifest`).
3. Abrir a app → Recentes → ícone da app → **Fixar**.
4. Para sair: gesto de voltar + recentes (ou o gesto do fabricante) + PIN.

### Android — app de quiosque (para vários tablets)
Fully Kiosk Browser (ou semelhante): URL inicial `/lsfconnect/estimativa`, bloqueio da barra de
estado e dos botões, reinício automático, gestão remota. Licença paga por dispositivo.

Antes do evento: desligar notificações, brilho fixo, carregadores ligados, Wi-Fi do local testado.

## O que falta para produção

- Obras, fases, fotografias e estado das câmaras na base de dados (hoje: `OBRAS_DEMO` em
  `src/lib/lsf-connect.ts`), idealmente alimentados pelo app de gestão de obras.
- Câmaras: os browsers não reproduzem RTSP. Câmaras cloud (EZVIZ, Imou…) → embed da plataforma;
  RTSP → MediaMTX/go2rtc numa VPS (WebRTC/HLS) por VPN/túnel, sem expor portas das câmaras.
  Estado em tempo real para o cartão trocar sozinho entre vídeo e slideshow.
- Página de detalhe com timelapse completo.
- RGPD: sinalização nas obras, aviso aos trabalhadores, autorização dos donos, sem moradas.
- Decidir: domínio, se o portal é público ou com código de acesso, marca/sistema e número de câmaras.
