/**
 * Configurazione del modello, centralizzata e VALIDATA con zod.
 * Tutti gli esempi importano "model" da qui.
 *
 * Il provider si sceglie con la chiave LLM_PROVIDER nel .env. Due modalita:
 *
 *  1) Provider NATIVO (anthropic, openai, google, groq, mistral, ...):
 *       LLM_PROVIDER=anthropic
 *       LLM_MODEL=claude-sonnet-5
 *       LLM_API_KEY=...            (la chiave del provider)
 *     -> usa il modello in forma "provider/modello". NON serve LLM_BASE_URL.
 *
 *  2) Endpoint OpenAI-compatibile (Groq via base URL, un proxy, un gateway...):
 *       LLM_PROVIDER=groq
 *       LLM_MODEL=llama-3.3-70b-versatile
 *       LLM_API_KEY=...
 *       LLM_BASE_URL=https://api.groq.com/openai/v1   (la presenza di questo attiva la modalita)
 *
 * Nessun default: se manca o e invalida una variabile richiesta, fallisce subito.
 */
import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  LLM_PROVIDER: z.string().min(1, 'obbligatoria (es. anthropic, openai, groq)'),
  LLM_MODEL: z.string().min(1, 'obbligatoria (es. claude-sonnet-5)'),
  LLM_API_KEY: z.string().min(1, 'obbligatoria (la chiave del provider)'),
  // Opzionale: se presente si passa in modalita endpoint OpenAI-compatibile.
  LLM_BASE_URL: z.string().url('deve essere un URL valido').optional(),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  const dettagli = parsed.error.issues
    .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    .join('\n')
  throw new Error(`Config .env non valida:\n${dettagli}`)
}
const env = parsed.data

// Mappa provider -> nome della env var standard che il provider si aspetta.
const PROVIDER_KEY_ENV: Record<string, string> = {
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  google: 'GOOGLE_GENERATIVE_AI_API_KEY',
  groq: 'GROQ_API_KEY',
  mistral: 'MISTRAL_API_KEY',
  xai: 'XAI_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
}

// Costruisce una config modello per un dato modelId (usa provider/url/key dal .env).
// Serve per scegliere modelli diversi a runtime (es. agenti dinamici).
export function makeModel(modelId: string) {
  if (env.LLM_BASE_URL) {
    // Modalita 2: endpoint OpenAI-compatibile (base URL + key espliciti).
    return {
      providerId: env.LLM_PROVIDER,
      modelId,
      url: env.LLM_BASE_URL,
      apiKey: env.LLM_API_KEY,
    }
  }
  // Modalita 1: provider nativo. Forma "provider/modello".
  // Mastra legge la chiave dalla env standard del provider: la impostiamo da LLM_API_KEY.
  const keyEnv = PROVIDER_KEY_ENV[env.LLM_PROVIDER] ?? `${env.LLM_PROVIDER.toUpperCase()}_API_KEY`
  process.env[keyEnv] = env.LLM_API_KEY
  return `${env.LLM_PROVIDER}/${modelId}`
}

// Il modello di default, dal .env.
export const model = makeModel(env.LLM_MODEL)
