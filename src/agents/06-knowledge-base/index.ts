/**
 * LIVELLO 6 - RAG: far rispondere l'agente sui TUOI documenti.
 *
 * Concetto: l'LLM non conosce i tuoi dati privati. Con la RAG (Retrieval
 * Augmented Generation) recuperi i pezzi di testo piu pertinenti da una tua
 * base di conoscenza e li passi all'agente come contesto. Pipeline classica:
 *
 *   1. CHUNK   - spezzi i documenti in pezzi
 *   2. EMBED   - trasformi ogni pezzo in un vettore numerico
 *   3. STORE   - salvi i vettori in un vector store
 *   4. QUERY   - a domanda fatta, cerchi i pezzi piu simili
 *   5. ANSWER  - passi quei pezzi all'agente che risponde "ancorato" ai dati
 *
 * Nota: Groq fa solo chat, non embeddings. Per gli embeddings usiamo fastembed,
 * che gira in LOCALE (nessuna API key; il primo run scarica un piccolo modello).
 *
 * Avvio:  npm run 06
 */
import { rmSync } from 'node:fs'
import { localPath } from '../../core/paths'
import { Agent } from '@mastra/core/agent'
import { MDocument } from '@mastra/rag'
import { fastembed } from '@mastra/fastembed'
import { LibSQLVector } from '@mastra/libsql'
import { model } from '../../core/model'

// La nostra "base di conoscenza" privata (in un caso reale: PDF, pagine, DB...).
const KB = `
Avvale Robotics - Manuale di supporto.
Il robot aspirapolvere modello AV-9 ha un'autonomia di 120 minuti e si ricarica in 3 ore.
La garanzia sul modello AV-9 dura 24 mesi dalla data di acquisto.
Per resettare l'AV-9 tieni premuto il tasto HOME per 10 secondi finche il LED lampeggia blu.
Il modello AV-5 e' un modello piu economico con autonomia di 60 minuti e garanzia di 12 mesi.
I ricambi (spazzole e filtri) si ordinano dal sito nella sezione Accessori.
L'assistenza telefonica e' attiva dal lunedi al venerdi, dalle 9 alle 18.
`

const INDEX = 'kb'

async function main() {
  // 1) CHUNK
  const doc = MDocument.fromText(KB)
  const chunks = await doc.chunk({ strategy: 'recursive', maxSize: 200, overlap: 20 })
  console.log(`Chunk creati: ${chunks.length}`)

  // 2) EMBED (in locale con fastembed -> vettori a 384 dimensioni)
  const { embeddings } = await fastembed.doEmbed({ values: chunks.map((c) => c.text) })

  // 3) STORE (vector store su file locale; ripartiamo puliti ad ogni run)
  const dbPath = localPath(import.meta.url, 'rag.db')
  rmSync(dbPath, { force: true })
  const store = new LibSQLVector({ id: 'kb-store', url: 'file:' + dbPath })
  await store.createIndex({ indexName: INDEX, dimension: embeddings[0].length })
  await store.upsert({
    indexName: INDEX,
    vectors: embeddings,
    metadata: chunks.map((c) => ({ text: c.text })), // salviamo il testo nel metadata
  })

  // L'agente che risponde SOLO sulla base del contesto fornito.
  const agent = new Agent({
    id: 'assistente-kb',
    name: 'Assistente Knowledge Base',
    instructions: `Rispondi alle domande usando ESCLUSIVAMENTE il contesto fornito.
      Se l'informazione non c'e' nel contesto, dillo chiaramente. Rispondi in italiano.`,
    model,
  })

  const domande = [
    'Quanto dura la garanzia dell AV-9?',
    'Come resetto il robot AV-9?',
    'Il robot funziona sott acqua?', // risposta non presente: deve dirlo
  ]

  for (const domanda of domande) {
    // 4) QUERY: embed della domanda -> cerco i 2 chunk piu simili
    const { embeddings: qv } = await fastembed.doEmbed({ values: [domanda] })
    const results = await store.query({ indexName: INDEX, queryVector: qv[0], topK: 2 })
    const contesto = results.map((r) => `- ${r.metadata?.text?.trim()}`).join('\n')

    // 5) ANSWER: passo il contesto recuperato all'agente
    const res = await agent.generate(
      `Contesto:\n${contesto}\n\nDomanda: ${domanda}`,
    )

    console.log(`\nDomanda: ${domanda}`)
    console.log(`Contesto recuperato (score piu alto = ${results[0]?.score.toFixed(3)}):`)
    console.log(contesto)
    console.log(`Risposta: ${res.text}`)
  }
}

main()
