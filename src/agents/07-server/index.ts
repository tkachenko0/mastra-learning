/**
 * LIVELLO 7 - Esporre l'agente via HTTP (per una chat / un frontend).
 *
 * Concetto: finora abbiamo chiamato l'agente dentro uno script. Per collegarlo
 * a una chat web serve esporlo via HTTP. Qui creiamo un endpoint minimale
 * POST /chat che riceve un messaggio e restituisce la risposta dell'agente.
 *
 * In produzione con Mastra NON scrivi questo a mano: il comando `mastra dev`
 * (o `mastra build`) avvia un server che espone automaticamente REST endpoint
 * per ogni agente + una Studio UI di test. Poi colleghi un frontend con il
 * Vercel AI SDK (hook useChat) o assistant-ui. Qui usiamo http "nudo" solo
 * per mostrare il concetto in modo trasparente e senza dipendenze extra.
 *
 * Avvio:  npm run 07     (resta in ascolto su http://localhost:4111)
 * Prova:  curl -s localhost:4111/chat -d '{"message":"Ciao, chi sei?"}'
 */
import { createServer } from "node:http";
import { Agent } from "@mastra/core/agent";
import { model } from '../../core/model';

const agent = new Agent({
  id: "assistente-web",
  name: "Assistente Web",
  instructions: "Sei un assistente cordiale e conciso. Rispondi in italiano.",
  model,
});

const server = createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/chat") {
    // Leggiamo il corpo della richiesta.
    let body = "";
    for await (const chunk of req) body += chunk;
    try {
      const { message } = JSON.parse(body || "{}");
      const result = await agent.generate(message ?? "");
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ reply: result.text }));
    } catch (err) {
      res.writeHead(400, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: String(err) }));
    }
    return;
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end(
    JSON.stringify({ error: 'Usa: POST /chat con body {"message":"..."}' }),
  );
});

server.listen(4112, () => {
  console.log("Server in ascolto su http://localhost:4111");
  console.log(
    'Prova:  curl -s localhost:4111/chat -d \'{"message":"Ciao, chi sei?"}\'',
  );
});
