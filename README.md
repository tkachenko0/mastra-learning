# Mastra - Palestra progressiva

Impari Mastra un blocco alla volta. Ogni file in `src/` e autonomo, commentato e si lancia da solo.

## Setup

Le credenziali sono gia configurate nel file `.env` (provider: Groq, endpoint OpenAI-compatibile):

```
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_API_KEY=...
LLM_MODEL=llama-3.3-70b-versatile
```

La configurazione del modello e centralizzata in `src/model.ts`: per cambiare provider
o modello basta modificare il `.env` (nessun default: se una variabile manca, fallisce subito).

Le dipendenze sono gia installate. Se non lo fossero: `npm install`.

## Il percorso

| # | Comando | Cosa impari | Blocco Mastra |
|---|---------|-------------|---------------|
| 01 | `npm run 01` | Un agente = LLM + istruzioni. Il "Hello World". | `Agent` |
| 02 | `npm run 02` | Dare all'agente una capacita reale (API meteo). Decide lui quando usarla. | `createTool` |
| 03 | `npm run 03` | Far ricordare all'agente le conversazioni, per utente. | `Memory` + `LibSQLStore` |
| 04 | `npm run 04` | Ottenere JSON validato invece di testo libero. | `output` + zod |
| 05 | `npm run 05` | Passi deterministici concatenati (gira senza LLM). | `createWorkflow` / `createStep` |

Esegui in ordine, leggi i commenti dentro ai file (e li la lezione), poi modifica e rilancia.

## Esperimenti suggeriti

- 01: cambia le `instructions` (es. "rispondi come un pirata") e rilancia.
- 02: aggiungi un secondo tool (es. un convertitore di valuta) e chiedi qualcosa che li usi entrambi.
- 03: lancia due volte `npm run 03` - ricorda il nome tra esecuzioni diverse (salvato su `memory.db`).
- 04: cambia il messaggio del cliente e osserva come cambia la classificazione.
- 05: sostituisci uno step con un agente: `createStep(ilMioAgente)`.

## Prossimi livelli (da aggiungere)

- 06 - RAG: chattare con i tuoi documenti (chunking -> embeddings -> vector store).
- 07 - Server + chat UI: esporre l'agente via REST e collegarci una chat React.
- 08 - Agenti dinamici: configurazione dell'agente dal DB via RuntimeContext (base di una "piattaforma").
- 09 - Schedulazione: un workflow che parte da solo su cron.
