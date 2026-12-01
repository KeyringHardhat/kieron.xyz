/**
 * One-off interactive sign-in. Prints a code to enter at microsoft.com, then stores the
 * resulting refresh token in the local .env (which is gitignored). The token is never printed.
 *
 *   npm run xbox:login
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { deviceCodeLogin, requireEnv, xboxSession } from './auth.ts';

const ENV_FILE = new URL('../../.env', import.meta.url);

function saveEnv(name: string, value: string) {
  const lines = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8').split('\n') : [];
  const kept = lines.filter((line) => !line.startsWith(`${name}=`) && line !== '');
  writeFileSync(ENV_FILE, [...kept, `${name}=${value}`, ''].join('\n'), { mode: 0o600 });
}

const clientId = requireEnv('XBOX_CLIENT_ID');
const tokens = await deviceCodeLogin(clientId, (uri, code) => {
  console.log(`\nOpen ${uri} and enter the code: ${code}\n`);
  console.log('Sign in with the Microsoft account that owns the gamertag. Waiting...');
});
saveEnv('XBOX_REFRESH_TOKEN', tokens.refreshToken);

const session = await xboxSession(tokens.accessToken);
console.log(`Signed in as ${session.gamertag}. Refresh token saved to .env.`);
