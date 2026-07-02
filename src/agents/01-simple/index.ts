import { Agent } from "@mastra/core/agent";
import { model } from '../../core/model';

const agent = new Agent({
  id: "assistente-base",
  name: "Assistente Base",
  instructions:
    "Sei un assistente conciso e amichevole. Rispondi sempre in italiano.",
  model,
});

const res = await agent.generate("Spiegami in 2 frasi cos e un agente AI.");

console.log(res.text);
console.log("\nToken usati:", res.usage);
