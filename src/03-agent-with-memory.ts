/**
 * LIVELLO 3 - Un agente che RICORDA: aggiungiamo la memoria.
 *
 * Concetto: di default ogni chiamata e isolata (l'agente non ricorda nulla).
 * La MEMORY persiste la conversazione su un database, indicizzata da:
 *   - resource : CHI e (l'utente/tenant)  -> es. "user-123"
 *   - thread   : QUALE conversazione       -> es. "chat-1"
 * Riusando gli stessi id, l'agente ritrova il contesto passato.
 *
 * Qui usiamo LibSQL, che salva su un semplice file locale (memory.db).
 *
 * Avvio:  npm run 03
 */
import { Agent } from '@mastra/core/agent'
import { Memory } from '@mastra/memory'
import { LibSQLStore } from '@mastra/libsql'
import { model } from './model'

const agent = new Agent({
  id: 'assistente-con-memoria',
  name: 'Assistente con Memoria',
  instructions:
    'Sei un assistente amichevole. Ricorda cio che l utente ti dice. Rispondi in italiano.',
  model,
  // La memoria: storage su file locale.
  memory: new Memory({
    storage: new LibSQLStore({ url: 'file:./memory.db' }),
  }),
})

// Identificativi della conversazione: stessi id = stessa "storia".
const ctx = { memory: { resource: 'user-123', thread: 'chat-1' } }

// --- Primo messaggio: diamo un'informazione ---
const r1 = await agent.generate('Ciao! Mi chiamo Viacheslav e soffro il freddo.', ctx)
console.log('\nTurno 1 -> Mi chiamo Viacheslav e soffro il freddo.')
console.log('Assistente:', r1.text)

// --- Secondo messaggio: NON ripetiamo il nome. Deve ricordarlo dalla memoria ---
const r2 = await agent.generate('Come mi chiamo e cosa dovrei tenere a mente per i viaggi?', ctx)
console.log('\nTurno 2 -> Come mi chiamo e cosa devo ricordare?')
console.log('Assistente:', r2.text)

console.log('\nRilancia "npm run 03": ricordera tra un esecuzione e l altra (e su file).')
