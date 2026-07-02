/**
 * LIVELLO 5 — WORKFLOW: passi deterministici concatenati.
 *
 * Concetto: un agente "ragiona" e decide (imprevedibile). Un WORKFLOW invece
 * esegue una sequenza FISSA di passi che decidi tu — perfetto quando il processo
 * è noto (es. "valida ordine -> calcola spedizione -> applica sconto").
 *
 * Ogni passo è un createStep con input/output schema. Li concateni con
 * .then(...).then(...).commit(). Un passo può essere codice puro (come qui)
 * OPPURE un agente / un tool.
 *
 * NB: questo esempio è codice PURO (niente LLM) apposta, così gira SENZA API key.
 *
 * Avvio:  npm run 05
 */
import { createWorkflow, createStep } from "@mastra/core/workflows";
import { z } from "zod";

// --- Passo 1: calcola il costo di spedizione in base al paese ---
const calcolaSpedizione = createStep({
  id: "calcola-spedizione",
  inputSchema: z.object({
    totale: z.number(),
    paese: z.enum(["IT", "EU", "WORLD"]),
  }),
  outputSchema: z.object({
    totale: z.number(),
    spedizione: z.number(),
  }),
  // Ogni step riceve { inputData } = l'output del passo precedente
  // (o l'input del workflow, se è il primo passo).
  execute: async ({ inputData }) => {
    const tariffe = { IT: 5, EU: 12, WORLD: 25 };
    return {
      totale: inputData.totale,
      spedizione: tariffe[inputData.paese],
    };
  },
});

// --- Passo 2: applica sconto "spedizione gratis sopra i 50€" e calcola il finale ---
const applicaSconto = createStep({
  id: "applica-sconto",
  inputSchema: z.object({
    totale: z.number(),
    spedizione: z.number(),
  }),
  outputSchema: z.object({
    totale: z.number(),
    spedizione: z.number(),
    daPagare: z.number(),
    note: z.string(),
  }),
  execute: async ({ inputData }) => {
    const spedizioneGratis = inputData.totale >= 50;
    const spedizione = spedizioneGratis ? 0 : inputData.spedizione;
    return {
      totale: inputData.totale,
      spedizione,
      daPagare: inputData.totale + spedizione,
      note: spedizioneGratis
        ? "Spedizione gratuita (ordine ≥ 50€)"
        : "Spedizione a pagamento",
    };
  },
});

// --- Componiamo il workflow: passo1 -> passo2 -> commit ---
const checkout = createWorkflow({
  id: "checkout",
  inputSchema: z.object({
    totale: z.number(),
    paese: z.enum(["IT", "EU", "WORLD"]),
  }),
  outputSchema: applicaSconto.outputSchema,
})
  .then(calcolaSpedizione)
  .then(applicaSconto)
  .commit();

// --- Eseguiamo per due ordini diversi ---
for (const ordine of [
  { totale: 30, paese: "IT" as const },
  { totale: 80, paese: "WORLD" as const },
]) {
  const run = await checkout.createRun();
  const res = await run.start({ inputData: ordine });

  console.log(`\nOrdine:`, ordine);
  if (res.status === "success") {
    console.log("Risultato:", res.result);
  } else {
    console.log("Stato:", res.status);
  }
}

console.log(`
Prossimo passo: sostituisci uno step con un AGENTE.
    createStep accetta anche un agent:  createStep(ilMioAgente)
    Così mescoli logica deterministica (workflow) e ragionamento (agente).
    Mastra supporta anche .branch() (rami condizionali), .parallel(),
    .foreach() (loop su array) e .dowhile() (loop con condizione).
`);
