// Controllo di sintassi dei moduli ES, senza avviare il browser.
//
//   node tools/check-syntax.mjs src/**/*.js
//
// I file vengono scritti come file .mjs temporanei e importati: se la sintassi
// è sbagliata si ottiene una SyntaxError; se è corretta l'import fallisce solo
// alla risoluzione di "three", che qui è il segnale che il parsing è riuscito.
import { readFileSync, writeFileSync, unlinkSync, mkdtempSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LINK_FAILURES = new Set(['ERR_MODULE_NOT_FOUND', 'ERR_UNSUPPORTED_RESOLVE_REQUEST', 'ERR_UNSUPPORTED_DIR_IMPORT', 'ERR_INVALID_URL']);
let failed = 0;

const tmpDir = mkdtempSync(join(tmpdir(), 'check-syntax-'));
console.error('Temp dir:', tmpDir);

for (const file of process.argv.slice(2)) {
  const source = readFileSync(file, 'utf8');
  const tmpFile = join(tmpDir, file.replace(/[^a-zA-Z0-9]/g, '_') + '.mjs');
  writeFileSync(tmpFile, source, 'utf8');
  console.error('Created temp file:', tmpFile);
  console.error('File size:', source.length);
  console.error('First 200 chars:', source.slice(0, 200));
  try {
    const mod = await import(pathToFileURL(tmpFile).href);
    console.error('Import succeeded, module:', typeof mod);
    console.log('ok  ', file, '(senza import: verificato solo con il parser)');
  } catch (error) {
    console.error('Import error:', error);
    if (error instanceof SyntaxError && !['ERR_MODULE_NOT_FOUND', 'ERR_UNSUPPORTED_RESOLVE_REQUEST', 'ERR_UNSUPPORTED_DIR_IMPORT', 'ERR_INVALID_URL'].includes(error.code)) {
      failed++;
      console.log('ERR ', file, '\n     ', error.message);
    } else {
      console.log('ok  ', file, '(senza import: verificato solo con il parser)');
    }
  } finally {
    try { unlinkSync(tmpFile); } catch {}
  }
}

try { require('node:fs').rmSync(tmpDir, { recursive: true, force: true }); } catch {}
process.exit(failed ? 1 : 0);
