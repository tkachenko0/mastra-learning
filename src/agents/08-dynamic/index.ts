/**
 * LIVELLO 8 - Agenti DINAMICI: la base di una "piattaforma".
 *
 * Concetto: finora ogni agente era scritto fisso nel codice. Ma se vuoi una
 * piattaforma dove gli UTENTI creano i propri agenti da un'interfaccia, la
 * definizione deve vivere in un DATABASE, non nel codice.
 *
 * La soluzione in Mastra: UN SOLO agente "template" i cui campi (name,
 * instructions, e volendo model e tools) sono FUNZIONI che leggono il
 * RequestContext. A ogni richiesta carichi la config dell'utente e la passi.
 * Cosi un unico agente serve infiniti agenti "logici" definiti dagli utenti.
 *
 * Avvio:  npm run 08
 */
import { Agent } from '@mastra/core/agent'
import { RequestContext } from '@mastra/core/di'
import { model } from '../../core/model'

// Simuliamo il DATABASE: agenti che gli utenti hanno creato dalla UI.
// In produzione sarebbe una tabella (Postgres, ecc.).
const AGENT_DB: Record<string, { nome: string; istruzioni: string }> = {
  legale: {
    nome: 'Assistente Legale',
    istruzioni:
      'Sei un consulente legale prudente. Usa un tono formale e ricorda sempre che non sostituisci un avvocato. Rispondi in italiano.',
  },
  chef: {
    nome: 'Chef Stellato',
    istruzioni:
      'Sei uno chef entusiasta. Dai consigli di cucina pratici e appetitosi, con un tono caloroso. Rispondi in italiano.',
  },
}

// UN SOLO agente template: i campi sono FUNZIONI del requestContext.
const platformAgent = new Agent({
  id: 'platform-agent',
  name: ({ requestContext }) => requestContext.get('nome') ?? 'Agente',
  instructions: ({ requestContext }) => requestContext.get('istruzioni') ?? 'Sei un assistente.',
  model,
})

// La funzione che la tua piattaforma chiamerebbe a ogni messaggio.
async function chat(agentKey: string, messaggio: string): Promise<string> {
  const cfg = AGENT_DB[agentKey]
  if (!cfg) throw new Error(`Agente sconosciuto: ${agentKey}`)

  // Carichiamo la config dell'agente scelto nel RequestContext.
  const rc = new RequestContext()
  rc.set('nome', cfg.nome)
  rc.set('istruzioni', cfg.istruzioni)

  const res = await platformAgent.generate(messaggio, { requestContext: rc })
  return res.text
}

// Stessa identica domanda, due agenti "diversi" definiti dall'utente.
const domanda = 'In una frase: come gestisco un contratto di affitto scaduto?'

for (const agentKey of ['legale', 'chef']) {
  const risposta = await chat(agentKey, domanda)
  console.log(`\n[Agente: ${AGENT_DB[agentKey].nome}]`)
  console.log(risposta)
}

console.log(`
Nota: un solo agente nel codice, ma il comportamento cambia in base alla
config caricata a runtime. Aggiungendo model e tools come funzioni del
requestContext, ogni utente potrebbe scegliere modello e integrazioni diverse.
`)
