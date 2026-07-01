/**
 * LIVELLO 4 - Output STRUTTURATO: dal testo libero al JSON validato.
 *
 * Concetto: finora l'agente rispondeva in linguaggio naturale. Ma se devi
 * USARE la risposta nel codice (salvarla in un DB, prendere decisioni), ti
 * serve un JSON con una forma garantita. Passi uno schema zod tramite "output"
 * e Mastra ti restituisce un oggetto gia validato in res.object.
 *
 * Caso reale: classificare un messaggio di un cliente.
 *
 * Avvio:  npm run 04
 */
import { Agent } from '@mastra/core/agent'
import { z } from 'zod'
import { model } from './model'

// 1) Definiamo la FORMA dell'output che vogliamo.
const schema = z.object({
  intent: z.enum(['reclamo', 'domanda', 'complimento', 'richiesta_rimborso']),
  sentiment: z.enum(['positivo', 'neutro', 'negativo']),
  prodotto: z.string().describe('Il prodotto citato, o "nessuno"'),
  urgenza: z.number().min(1).max(5).describe('1 = bassa, 5 = altissima'),
  riassunto: z.string().describe('Riassunto in una frase'),
})

const agent = new Agent({
  id: 'classificatore-ticket',
  name: 'Classificatore Ticket',
  instructions:
    'Analizzi i messaggi dei clienti e li classifichi. Sii oggettivo.',
  model,
})

const messaggio =
  'Ho comprato il vostro frullatore ProMix la settimana scorsa e si e gia rotto! ' +
  'E la seconda volta. Voglio essere rimborsato subito, sono molto deluso.'

// 2) Chiediamo output strutturato passando lo schema in "output".
const res = await agent.generate(messaggio, { output: schema })

// 3) res.object e GIA un oggetto tipizzato e validato: lo puoi usare nel codice.
console.log('\nMessaggio cliente:\n', messaggio)
console.log('\nAnalisi strutturata (res.object):')
console.log(JSON.stringify(res.object, null, 2))

// Esempio: prendere una decisione automatica sui dati strutturati.
if (res.object.intent === 'richiesta_rimborso' && res.object.urgenza >= 4) {
  console.log('\nAzione automatica: instrado il ticket al team rimborsi in PRIORITA.')
}
