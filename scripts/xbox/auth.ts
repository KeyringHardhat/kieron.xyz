/**
 * Sign in to Xbox Live with a personal Microsoft account, using our own app registration.
 *
 * Microsoft account (OAuth device code or refresh token)
 *   -> Xbox Live user token
 *   -> XSTS token, which authorises calls to the Xbox Live services.
 *
 * Nothing here writes tokens anywhere; callers decide what to keep.
 */

const OAUTH = 'https://login.microsoftonline.com/consumers/oauth2/v2.0';
const SCOPE = 'XboxLive.signin offline_access';

export interface OAuthTokens {
  accessToken: string;
  /** Microsoft rotates this on every use; keep the newest one. */
  refreshToken: string;
}

export interface XboxSession {
  xuid: string;
  gamertag: string;
  /** Value for the Authorization header on Xbox Live requests. */
  authorization: string;
}

async function postForm(url: string, form: Record<string, string>): Promise<{ ok: boolean; body: any }> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form),
  });
  return { ok: response.ok, body: await response.json() };
}

async function postJson(url: string, payload: unknown): Promise<any> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'x-xbl-contract-version': '1' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    // XSTS reports account problems (no Xbox profile, child account, region) in the XErr field.
    const detail = await response.text();
    throw new Error(`${new URL(url).host} returned ${response.status}: ${detail.slice(0, 300)}`);
  }
  return response.json();
}

/** Interactive sign-in. `prompt` is shown the URL and code the person must enter in a browser. */
export async function deviceCodeLogin(
  clientId: string,
  prompt: (verificationUri: string, userCode: string) => void,
): Promise<OAuthTokens> {
  const start = await postForm(`${OAUTH}/devicecode`, { client_id: clientId, scope: SCOPE });
  if (!start.ok) throw new Error(`Could not start sign-in: ${start.body.error_description ?? start.body.error}`);
  prompt(start.body.verification_uri, start.body.user_code);

  const deadline = Date.now() + start.body.expires_in * 1000;
  let wait = (start.body.interval ?? 5) * 1000;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, wait));
    const poll = await postForm(`${OAUTH}/token`, {
      client_id: clientId,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      device_code: start.body.device_code,
    });
    if (poll.ok) return { accessToken: poll.body.access_token, refreshToken: poll.body.refresh_token };
    // A brand-new app registration can take a few minutes to reach every Microsoft server;
    // until then some polls answer "application not found" (AADSTS700016). Keep waiting.
    const notReplicatedYet = String(poll.body.error_description ?? '').includes('AADSTS700016');
    if (poll.body.error === 'slow_down') wait += 5000;
    else if (poll.body.error !== 'authorization_pending' && !notReplicatedYet) {
      throw new Error(`Sign-in failed: ${poll.body.error_description ?? poll.body.error}`);
    }
  }
  throw new Error('Sign-in timed out before the code was entered.');
}

export async function refreshLogin(clientId: string, refreshToken: string): Promise<OAuthTokens> {
  const result = await postForm(`${OAUTH}/token`, {
    client_id: clientId,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    scope: SCOPE,
  });
  if (!result.ok) {
    throw new Error(`Refresh failed (${result.body.error}). Run "npm run xbox:login" again to sign in.`);
  }
  return { accessToken: result.body.access_token, refreshToken: result.body.refresh_token ?? refreshToken };
}

export async function xboxSession(accessToken: string): Promise<XboxSession> {
  const user = await postJson('https://user.auth.xboxlive.com/user/authenticate', {
    RelyingParty: 'http://auth.xboxlive.com',
    TokenType: 'JWT',
    Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${accessToken}` },
  });
  const xsts = await postJson('https://xsts.auth.xboxlive.com/xsts/authorize', {
    RelyingParty: 'http://xboxlive.com',
    TokenType: 'JWT',
    Properties: { SandboxId: 'RETAIL', UserTokens: [user.Token] },
  });
  const claims = xsts.DisplayClaims.xui[0];
  return { xuid: claims.xid, gamertag: claims.gtg, authorization: `XBL3.0 x=${claims.uhs};${xsts.Token}` };
}

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set. See .env.example.`);
  return value;
}
