import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { model } from '../../core/model';

const weatherTool = createTool({
  id: "get-weather",
  description: "Ottiene il meteo attuale per una citta",
  inputSchema: z.object({
    city: z.string().describe('Il nome della citta, es. "Milano"'),
  }),
  outputSchema: z.object({
    report: z.string(),
  }),
  execute: async ({ city }) => {
    const r = await fetch(
      `https://wttr.in/${encodeURIComponent(city)}?format=3&lang=it`,
    );
    const report = await r.text();
    return { report };
  },
});

const agent = new Agent({
  id: "assistente-meteo",
  name: "Assistente Meteo",
  instructions: `Sei un assistente di viaggio. Quando l'utente nomina una citta,
    usa il tool get-weather per ottenere il meteo REALE e poi dai un consiglio
    pratico su come vestirsi. Rispondi in italiano.`,
  model,
  tools: { weatherTool },
});

const res = await agent.generate("Domani vado a Bologna, come mi vesto?");

console.log("\nRisposta:\n");
console.log(res.text);
console.log("\nTool chiamati:", JSON.stringify(res.toolCalls, null, 2));
