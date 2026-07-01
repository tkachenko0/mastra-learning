/**
 * LIVELLO 1 - L'agente piu semplice possibile.
 *
 * Concetto: un Agent e un LLM + un "carattere" (instructions). Nient'altro.
 * Qui non ci sono tool ne memoria: chiedi, l'LLM risponde. E il "Hello World".
 *
 * Avvio:  npm run 01
 */
import { Agent } from '@mastra/core/agent'
import { model } from './model' // config del modello (Groq), centralizzata

// 1) Definiamo l'agente.
const agent = new Agent({
  id: 'assistente-base',
  name: 'Assistente Base',
  // Le "instructions" sono il system prompt: definiscono ruolo e comportamento.
  instructions:
    'Sei un assistente conciso e amichevole. Rispondi sempre in italiano.',
  model, // il modello arriva da src/model.ts
})

// 2) Lo usiamo. generate() attende la risposta completa e la restituisce.
const res = await agent.generate('Spiegami in 2 frasi cos e un agente AI.')

console.log('\nRisposta:\n')
console.log(res.text)
console.log('\nToken usati:', res.usage)
