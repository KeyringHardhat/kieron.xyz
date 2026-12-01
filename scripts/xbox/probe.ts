/**
 * Feasibility check: can we read title history, achievements and playtime for the signed-in
 * account? Prints a summary and the field names available. Writes nothing but the rotated
 * refresh token back to .env.
 *
 *   npm run xbox:probe
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { refreshLogin, requireEnv, xboxSession } from './auth.ts';

const ENV_FILE = new URL('../../.env', import.meta.url);

const tokens = await refreshLogin(requireEnv('XBOX_CLIENT_ID'), requireEnv('XBOX_REFRESH_TOKEN'));
const env = readFileSync(ENV_FILE, 'utf8').replace(/^XBOX_REFRESH_TOKEN=.*$/m, `XBOX_REFRESH_TOKEN=${tokens.refreshToken}`);
writeFileSync(ENV_FILE, env, { mode: 0o600 });

const session = await xboxSession(tokens.accessToken);
console.log(`Signed in as ${session.gamertag}`);

const headers = {
  Authorization: session.authorization,
  Accept: 'application/json',
  'Accept-Language': 'en-GB',
  'Content-Type': 'application/json',
};

const historyResponse = await fetch(
  `https://titlehub.xboxlive.com/users/xuid(${session.xuid})/titles/titlehistory/decoration/achievement,image,detail`,
  { headers: { ...headers, 'x-xbl-contract-version': '2' } },
);
console.log(`\nTitle history: HTTP ${historyResponse.status}`);
if (!historyResponse.ok) {
  console.log((await historyResponse.text()).slice(0, 400));
  process.exit(1);
}
const history = (await historyResponse.json()) as { titles: any[] };
const titles = history.titles ?? [];
console.log(`Titles: ${titles.length}`);
console.log(`Title fields: ${Object.keys(titles[0] ?? {}).join(', ')}`);
console.log(`Achievement fields: ${Object.keys(titles[0]?.achievement ?? {}).join(', ')}`);
console.log(`Detail fields: ${Object.keys(titles[0]?.detail ?? {}).join(', ')}`);

const byDevice = new Map<string, number>();
for (const title of titles) for (const device of title.devices ?? []) byDevice.set(device, (byDevice.get(device) ?? 0) + 1);
console.log(`By device: ${[...byDevice].map(([device, count]) => `${device} ${count}`).join(', ')}`);

console.log('\nMost recent five:');
for (const title of titles.slice(0, 5)) {
  const a = title.achievement ?? {};
  console.log(
    `- ${title.name} [${(title.devices ?? []).join('/')}] last played ${title.titleHistory?.lastTimePlayed?.slice(0, 10)}, ` +
      `gamerscore ${a.currentGamerscore}/${a.totalGamerscore}, image ${title.displayImage ? 'yes' : 'no'}`,
  );
}

// Playtime is a per-title statistic and is not available for every game.
const sample = titles.slice(0, 5);
const statsResponse = await fetch('https://userstats.xboxlive.com/batch', {
  method: 'POST',
  headers: { ...headers, 'x-xbl-contract-version': '2' },
  body: JSON.stringify({
    arrangebyfield: 'xuid',
    xuids: [session.xuid],
    stats: sample.map((title) => ({ name: 'MinutesPlayed', titleId: title.titleId })),
  }),
});
console.log(`\nPlaytime stats: HTTP ${statsResponse.status}`);
if (statsResponse.ok) {
  const stats = (await statsResponse.json()) as any;
  const found = new Map<string, string>();
  for (const stat of stats.statlistscollection?.[0]?.stats ?? []) found.set(String(stat.titleid), stat.value);
  for (const title of sample) {
    const minutes = found.get(String(title.titleId));
    console.log(`- ${title.name}: ${minutes ? `${Math.round(Number(minutes) / 60)} hours` : 'unknown'}`);
  }
} else {
  console.log((await statsResponse.text()).slice(0, 300));
}
