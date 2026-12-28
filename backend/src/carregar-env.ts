import { existsSync } from 'node:fs';

// Antes de qualquer módulo, porque alguns leem as variáveis ao carregar. O que
// já está definido no ambiente vale mais que o arquivo
if (existsSync('.env')) process.loadEnvFile('.env');
