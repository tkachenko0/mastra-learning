/**
 * LIVELLO 13 - Human-in-the-loop: il workflow si ferma e aspetta un umano.
 *
 * Concetto: alcune azioni non devono essere automatiche. Un workflow puo'
 * SOSPENDERSI a meta', aspettare una decisione umana (approvazione), e poi
 * RIPRENDERE da dove si era fermato. In Mastra: uno step chiama suspend(...),
 * e piu' tardi chiami run.resume({ resumeData, step }) con la decisione.
 *
 * Caso: approvazione di un rimborso sopra una certa soglia.
 *
 * Avvio:  npm run 13
 */
import { rmSync } from 'node:fs'
import { localPath } from '../../core/paths'
import { Mastra } from '@mastra/core'
import { createWorkflow, createStep } from '@mastra/core/workflows'
import { LibSQLStore } from '@mastra/libsql'
import { z } from 'zod'

// --- Step 1: prepara la richiesta di rimborso ---
const preparaRimborso = createStep({
  id: 'prepara-rimborso',
  inputSchema: z.object({ cliente: z.string(), importo: z.number() }),
  outputSchema: z.object({ cliente: z.string(), importo: z.number() }),
  execute: async ({ inputData }) => {
    console.log(`  Step 1: preparo rimborso di ${inputData.importo} EUR per ${inputData.cliente}`)
    return inputData
  },
})

// --- Step 2: approvazione umana (SI SOSPENDE) ---
const approvazioneUmana = createStep({
  id: 'approvazione-umana',
  inputSchema: z.object({ cliente: z.string(), importo: z.number() }),
  // Cosa mostriamo all'umano quando ci fermiamo:
  suspendSchema: z.object({ messaggio: z.string(), importo: z.number() }),
  // Cosa ci aspettiamo indietro dall'umano:
  resumeSchema: z.object({ approvato: z.boolean(), nota: z.string().optional() }),
  outputSchema: z.object({
    cliente: z.string(),
    importo: z.number(),
    approvato: z.boolean(),
    nota: z.string().optional(),
  }),
  execute: async ({ inputData, resumeData, suspend }) => {
    // Rimborsi piccoli: approvazione automatica, niente sospensione.
    if (inputData.importo <= 100) {
      return { ...inputData, approvato: true, nota: 'auto-approvato (sotto soglia)' }
    }
    // Prima volta (nessun resumeData): ci SOSPENDIAMO in attesa dell'umano.
    if (!resumeData) {
      return await suspend({
        messaggio: `Serve approvazione per un rimborso di ${inputData.importo} EUR`,
        importo: inputData.importo,
      })
    }
    // Ripresa: abbiamo la decisione umana.
    return { ...inputData, approvato: resumeData.approvato, nota: resumeData.nota }
  },
})

// --- Step 3: esegue in base alla decisione ---
const eseguiRimborso = createStep({
  id: 'esegui-rimborso',
  inputSchema: approvazioneUmana.outputSchema,
  outputSchema: z.object({ esito: z.string() }),
  execute: async ({ inputData }) => {
    const esito = inputData.approvato
      ? `Rimborso di ${inputData.importo} EUR EROGATO a ${inputData.cliente}. (${inputData.nota ?? ''})`
      : `Rimborso di ${inputData.importo} EUR RIFIUTATO per ${inputData.cliente}. (${inputData.nota ?? ''})`
    return { esito }
  },
})

const workflowRimborsi = createWorkflow({
  id: 'rimborsi',
  inputSchema: z.object({ cliente: z.string(), importo: z.number() }),
  outputSchema: z.object({ esito: z.string() }),
})
  .then(preparaRimborso)
  .then(approvazioneUmana)
  .then(eseguiRimborso)
  .commit()

// La sospensione/ripresa richiede uno STORAGE per salvare lo stato del run.
// Registriamo il workflow in un'istanza Mastra con storage su file.
const dbPath = localPath(import.meta.url, 'hitl.db')
rmSync(dbPath, { force: true })
const mastra = new Mastra({
  workflows: { rimborsi: workflowRimborsi },
  storage: new LibSQLStore({ id: 'hitl', url: 'file:' + dbPath }),
})
const rimborsi = mastra.getWorkflow('rimborsi')

// Funzione che simula: avvio + (se serve) decisione umana + ripresa.
async function processa(cliente: string, importo: number, decisioneUmana: boolean) {
  console.log(`\n=== Richiesta: ${cliente}, ${importo} EUR ===`)
  const run = await rimborsi.createRun()
  let res = await run.start({ inputData: { cliente, importo } })

  if (res.status === 'suspended') {
    console.log('  Step 2: WORKFLOW SOSPESO, in attesa di approvazione umana...')
    // In una app reale qui passerebbero minuti/giorni: un umano clicca in una UI.
    // Simuliamo la decisione e RIPRENDIAMO il workflow da dove si era fermato.
    res = await run.resume({
      resumeData: { approvato: decisioneUmana, nota: decisioneUmana ? 'approvato dal manager' : 'respinto dal manager' },
      step: approvazioneUmana,
    })
  }

  if (res.status === 'success') console.log('  Esito:', res.result.esito)
  else console.log('  Stato finale:', res.status)
}

// Caso 1: piccolo -> auto-approvato (nessuna sospensione).
await processa('Anna', 40, true)
// Caso 2: grande -> si sospende, poi un umano APPROVA.
await processa('Marco', 250, true)
// Caso 3: grande -> si sospende, poi un umano RIFIUTA.
await processa('Luca', 800, false)
