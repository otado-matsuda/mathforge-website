/**
 * Copies server.js into dist/ after each build so the deployment output
 * works with either layout: app folder "/" (server.js at the root) or
 * app folder "/dist" (server.js next to the built files).
 */
import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
copyFileSync(path.join(root, 'app', 'server.js'), path.join(root, 'dist', 'server.js'));
console.log('copied app/server.js -> dist/server.js');
