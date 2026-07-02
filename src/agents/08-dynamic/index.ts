import { Agent } from "@mastra/core/agent";
import { RequestContext } from "@mastra/core/di";
import { model } from "../../core/model";

const AGENT_DB = {
  legale: {
    nome: "Assistente Legale",
    istruzioni:
      "Sei un consulente legale prudente. Usa un tono formale e ricorda sempre che non sostituisci un avvocato. Rispondi in italiano.",
  },
  chef: {
    nome: "Chef Stellato",
    istruzioni:
      "Sei uno chef entusiasta. Dai consigli di cucina pratici e appetitosi, con un tono caloroso. Rispondi in italiano.",
  },
} as const;

type AgentName = keyof typeof AGENT_DB;

const platformAgent = new Agent({
  id: "platform-agent",
  name: "Platform Agent",
  instructions: ({ requestContext }) =>
    requestContext.get("istruzioni") ?? "Sei un assistente.",
  model,
});

async function chat(agentKey: AgentName, messaggio: string): Promise<string> {
  const cfg = AGENT_DB[agentKey];
  if (!cfg) throw new Error(`Agente sconosciuto: ${agentKey}`);

  const rc = new RequestContext();
  rc.set("nome", cfg.nome);
  rc.set("istruzioni", cfg.istruzioni);

  const res = await platformAgent.generate(messaggio, { requestContext: rc });
  return res.text;
}

const domanda = "In una frase: come gestisco un contratto di affitto scaduto?";

for (const agentKey of ["legale", "chef"] as const) {
  const risposta = await chat(agentKey, domanda);
  console.log(`\n[Agente: ${AGENT_DB[agentKey].nome}]`);
  console.log(risposta);
}
