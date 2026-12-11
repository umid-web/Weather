#!/usr/bin/env node
/* global process */

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const rulesPath = path.join(scriptDirectory, 'firestore.rules');

try {
  execSync('firebase --version', { stdio: 'pipe' });
  readFileSync(rulesPath, 'utf8');
  execSync('firebase deploy --only firestore:rules', { stdio: 'inherit' });
  console.log('Firebase security rules deployed successfully.');
} catch (error) {
  console.error(`Firebase rules deployment failed: ${error.message}`);
  console.error('Install Firebase CLI, sign in, and retry the deployment.');
  process.exitCode = 1;
}
