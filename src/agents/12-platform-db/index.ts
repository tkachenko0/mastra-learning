/**
 * LIVELLO 12 - Config degli agenti su un DATABASE reale (LibSQL).
 *
 * Nei livelli 8 e 10 l'AGENT_DB era un oggetto in memoria. Qui e' una vera
 * tabella su database: e' cosi' che funziona una piattaforma in produzione.
 * Gli utenti creano/modificano agenti (righe nella tabella) e il codice li
 * carica a runtime. Usiamo il client LibSQL (file locale, ma potrebbe essere
 * Turso in cloud o Postgres con un altro adapter).
 *
 * Flusso: assicura tabella -> semina 2 agenti -> carica dal DB -> esegui.
 *
 * Avvio:  npm run 12
 */
import { createClient } from '@libsql/client'
import { localPath } from '../../core/paths'
import { Agent } from '@mastra/core/agent'
import { createTool } from '@mastra/core/tools'
import { RequestContext } from '@mastra/core/di'
import { z } from 'zod'
import { makeModel } from '../../core/model'

// --- Tool disponibili sulla piattaforma ---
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
const TOOL_REGISTRY: Record<string, any> = { weather: weatherTool }

// --- Forma di una config agente (validata quando la leggiamo dal DB) ---
const AgentConfig = z.object({
  nome: z.string(),
  modelId: z.string(),
  tools: z.array(z.string()),
  istruzioni: z.string(),
})
type AgentConfig = z.infer<typeof AgentConfig>

// --- Strato di accesso al DB (il "repository" degli agenti) ---
const db = createClient({ url: 'file:' + localPath(import.meta.url, 'platform.db') })

async function ensureSchema() {
  await db.execute(
    `CREATE TABLE IF NOT EXISTS agents (
       id     TEXT PRIMARY KEY,
       config TEXT NOT NULL
     )`,
  )
}

async function saveAgent(id: string, config: AgentConfig) {
  await db.execute({
    sql: `INSERT INTO agents (id, config) VALUES (?, ?)
          ON CONFLICT(id) DO UPDATE SET config = excluded.config`,
    args: [id, JSON.stringify(config)],
  })
}

async function loadAgent(id: string): Promise<AgentConfig> {
  const res = await db.execute({ sql: `SELECT config FROM agents WHERE id = ?`, args: [id] })
  if (res.rows.length === 0) throw new Error(`Agente non trovato nel DB: ${id}`)
  // Validiamo cio' che arriva dal DB con zod: mai fidarsi dei dati grezzi.
  return AgentConfig.parse(JSON.parse(res.rows[0].config as string))
}

async function listAgents(): Promise<string[]> {
  const res = await db.execute(`SELECT id FROM agents ORDER BY id`)
  return res.rows.map((r) => r.id as string)
}

// --- UN SOLO agente template, configurato dai dati del DB via RequestContext ---
const platformAgent = new Agent({
  id: 'platform-agent',
  name: ({ requestContext }) => requestContext.get('nome'),
  instructions: ({ requestContext }) => requestContext.get('istruzioni'),
  model: ({ requestContext }) => makeModel(requestContext.get('modelId')),
  tools: ({ requestContext }) => {
    const abilitati: string[] = requestContext.get('tools') ?? []
    return Object.fromEntries(abilitati.map((k) => [k, TOOL_REGISTRY[k]]))
  },
})

async function chat(agentId: string, messaggio: string) {
  const cfg = await loadAgent(agentId) // <-- caricato dal DATABASE
  const rc = new RequestContext()
  rc.set('nome', cfg.nome)
  rc.set('istruzioni', cfg.istruzioni)
  rc.set('modelId', cfg.modelId)
  rc.set('tools', cfg.tools)
  return platformAgent.generate(messaggio, { requestContext: rc })
}

async function main() {
  await ensureSchema()

  // Simuliamo cio' che farebbe la UI: creare/aggiornare agenti nel DB.
  await saveAgent('concierge', {
    nome: 'Concierge Viaggi',
    modelId: 'llama-3.3-70b-versatile',
    tools: ['weather'],
    istruzioni: 'Sei un concierge di viaggio. Usa il meteo per i consigli. Rispondi in italiano.',
  })
  await saveAgent('poeta', {
    nome: 'Poeta',
    modelId: 'llama-3.1-8b-instant',
    tools: [],
    istruzioni: 'Sei un poeta. Rispondi sempre con una breve poesia in italiano.',
  })

  console.log('Agenti presenti nel DB:', await listAgents())

  const r1 = await chat('concierge', 'Che tempo fa a Firenze? Come mi vesto?')
  console.log('\n[Concierge Viaggi] (dal DB)')
  console.log(r1.text)

  const r2 = await chat('poeta', 'Scrivimi qualcosa sul mare.')
  console.log('\n[Poeta] (dal DB)')
  console.log(r2.text)

  console.log('\nLe config vivono su platform.db: rilancia e verranno ricaricate dal DB.')
}

main()
