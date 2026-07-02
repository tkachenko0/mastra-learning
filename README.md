# Mastra - Palestra progressiva

## Esperimenti suggeriti

## Dalla chat "nuda" a Next.js + assistant-ui (produzione)

Il livello 14 usa http "nudo" per mostrare lo streaming in modo trasparente.
In produzione non lo scrivi a mano:

1. `mastra dev` avvia un server che espone gia' gli endpoint REST/stream per
   ogni agente (es. `POST /chat/:agentId`) + una Studio UI di test.
2. Nel frontend Next.js installi `@mastra/ai-sdk` e usi l'hook `useChat` del
   Vercel AI SDK, oppure `assistant-ui` per una chat completa gia' stilizzata:

   ```ts
   const { messages, sendMessage } = useChat({
     transport: new DefaultChatTransport({ api: "http://localhost:4112/chat" }),
   });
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
