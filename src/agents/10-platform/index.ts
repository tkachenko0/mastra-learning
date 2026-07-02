/**
 * LIVELLO 10 - Piattaforma: agenti con MODEL e TOOLS dinamici dal "DB".
 *
 * Estende il livello 08. Li' variavano solo nome e istruzioni; qui ogni agente
 * definito dall'utente sceglie ANCHE:
 *   - quale MODELLO usare (es. uno piu potente vs uno piu economico/veloce)
 *   - quali TOOLS (integrazioni) ha abilitato
 *
 * Sempre con UN SOLO agente template: i campi sono funzioni del RequestContext.
 * Questa e' la struttura di base di una piattaforma dove gli utenti costruiscono
 * agenti diversi da un'interfaccia, e tu servi tutti con lo stesso codice.
 *
 * Avvio:  npm run 10
 */
import { Agent } from '@mastra/core/agent'
import { createTool } from '@mastra/core/tools'
import { RequestContext } from '@mastra/core/di'
import { z } from 'zod'
import { makeModel } from '../../core/model'

// --- Registro dei tool disponibili sulla piattaforma ---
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

const calculatorTool = createTool({
  id: 'calculator',
  description: 'Esegue un calcolo aritmetico tra due numeri',
  inputSchema: z.object({
    a: z.number(),
    b: z.number(),
    operazione: z.enum(['somma', 'sottrai', 'moltiplica', 'dividi']),
  }),
  outputSchema: z.object({ risultato: z.number() }),
  execute: async ({ a, b, operazione }) => {
    const ops = {
      somma: a + b,
      sottrai: a - b,
      moltiplica: a * b,
      dividi: b !== 0 ? a / b : NaN,
    }
    return { risultato: ops[operazione] }
  },
})

const TOOL_REGISTRY: Record<string, any> = {
  weather: weatherTool,
  calculator: calculatorTool,
}

// --- Il "DATABASE" degli agenti creati dagli utenti ---
// Ogni riga: modello scelto + tool abilitati + istruzioni.
const AGENT_DB: Record<
  string,
  { nome: string; modelId: string; tools: string[]; istruzioni: string }
> = {
  concierge: {
    nome: 'Concierge Viaggi',
    modelId: 'llama-3.3-70b-versatile', // modello piu capace
    tools: ['weather'],
    istruzioni:
      'Sei un concierge di viaggio. Usa il meteo per dare consigli. Rispondi in italiano.',
  },
  contabile: {
    nome: 'Assistente Contabile',
    modelId: 'llama-3.1-8b-instant', // modello piu piccolo/veloce
    tools: ['calculator'],
    istruzioni:
      'Sei un assistente contabile preciso. Usa il calcolatore per i conti. Rispondi in italiano.',
  },
}

// --- UN SOLO agente template: model e tools sono FUNZIONI del requestContext ---
const platformAgent = new Agent({
  id: 'platform-agent',
  name: ({ requestContext }) => requestContext.get('nome') ?? 'Agente',
  instructions: ({ requestContext }) => requestContext.get('istruzioni') ?? 'Sei un assistente.',
  // MODELLO dinamico: cambia in base alla config dell'agente scelto.
  model: ({ requestContext }) => makeModel(requestContext.get('modelId')),
  // TOOLS dinamici: solo quelli abilitati per quell'agente.
  tools: ({ requestContext }) => {
    const abilitati: string[] = requestContext.get('tools') ?? []
    return Object.fromEntries(abilitati.map((k) => [k, TOOL_REGISTRY[k]]))
  },
})

async function chat(agentKey: string, messaggio: string) {
  const cfg = AGENT_DB[agentKey]
  if (!cfg) throw new Error(`Agente sconosciuto: ${agentKey}`)

  const rc = new RequestContext()
  rc.set('nome', cfg.nome)
  rc.set('istruzioni', cfg.istruzioni)
  rc.set('modelId', cfg.modelId)
  rc.set('tools', cfg.tools)

  const res = await platformAgent.generate(messaggio, { requestContext: rc })
  return res
}

// Ogni agente riceve una domanda adatta ai SUOI tool.
const casi: Array<[string, string]> = [
  ['concierge', 'Domani vado a Napoli: che tempo fa e come mi vesto?'],
  ['contabile', 'Quanto fa 1250 diviso 4?'],
]

for (const [agentKey, domanda] of casi) {
  const cfg = AGENT_DB[agentKey]
  const res = await chat(agentKey, domanda)
  console.log(`\n[${cfg.nome}]  (modello: ${cfg.modelId}, tools: ${cfg.tools.join(', ')})`)
  console.log(`Domanda: ${domanda}`)
  console.log(`Risposta: ${res.text}`)
  console.log(`Tool usati: ${res.toolCalls?.map((t: any) => t.payload?.toolName).join(', ') || 'nessuno'}`)
}

console.log(`
Stesso codice, agenti diversi: modello e integrazioni cambiano a runtime in
base alla config nel "DB". In una piattaforma reale quella config arriva dalla
UI dove l'utente compone il suo agente.
`)
