import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { LibSQLStore } from "@mastra/libsql";
import { localPath } from "../../core/paths";
import { model } from "../../core/model";

const agent = new Agent({
  id: "assistente-con-memoria",
  name: "Assistente con Memoria",
  instructions:
    "Sei un assistente amichevole. Ricorda cio che l utente ti dice. Rispondi in italiano.",
  model,
  memory: new Memory({
    storage: new LibSQLStore({
      id: "memoria",
      url: "file:" + localPath(import.meta.url, "memory.db"),
    }),
  }),
});

const ctx = { memory: { resource: "user-123", thread: "chat-1" } };

const r1 = await agent.generate(
  "Ciao! Mi chiamo Viacheslav e soffro il freddo.",
  ctx,
);
console.log("Assistente:", r1.text);

const r2 = await agent.generate(
  "Come mi chiamo e cosa dovrei tenere a mente per i viaggi?",
  ctx,
);
console.log("Assistente:", r2.text);
