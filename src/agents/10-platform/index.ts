import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import { RequestContext } from "@mastra/core/di";
import { z } from "zod";
import { makeModel } from "../../core/model";

const weatherTool = createTool({
  id: "get-weather",
  description: "Ottiene il meteo attuale per una citta",
  inputSchema: z.object({ city: z.string() }),
  outputSchema: z.object({ report: z.string() }),
  execute: async ({ city }) => {
    const r = await fetch(
      `https://wttr.in/${encodeURIComponent(city)}?format=3&lang=it`,
    );
    return { report: await r.text() };
  },
});

const calculatorTool = createTool({
  id: "calculator",
  description: "Esegue un calcolo aritmetico tra due numeri",
  inputSchema: z.object({
    a: z.number(),
    b: z.number(),
    operazione: z.enum(["somma", "sottrai", "moltiplica", "dividi"]),
  }),
  outputSchema: z.object({ risultato: z.number() }),
  execute: async ({ a, b, operazione }) => {
    const ops = {
      somma: a + b,
      sottrai: a - b,
      moltiplica: a * b,
      dividi: b !== 0 ? a / b : NaN,
    };
    return { risultato: ops[operazione] };
  },
});

const TOOL_REGISTRY: Record<string, any> = {
  weather: weatherTool,
  calculator: calculatorTool,
};

const AGENT_DB: Record<
  string,
  { nome: string; modelId: string; tools: string[]; istruzioni: string }
> = {
  concierge: {
    nome: "Concierge Viaggi",
    modelId: "llama-3.3-70b-versatile",
    tools: ["weather"],
    istruzioni:
      "Sei un concierge di viaggio. Usa il meteo per dare consigli. Rispondi in italiano.",
  },
  contabile: {
    nome: "Assistente Contabile",
    modelId: "llama-3.1-8b-instant",
    tools: ["calculator"],
    istruzioni:
      "Sei un assistente contabile preciso. Usa il calcolatore per i conti. Rispondi in italiano.",
  },
};

const platformAgent = new Agent({
  id: "platform-agent",
  name: "Platform Agent",
  instructions: ({ requestContext }) =>
    requestContext.get("istruzioni") ?? "Sei un assistente.",
  model: ({ requestContext }) => makeModel(requestContext.get("modelId")),
  tools: ({ requestContext }) => {
    const abilitati: string[] = requestContext.get("tools") ?? [];
    return Object.fromEntries(abilitati.map((k) => [k, TOOL_REGISTRY[k]]));
  },
});

async function chat(agentKey: string, messaggio: string) {
  const cfg = AGENT_DB[agentKey];
  if (!cfg) throw new Error(`Agente sconosciuto: ${agentKey}`);

  const rc = new RequestContext();
  rc.set("nome", cfg.nome);
  rc.set("istruzioni", cfg.istruzioni);
  rc.set("modelId", cfg.modelId);
  rc.set("tools", cfg.tools);

  const res = await platformAgent.generate(messaggio, { requestContext: rc });
  return res;
}

const casi: Array<[string, string]> = [
  ["concierge", "Domani vado a Napoli: che tempo fa e come mi vesto?"],
  ["contabile", "Quanto fa 1250 diviso 4?"],
];

for (const [agentKey, domanda] of casi) {
  const cfg = AGENT_DB[agentKey];
  const res = await chat(agentKey, domanda);
  console.log(
    `\n[${cfg.nome}]  (modello: ${cfg.modelId}, tools: ${cfg.tools.join(", ")})`,
  );
  console.log(`Domanda: ${domanda}`);
  console.log(`Risposta: ${res.text}`);
  console.log(
    `Tool usati: ${res.toolCalls?.map((t: any) => t.payload?.toolName).join(", ") || "nessuno"}`,
  );
}
