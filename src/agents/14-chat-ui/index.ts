/**
 * LIVELLO 14 - Una vera chat UI nel browser, con STREAMING.
 *
 * Concetto: colleghiamo l'agente a un'interfaccia web. Due parti:
 *   - GET  /       -> serve una pagina HTML con una chat
 *   - POST /chat   -> riceve il messaggio e TRASMETTE la risposta a pezzi
 *                     (streaming) usando agent.stream().textStream
 *
 * Lo streaming fa apparire il testo mentre viene generato, come nelle chat vere.
 * Qui usiamo http "nudo" per trasparenza; in produzione con Mastra useresti
 * `mastra dev` (server + endpoint automatici) e un frontend Next.js con
 * assistant-ui o l'hook useChat del Vercel AI SDK (vedi note nel README).
 *
 * Avvio:  npm run 14   poi apri http://localhost:4112 nel browser
 */
import { createServer } from "node:http";
import { Agent } from "@mastra/core/agent";
import { model } from "../../core/model";

const agent = new Agent({
  id: "assistente-chat",
  name: "Assistente Chat",
  instructions:
    "Sei un assistente cordiale. Rispondi in italiano, in modo chiaro.",
  model,
});

const PAGE = `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <title>Chat Mastra</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 640px; margin: 2rem auto; padding: 0 1rem; }
    #log { border: 1px solid #ccc; border-radius: 8px; padding: 1rem; height: 60vh; overflow-y: auto; }
    .msg { margin: .5rem 0; }
    .user { color: #0b5; }
    .bot { color: #06c; white-space: pre-wrap; }
    form { display: flex; gap: .5rem; margin-top: 1rem; }
    input { flex: 1; padding: .6rem; border: 1px solid #ccc; border-radius: 8px; }
    button { padding: .6rem 1rem; border: 0; border-radius: 8px; background: #06c; color: #fff; }
  </style>
</head>
<body>
  <h2>Chat con l'agente (streaming)</h2>
  <div id="log"></div>
  <form id="form">
    <input id="input" placeholder="Scrivi un messaggio..." autocomplete="off" />
    <button>Invia</button>
  </form>
  <script>
    const log = document.getElementById('log')
    const form = document.getElementById('form')
    const input = document.getElementById('input')

    function add(cls, text) {
      const div = document.createElement('div')
      div.className = 'msg ' + cls
      div.textContent = text
      log.appendChild(div)
      log.scrollTop = log.scrollHeight
      return div
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault()
      const message = input.value.trim()
      if (!message) return
      input.value = ''
      add('user', 'Tu: ' + message)
      const botDiv = add('bot', 'Bot: ')

      const res = await fetch('/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      // Leggiamo lo stream e aggiungiamo il testo man mano che arriva.
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        botDiv.textContent += decoder.decode(value, { stream: true })
        log.scrollTop = log.scrollHeight
      }
    })
  </script>
</body>
</html>`;

const server = createServer(async (req, res) => {
  // Pagina della chat
  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(PAGE);
    return;
  }

  // Endpoint di chat in streaming
  if (req.method === "POST" && req.url === "/chat") {
    let body = "";
    for await (const chunk of req) body += chunk;
    const { message } = JSON.parse(body || "{}");

    res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
    // agent.stream() restituisce un textStream su cui iteriamo.
    const result = await agent.stream(message ?? "");
    for await (const chunk of result.textStream) {
      res.write(chunk); // ogni pezzo di testo parte subito verso il browser
    }
    res.end();
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(4112, () => {
  console.log("Chat UI su http://localhost:4111  (apri nel browser)");
});
