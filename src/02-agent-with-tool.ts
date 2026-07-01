/**
 * LIVELLO 2 - Un agente che AGISCE: gli diamo un "tool".
 *
 * Concetto: da solo un LLM sa solo generare testo. Un TOOL gli da una capacita
 * concreta (chiamare un'API, leggere un DB, fare un calcolo). L'agente decide
 * DA SOLO se e quando usarlo, leggendo la "description" del tool.
 *
 * Qui creiamo un tool meteo che chiama un'API reale (wttr.in, senza chiave).
 *
 * Avvio:  npm run 02
 */
import { Agent } from '@mastra/core/agent'
import { createTool } from '@mastra/core/tools'
import { z } from 'zod'
import { model } from './model'

// 1) Il tool. Nota le tre parti fondamentali:
const weatherTool = createTool({
  id: 'get-weather',
  // La description e cio che l'LLM legge per capire QUANDO usarlo. Sii chiaro.
  description: 'Ottiene il meteo attuale per una citta',
  // inputSchema: cosa deve fornire l'LLM per chiamarlo (validato con zod).
  inputSchema: z.object({
    city: z.string().describe('Il nome della citta, es. "Milano"'),
  }),
  // outputSchema: cosa restituisce il tool.
  outputSchema: z.object({
    report: z.string(),
  }),
  // execute: la logica vera. Qui gira codice TUO, non l'LLM.
  // Riceve DIRETTAMENTE l'input validato dallo schema (qui { city }).
  execute: async ({ city }) => {
    const r = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=3&lang=it`)
    const report = await r.text()
    return { report }
  },
})

// 2) Colleghiamo il tool all'agente.
const agent = new Agent({
  id: 'assistente-meteo',
  name: 'Assistente Meteo',
  instructions: `Sei un assistente di viaggio. Quando l'utente nomina una citta,
    usa il tool get-weather per ottenere il meteo REALE e poi dai un consiglio
    pratico su come vestirsi. Rispondi in italiano.`,
  model,
  tools: { weatherTool }, // <-- qui
})

// 3) Proviamo. Guarda: NON chiamiamo noi il tool. Lo decide l'agente.
const res = await agent.generate('Domani vado a Bologna, come mi vesto?')

console.log('\nRisposta:\n')
console.log(res.text)

// Utile per capire cosa e successo "sotto": quali tool ha chiamato l'agente.
console.log('\nTool chiamati:', JSON.stringify(res.toolCalls, null, 2))
