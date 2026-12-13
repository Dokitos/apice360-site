# LSF Connect

Portal e tablets do evento **LSF Connect** da Ápice360 — 13 de janeiro de 2027, 19:00 (Lisboa).
Briefing original: `../LSF-CONNECT-BRIEFING.md`.

> O domínio final do portal ainda não está decidido; por agora vive em `/lsfconnect`.

## Páginas

| Endereço | O que é |
| --- | --- |
| `/lsfconnect` | Contagem regressiva → abertura no segundo zero → portal das obras. Depois da hora do evento, abre direto no portal. |
| `/lsfconnect?demo=1` | Corre os últimos 10 s da contagem e a abertura (o mesmo que o botão "Ver abertura"). |
| `/lsfconnect?portal=1` | Salta direto para o portal. |
| `/lsfconnect?modo=evento` | Portal em rotação automática, uma obra de cada vez (segundos definidos no painel). Para o ecrã grande da sala. Um toque sai do modo. |
| `/lsfconnect?obra=<slug>` | Abre a ficha de uma obra. É para onde aponta o QR de cada obra. |
| `/lsfconnect/estimativa` | O simulador da `/lp` em modo quiosque, para os tablets do evento. |
| `/api/public/lsfconnect/hora` | A hora oficial do servidor (os ecrãs sincronizam por aqui). |

Tudo fica fora do Google (`noindex`) até haver domínio.

## O que se edita no painel

Tudo está em **Conteúdos → LSF Connect** (`/admin/lsf-connect`, permissão "LSF Connect" nos Grupos):

| O quê | Onde |
| --- | --- |
| Data e hora da abertura, barra de progresso, contagem ligada/desligada, segundos por obra no modo evento | Definições, no topo de `/admin/lsf-connect` |
| Tablets: tempo sem toques, tempo do aviso, escolha de idioma | Definições → Tablets |
| Textos de todos os blocos, a **imagem da casa** do hero (escolhida da galeria), as fases da obra e o ecrã inicial dos tablets | Secções de Página → LSF Connect (cada secção diz que campos usa). `*asteriscos*` num título = laranja |
| Título e SEO da página | SEO → LSF Connect |
| Preços e perguntas do simulador dos tablets | Conteúdos → Landing Page (são os mesmos da `/lp`) |
| Obras | São as do **Portefólio** (nome, localidade, resumo, fotografias). Em LSF Connect → Obras define-se, por obra: visível ou não, ordem, em execução/concluída, fase atual, avanço, início, entrega, área e **câmaras** |

Sem configuração, os projetos de LSF publicados aparecem como concluídos; as remodelações só se
forem ligadas. Um projeto despublicado no portefólio não aparece.

### Câmaras

Cada obra pode ter até 8 câmaras (nome, link, tipo, ligada/desligada). A câmara é mostrada
**dentro** do cartão e da ficha da obra — nunca abre outro site. Com câmara ligada, o cartão mostra
a imagem ao vivo; com várias, a ficha tem separadores; sem nenhuma, mostra as fotografias.

| Tipo | Link |
| --- | --- |
| Automático | Deduzido do link (recomendado) |
| Página / embed | Link de partilha da plataforma (EZVIZ, Imou, Hik-Connect…) ou a página WebRTC do MediaMTX/go2rtc |
| YouTube | Direto ou vídeo do YouTube (começa sem som) |
| HLS | `.m3u8` de um servidor de câmaras (tocado com hls.js) |
| Vídeo | `.mp4`/`.webm`, ex.: um timelapse (repete) |
| Imagem / MJPEG | Snapshot `.jpg` que se atualiza a cada 5 s, ou stream MJPEG |

Só links `https://` (ou ficheiros do próprio site, a começar por `/`): um link `http://` é bloqueado
pelo browser e RTSP não toca em browser nenhum — passa por MediaMTX/go2rtc. Algumas plataformas não
deixam ser embutidas noutro site; nesse caso, usar o link HLS. O painel tem pré-visualização.

A CSP só deixa embutir câmaras de outras origens em `/lsfconnect` e `/admin/lsf-connect`
(`next.config.ts`).

### Base de dados

Modelos `LsfConnectSettings`, `LsfConnectObra` e `LsfConnectCamera`, e `LSF_CONNECT` em `PageKey`
(migração `20261213000000_add_lsf_connect`). Conteúdo inicial, que só cria o que falta e nunca
apaga edições:

```
npx tsx scripts/seed-lsf-connect.ts           # local
npx tsx scripts/seed-lsf-connect.ts --prod    # produção
```

## Hora do evento

Vem do servidor, nunca do relógio do dispositivo: cada ecrã mede a diferença para o relógio do
servidor ao abrir e a cada 5 minutos, por isso todos abrem no mesmo segundo.

- Edita-se no painel, em hora de Lisboa.
- Enquanto o painel não tiver gravado nada: variável de ambiente `LSF_CONNECT_EVENT_AT` (ISO 8601)
  ou, sem ela, `LSF_CONNECT_DEFAULT_EVENT_AT` em `src/lib/lsf-connect.ts`.

## Tablets (`/lsfconnect/estimativa`)

O que a página faz sozinha:

- Abre num ecrã de convite ("Toque para começar"). O primeiro toque entra em ecrã inteiro; se
  alguém sair do ecrã inteiro, o toque seguinte volta a pô-lo.
- Sem menu, rodapé, links para fora nem botões do WhatsApp. O resultado mostra um **QR** para a
  pessoa levar a estimativa no próprio telemóvel (o QR só leva a área e os valores, sem dados pessoais).
- 60 s sem toques → aviso "Ainda está aí?" → 15 s depois apaga tudo e volta ao convite (tempos
  editáveis no painel).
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

- Câmaras reais: com câmaras cloud (EZVIZ, Imou…) usa-se o embed da plataforma; com RTSP, MediaMTX/go2rtc
  numa VPS (WebRTC/HLS) por VPN/túnel, sem expor portas das câmaras. Opcional: estado das câmaras
  automático (hoje liga-se/desliga-se no painel).
- Página de detalhe com timelapse completo.
- RGPD: sinalização nas obras, aviso aos trabalhadores, autorização dos donos, sem moradas.
- Decidir: domínio, se o portal é público ou com código de acesso, marca/sistema e número de câmaras.
