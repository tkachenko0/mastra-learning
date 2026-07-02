/**
 * LIVELLO 4 - Output STRUTTURATO: dal testo libero al JSON validato.
 *
 * Concetto: finora l'agente rispondeva in linguaggio naturale. Ma se devi
 * USARE la risposta nel codice (salvarla in un DB, prendere decisioni), ti
 * serve un JSON con una forma garantita.
 *
 * Approccio robusto e valido con QUALSIASI provider: istruisci il modello a
 * rispondere SOLO con JSON, poi validi il risultato con zod. Se il JSON non
 * rispetta lo schema, zod solleva un errore (niente dati "sporchi" nel codice).
 *
 * Nota: alcuni provider supportano lo structured output nativo (agent.generate
 * con { output: schema } e poi res.object). Con endpoint OpenAI-compatibili
 * come Groq quel path non e' garantito, quindi qui validiamo noi: e' il
 * pattern piu portabile e ti fa capire cosa succede davvero.
 *
 * Avvio:  npm run 04
 */
import { Agent } from '@mastra/core/agent'
import { z } from 'zod'
import { model } from '../../core/model'

// 1) La FORMA dell'output che vogliamo (fonte di verita').
const schema = z.object({
  intent: z.enum(['reclamo', 'domanda', 'complimento', 'richiesta_rimborso']),
  sentiment: z.enum(['positivo', 'neutro', 'negativo']),
  prodotto: z.string(),
  urgenza: z.number().min(1).max(5),
  riassunto: z.string(),
})

const agent = new Agent({
  id: 'classificatore-ticket',
  name: 'Classificatore Ticket',
  instructions: `Analizzi i messaggi dei clienti e li classifichi in modo oggettivo.
    Rispondi SEMPRE e SOLO con un oggetto JSON valido, senza markdown ne testo extra.
    Campi richiesti:
      - intent: uno tra "reclamo", "domanda", "complimento", "richiesta_rimborso"
      - sentiment: uno tra "positivo", "neutro", "negativo"
      - prodotto: il prodotto citato, o "nessuno"
      - urgenza: numero da 1 (bassa) a 5 (altissima)
      - riassunto: una frase`,
  model,
})

const messaggio =
  'Ho comprato il vostro frullatore ProMix la settimana scorsa e si e gia rotto! ' +
  'E la seconda volta. Voglio essere rimborsato subito, sono molto deluso.'

const res = await agent.generate(messaggio)

// 2) Estraiamo il blocco JSON (dal primo { all'ultimo }) e lo validiamo con zod.
function extractJson(text: string): string {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end === -1) throw new Error(`Nessun JSON trovato in: ${text}`)
  return text.slice(start, end + 1)
}

// schema.parse -> se non rispetta la forma, ERRORE. Altrimenti oggetto TIPIZZATO.
const analisi = schema.parse(JSON.parse(extractJson(res.text)))

console.log('\nMessaggio cliente:\n', messaggio)
console.log('\nAnalisi strutturata e validata:')
console.log(JSON.stringify(analisi, null, 2))

// 3) Ora possiamo ragionare sui dati in modo sicuro e tipizzato.
if (analisi.intent === 'richiesta_rimborso' && analisi.urgenza >= 4) {
  console.log('\nAzione automatica: instrado il ticket al team rimborsi in PRIORITA.')
}
