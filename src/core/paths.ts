/**
 * Helper per collocare i file (es. i database) ACCANTO al modulo che li usa,
 * non nella root del progetto. Cosi ogni scenario tiene i suoi dati in casa.
 *
 * Uso:  const db = localPath(import.meta.url, 'memory.db')
 *       new LibSQLStore({ id: '...', url: 'file:' + db })
 */
import { fileURLToPath } from 'node:url'

export function localPath(importMetaUrl: string, filename: string): string {
  return fileURLToPath(new URL(filename, importMetaUrl))
}
