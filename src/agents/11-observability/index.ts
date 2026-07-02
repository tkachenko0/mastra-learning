/**
 * LIVELLO 11 - OBSERVABILITY: vedere cosa fa l'agente "sotto".
 *
 * Concetto: in produzione devi poter osservare ogni esecuzione: quali tool
 * ha chiamato l'agente, quante volte ha interrogato il modello, quanti token,
 * quanto e' durato, e dove eventualmente ha fallito. Mastra genera queste
 * "trace" in automatico: basta configurare l'observability sull'istanza.
 *
 * Qui usiamo il ConsoleExporter, che stampa le trace nel terminale. In
 * produzione useresti la Studio UI di Mastra o un backend OpenTelemetry
 * (Langfuse, Datadog, Braintrust, ...): stesso meccanismo, altro exporter.
 *
 * Avvio:  npm run 11
 */
import { Mastra } from '@mastra/core'
import { Agent } from '@mastra/core/agent'
import { createTool } from '@mastra/core/tools'
import { Observability, ConsoleExporter } from '@mastra/observability'
import { z } from 'zod'
import { model } from '../../core/model'

const weatherTool = createTool({
  id: 'get-weather',
  description: 'Ottiene il meteo attuale per una citta',
  inputSchema: z.object({ city: z.string() }),
  outputSchema: z.object({ report: z.string() }),
  execute: async ({ city }) => {
    const r = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=3&lang=it`)
    return { report: await r.text() }
  },
})

const agent = new Agent({
  id: 'assistente-tracciato',
  name: 'Assistente Tracciato',
  instructions:
    'Sei un assistente di viaggio. Usa il meteo per consigliare come vestirsi. Rispondi in italiano.',
  model,
  tools: { weatherTool },
})

// Registriamo l'agente in un'istanza Mastra CON observability attiva.
const mastra = new Mastra({
  agents: { assistenteTracciato: agent },
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'mastra-learning',
        exporters: [new ConsoleExporter()], // stampa le trace nel terminale
      },
    },
  }),
})

// Chiamiamo l'agente attraverso l'istanza, cosi il tracing e' attivo.
const tracciato = mastra.getAgent('assistenteTracciato')

console.log('Eseguo l\'agente. Sotto vedrai le TRACE generate da Mastra:\n')
const res = await tracciato.generate('Che tempo fa a Torino? Come mi vesto?')

console.log('\n=== Risposta finale ===')
console.log(res.text)

// Chiusura pulita: lascia che gli exporter finiscano di scrivere.
await mastra.shutdown?.()
