# Mastra - Palestra progressiva

Impari Mastra un blocco alla volta. Ogni scenario e autonomo, commentato e si lancia da solo.

## Struttura del progetto

```
src/
  core/                 codice condiviso
    model.ts            config del modello (validata con zod, provider dal .env)
    paths.ts            helper per tenere i DB accanto al loro scenario
  agents/               un agente per cartella
    01-simple/          ogni cartella ha il suo index.ts
    02-weather/
    03-memory/          se un agente ha un DB, sta QUI dentro (memory.db)
    ...
  workflows/            i workflow puri (non sono agenti)
    05-checkout/
    09-scheduled/
    13-refunds-hitl/    il DB (hitl.db) sta nella cartella del workflow
```

I database vivono dentro la cartella dello scenario che li usa (via `import.meta.url`),
non nella root: il progetto resta pulito.

## Setup

Le credenziali sono gia configurate nel file `.env` (provider: Groq, endpoint OpenAI-compatibile):

```
LLM_PROVIDER=groq
LLM_MODEL=llama-3.3-70b-versatile
LLM_API_KEY=...
LLM_BASE_URL=https://api.groq.com/openai/v1
```

La configurazione del modello e centralizzata in `src/core/model.ts`: per cambiare provider
o modello basta modificare il `.env` (nessun default: se una variabile manca, fallisce subito).

Le dipendenze sono gia installate. Se non lo fossero: `npm install`.

## Il percorso

| # | Comando | Cosa impari | Blocco Mastra |
|---|---------|-------------|---------------|
| 01 | `npm run 01` | Un agente = LLM + istruzioni. Il "Hello World". | `Agent` |
| 02 | `npm run 02` | Dare all'agente una capacita reale (API meteo). Decide lui quando usarla. | `createTool` |
| 03 | `npm run 03` | Far ricordare all'agente le conversazioni, per utente. | `Memory` + `LibSQLStore` |
| 04 | `npm run 04` | Ottenere JSON validato invece di testo libero. | zod + validazione |
| 05 | `npm run 05` | Passi deterministici concatenati (gira senza LLM). | `createWorkflow` / `createStep` |
| 06 | `npm run 06` | Rispondere sui TUOI documenti (embeddings locali). | `@mastra/rag` + `LibSQLVector` + `fastembed` |
| 07 | `npm run 07` | Esporre l'agente via HTTP per una chat/frontend. | server + `agent.generate` |
| 08 | `npm run 08` | Un agente "template" configurato a runtime (base di una piattaforma). | `RequestContext` |
| 09 | `npm run 09` | Un workflow che parte da solo su cron. | `schedule` + scheduler |
| 10 | `npm run 10` | Piattaforma: agenti con modello e tool dinamici dal "DB". | `RequestContext` + `makeModel` |
| 11 | `npm run 11` | Vedere le esecuzioni: trace, tool, token, durata. | `Observability` + `ConsoleExporter` |
| 12 | `npm run 12` | Config degli agenti su un DATABASE reale (non piu' in memoria). | `@libsql/client` + `RequestContext` |
| 13 | `npm run 13` | Human-in-the-loop: il workflow si ferma e aspetta un umano. | `suspend` / `run.resume` + storage |
| 14 | `npm run 14` | Chat UI nel browser con streaming token-per-token. | `agent.stream()` + http |

Esegui in ordine, leggi i commenti dentro ai file (e li la lezione), poi modifica e rilancia.
Tutti gli esempi sono stati verificati e funzionano con la config Groq nel `.env`.

I livelli 10 e 11 sono i mattoni di una PIATTAFORMA: 10 mostra come un solo agente
serva infiniti agenti definiti dagli utenti (modello + tool + istruzioni dal DB);
11 mostra come osservare ogni esecuzione (base per dashboard costi/qualita).

## Esperimenti suggeriti

- 01: cambia le `instructions` (es. "rispondi come un pirata") e rilancia.
- 02: aggiungi un secondo tool (es. un convertitore di valuta) e chiedi qualcosa che li usi entrambi.
- 03: lancia due volte `npm run 03` - ricorda il nome tra esecuzioni diverse (salvato su `memory.db`).
- 04: cambia il messaggio del cliente e osserva come cambia la classificazione.
- 05: sostituisci uno step con un agente: `createStep(ilMioAgente)`.
- 06: aggiungi frasi alla knowledge base (`KB`) e fai domande nuove.
- 07: avvia `npm run 07` e chiama l'endpoint con `curl` da un altro terminale.
- 08: aggiungi un nuovo agente in `AGENT_DB` e prova a "chattarci".
- 09: cambia il `cron` (es. `0 9 * * *` per ogni giorno alle 9:00).
- 10: aggiungi una riga in `AGENT_DB` con altri tool/modello e prova a chattarci.
- 11: aggiungi un secondo tool all'agente e osserva come cambiano le trace.
- 12: cambia la config di un agente sul DB (o aggiungine uno) e rilancia.
- 13: cambia la soglia di auto-approvazione o l'esito della decisione umana.
- 14: apri `http://localhost:4111` nel browser e chatta con l'agente.

## Dalla chat "nuda" a Next.js + assistant-ui (produzione)

Il livello 14 usa http "nudo" per mostrare lo streaming in modo trasparente.
In produzione non lo scrivi a mano:

1. `mastra dev` avvia un server che espone gia' gli endpoint REST/stream per
   ogni agente (es. `POST /chat/:agentId`) + una Studio UI di test.
2. Nel frontend Next.js installi `@mastra/ai-sdk` e usi l'hook `useChat` del
   Vercel AI SDK, oppure `assistant-ui` per una chat completa gia' stilizzata:

   ```ts
   const { messages, sendMessage } = useChat({
     transport: new DefaultChatTransport({ api: 'http://localhost:4111/chat' }),
   })
   ```

   Lo stream porta testo, stato delle tool call e progresso dei workflow, che
   puoi renderizzare come componenti React. Passi `resource`/`thread` per la
   memoria persistente. Stesso agente del livello 14, ma UI e streaming "gratis".

## Note tecniche utili

- La config del modello e in `src/core/model.ts`, validata con zod. Cambi provider dal `.env`.
- 06 usa `fastembed` (embeddings in locale, nessuna API key) perche Groq fa solo chat.
- 04 valida il JSON con zod: con provider che supportano lo structured output nativo
  puoi usare `agent.generate(msg, { output: schema })` e leggere `res.object`.
- 09 (scheduler nativo) funziona su server/container sempre attivi. Su serverless
  (Vercel, Lambda, Cloudflare Workers) usa `@mastra/inngest` o un cron esterno.
