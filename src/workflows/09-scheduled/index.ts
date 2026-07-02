/**
 * LIVELLO 9 - SCHEDULAZIONE: un workflow che parte da solo su cron.
 *
 * Concetto: oltre a lanciare i workflow a mano, puoi farli partire in
 * automatico su base temporale (report giornaliero, sync notturno, ecc.).
 * Basta un campo "schedule: { cron }" sul workflow e registrarlo in
 * un'istanza Mastra con uno storage. La scheduler viene attivata da sola.
 *
 * Qui usiamo un cron a 6 campi (con i secondi) per vedere i tick subito.
 *
 * IMPORTANTE sul deploy: lo scheduler nativo funziona dove il processo resta
 * vivo (server/container: Fly, Railway, Render, VPS...). Su serverless
 * (Vercel, Lambda, Cloudflare Workers) il processo si spegne tra una richiesta
 * e l'altra: li serve @mastra/inngest o un cron esterno che chiama un endpoint.
 *
 * Avvio:  npm run 09   (gira per ~13s e poi si ferma da solo)
 */
import { rmSync } from 'node:fs'
import { localPath } from '../../core/paths'
import { Mastra } from '@mastra/core'
import { createWorkflow, createStep } from '@mastra/core/workflows'
import { LibSQLStore } from '@mastra/libsql'
import { z } from 'zod'

// Il passo che vogliamo eseguire periodicamente.
const tick = createStep({
  id: 'tick',
  inputSchema: z.object({}),
  outputSchema: z.object({ eseguitoAlle: z.string() }),
  execute: async () => {
    const ora = new Date().toLocaleTimeString('it-IT')
    console.log(`  [${ora}] tick: il workflow schedulato e partito da solo`)
    return { eseguitoAlle: ora }
  },
})

// Il workflow, con la sua schedulazione cron (6 campi = con i secondi).
const heartbeat = createWorkflow({
  id: 'heartbeat',
  inputSchema: z.object({}),
  outputSchema: z.object({ eseguitoAlle: z.string() }),
  schedule: { cron: '*/5 * * * * *' }, // ogni 5 secondi
})
  .then(tick)
  .commit()

// Registriamo il workflow in un'istanza Mastra con storage (serve alla scheduler).
const dbPath = localPath(import.meta.url, 'scheduler.db')
rmSync(dbPath, { force: true })
const mastra = new Mastra({
  workflows: { heartbeat },
  storage: new LibSQLStore({ id: 'scheduler', url: 'file:' + dbPath }),
})

// startWorkers avvia la scheduler: da qui in poi i tick partono da soli.
await mastra.startWorkers()
console.log('Scheduler avviato (cron ogni 5s). Attendo ~22s per vedere i tick...\n')

await new Promise((r) => setTimeout(r, 22000))

await mastra.stopWorkers()
console.log('\nScheduler fermato. In produzione, su un server sempre attivo, continuerebbe.')
process.exit(0)
