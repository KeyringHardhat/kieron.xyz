/**
 * Fetch the Xbox library and write a sanitised snapshot to data/generated/xbox.json.
 *
 *   npm run xbox:sync
 *
 * Only the fields listed in `toPublic` are written. Raw responses, tokens, friends data and
 * anything else the API returns stay in memory. If any request fails the script exits non-zero
 * without touching the existing snapshot, so the site keeps the last good data.
 *
 * The Microsoft refresh token is replaced on every use. The new one is written to the file
 * named by XBOX_TOKEN_OUT (used by CI to update the secret) or back into the local .env.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { refreshLogin, requireEnv, xboxSession } from './auth.ts';

const ROOT = new URL('../../', import.meta.url);
const OUTPUT = new URL('data/generated/xbox.json', ROOT);
const ENV_FILE = new URL('.env', ROOT);
const COVERS = new URL('public/covers/', ROOT);

export interface XboxTitle {
  titleId: string;
  name: string;
  devices: string[];
  image: string | null;
  lastPlayed: string | null;
  achievements: { earned: number; total: number } | null;
  gamerscore: { earned: number; total: number } | null;
  /** null when Xbox Live does not report playtime for this title. Never zero-filled. */
  minutesPlayed: number | null;
  developer: string | null;
  publisher: string | null;
  genres: string[];
  releaseDate: string | null;
}

function toPublic(raw: any, minutes: Map<string, number>): XboxTitle {
  const a = raw.achievement;
  const hasAchievements = a && Number(a.totalGamerscore) > 0;
  return {
    titleId: String(raw.titleId),
    name: String(raw.name).trim(),
    devices: Array.isArray(raw.devices) ? raw.devices.map(String) : [],
    image: typeof raw.displayImage === 'string' ? raw.displayImage.replace(/^http:/, 'https:') : null,
    // Date only: the repo and site should not record what time of day a game was played.
    lastPlayed: typeof raw.titleHistory?.lastTimePlayed === 'string' ? raw.titleHistory.lastTimePlayed.slice(0, 10) : null,
    achievements: hasAchievements ? { earned: Number(a.currentAchievements), total: Number(a.totalAchievements) } : null,
    gamerscore: hasAchievements ? { earned: Number(a.currentGamerscore), total: Number(a.totalGamerscore) } : null,
    minutesPlayed: minutes.get(String(raw.titleId)) ?? null,
    developer: raw.detail?.developerName || null,
    publisher: raw.detail?.publisherName || null,
    genres: Array.isArray(raw.detail?.genres) ? raw.detail.genres.map(String) : [],
    releaseDate: raw.detail?.releaseDate ?? null,
  };
}

function saveRefreshToken(token: string) {
  const out = process.env.XBOX_TOKEN_OUT;
  if (out) {
    writeFileSync(out, token, { mode: 0o600 });
  } else if (existsSync(ENV_FILE)) {
    const env = readFileSync(ENV_FILE, 'utf8').replace(/^XBOX_REFRESH_TOKEN=.*$/m, `XBOX_REFRESH_TOKEN=${token}`);
    writeFileSync(ENV_FILE, env, { mode: 0o600 });
  }
}

async function getJson(url: string, init: RequestInit): Promise<any> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`${new URL(url).host} returned ${response.status}`);
  return response.json();
}

const tokens = await refreshLogin(requireEnv('XBOX_CLIENT_ID'), requireEnv('XBOX_REFRESH_TOKEN'));
// Save the rotated token before anything else can fail, so a later error never strands the sign-in.
saveRefreshToken(tokens.refreshToken);

const session = await xboxSession(tokens.accessToken);
const headers = {
  Authorization: session.authorization,
  Accept: 'application/json',
  'Accept-Language': 'en-GB',
  'Content-Type': 'application/json',
  'x-xbl-contract-version': '2',
};

const history = await getJson(
  `https://titlehub.xboxlive.com/users/xuid(${session.xuid})/titles/titlehistory/decoration/achievement,image,detail`,
  { headers },
);
const games: any[] = (history.titles ?? []).filter((title: any) => title.type === 'Game');

const minutes = new Map<string, number>();
for (let i = 0; i < games.length; i += 25) {
  const stats = await getJson('https://userstats.xboxlive.com/batch', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      arrangebyfield: 'xuid',
      xuids: [session.xuid],
      stats: games.slice(i, i + 25).map((title) => ({ name: 'MinutesPlayed', titleId: title.titleId })),
    }),
  });
  for (const stat of stats.statlistscollection?.[0]?.stats ?? []) {
    const value = Number(stat.value);
    if (stat.value !== undefined && stat.value !== null && Number.isFinite(value)) minutes.set(String(stat.titleid), value);
  }
}

const titles = games.map((raw) => toPublic(raw, minutes)).sort((a, b) => a.titleId.localeCompare(b.titleId));

// Older titles keep their art on a host that cannot resize and serves files of a megabyte or
// more. Those covers are fetched once, shrunk and stored with the site. A failed download just
// leaves the game without a cover.
mkdirSync(COVERS, { recursive: true });
for (const title of titles) {
  if (!title.image || !/^https:\/\/images-eds(-ssl)?\.xboxlive\.com\//.test(title.image)) continue;
  const file = new URL(`${title.titleId}.jpg`, COVERS);
  if (!existsSync(file)) {
    try {
      const response = await fetch(title.image.replace('//images-eds.', '//images-eds-ssl.'));
      if (!response.ok) throw new Error(String(response.status));
      await sharp(Buffer.from(await response.arrayBuffer()))
        .resize(320, 320, { fit: 'cover' })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: 78 })
        .toFile(file.pathname);
    } catch {
      title.image = null;
      continue;
    }
  }
  title.image = `/covers/${title.titleId}.jpg`;
}
if (titles.length === 0) throw new Error('Xbox Live returned no games; keeping the previous snapshot.');

// Leave the file alone when only the timestamp would change, to avoid a commit and deploy every day.
const previous = existsSync(OUTPUT) ? JSON.parse(readFileSync(OUTPUT, 'utf8')) : null;
if (previous && JSON.stringify(previous.titles) === JSON.stringify(titles)) {
  console.log(`No changes: ${titles.length} games, same as the snapshot from ${previous.syncedAt}.`);
} else {
  mkdirSync(new URL('.', OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify({ syncedAt: new Date().toISOString(), gamertag: session.gamertag, titles }, null, 1) + '\n');
  const known = titles.filter((title) => title.minutesPlayed !== null).length;
  console.log(`Wrote ${titles.length} games (${known} with playtime) to data/generated/xbox.json.`);
}
