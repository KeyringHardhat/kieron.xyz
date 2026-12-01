# Cutover record: cv.kieron.xyz → kieron.xyz

Settings as they were before the migration, recorded 1 December 2026, for rollback.

## GitHub (before)

| Setting | Value |
| --- | --- |
| Repository | `KeyringHardhat/CV`, public |
| Default branch | `gh-pages` (only branch) |
| Website field | empty |
| Pages build type | `legacy` (deploy from branch) |
| Pages source | `gh-pages`, `/` |
| Pages custom domain | `cv.kieron.xyz` (from the `CNAME` file) |
| Enforce HTTPS | off |
| Pages status | `errored` on the latest build, site still serving |
| `github-pages` environment | deployments allowed from `gh-pages` only |

## DNS (before, as seen publicly)

Nameservers: Cloudflare (`lana`, `louis`). Both hostnames are proxied, so public lookups return Cloudflare addresses, not the origin.

| Name | Type | Public answer | Serves |
| --- | --- | --- | --- |
| `kieron.xyz` | A / AAAA | Cloudflare proxy | HTTP: a parking page that redirects to `/lander`. HTTPS: error 525 |
| `cv.kieron.xyz` | A / AAAA | Cloudflare proxy | GitHub Pages (the old CV), 200 over HTTP and HTTPS |
| `www.kieron.xyz` | none | does not resolve | nothing |
| `kieron.xyz` | MX | `mx01.mail.icloud.com`, `mx02.mail.icloud.com` | iCloud mail. Do not change |
| `kieron.xyz` | TXT | `v=spf1 redirect=icloud.com`, `apple-domain=…`, `MS=…` | Mail and domain verification. Do not change |

## Cloudflare (before, from the dashboard)

All 14 records in the zone. Only the first three rows are part of this migration.

| Name | Type | Content | Proxy |
| --- | --- | --- | --- |
| `kieron.xyz` | A | `15.197.148.33` | Proxied |
| `kieron.xyz` | A | `3.33.130.190` | Proxied |
| `cv.kieron.xyz` | CNAME | `keyringhardhat.github.io` | Proxied |
| `2d.kieron.xyz` | A | `10.21.1.46` | DNS only, TTL 1 min |
| `jellyfin.kieron.xyz` | A | `10.21.1.9` | DNS only |
| `mc.kieron.xyz` | A | `18.133.59.147` | Proxied |
| `tf.kieron.xyz` | CNAME | `f84ff44d54a89880.vercel-dns-017.com` | DNS only |
| `_domainconnect.kieron.xyz` | CNAME | `_domainconnect.gd.domaincontrol.com` | Proxied |
| `kieron.xyz` | MX 10 | `mx01.mail.icloud.com` | DNS only |
| `kieron.xyz` | MX 10 | `mx02.mail.icloud.com` | DNS only |
| `kieron.xyz` | TXT | `MS=ms77773362` | DNS only |
| `kieron.xyz` | TXT | `"v=spf1 redirect=icloud.com"` | DNS only |
| `kieron.xyz` | TXT | `"apple-domain=6HIScIjHjVAesuDB"` | DNS only |
| `_atproto.kieron.xyz` | TXT | `"did=did:plc:vhx2tqvc7cx4jdnpevao2mcb"` (comment: Bluesky) | DNS only |

The two root A records are a domain-parking host, which is why the root shows a `/lander` redirect over HTTP and a 525 over HTTPS.

Other zone settings: SSL/TLS mode **Full** (automatic mode on); Always Use HTTPS **off**; no redirect rules seen on the Rules overview.

## Rollback

1. Pages: set the source back to branch `gh-pages` `/` and the custom domain to `cv.kieron.xyz`.
2. Cloudflare: restore the records in the table above and remove the `cv.kieron.xyz` redirect rule.
3. The `gh-pages` branch was deleted on 1 December 2026 after the cutover. The old site's last commit is `82b5310`, which is still in `main`'s history, so `git branch gh-pages 82b5310` recreates it.

## After the cutover (1 December 2026)

GitHub:

- Repository renamed to `KeyringHardhat/kieron.xyz`; default branch `main`; Website field `https://kieron.xyz/`.
- Pages build type `workflow` (deployed by `.github/workflows/deploy.yml`), custom domain `kieron.xyz`.
- `github-pages` environment allows deployments from `main` only.
- `gh-pages` branch deleted once the new site was confirmed live.

Cloudflare:

| Change | From | To |
| --- | --- | --- |
| `kieron.xyz` A (proxied) | `15.197.148.33` | `185.199.108.153` |
| `kieron.xyz` A (proxied) | `3.33.130.190` | `185.199.109.153` |

Redirect rules added (both 301, in this order):

1. "cv.kieron.xyz assets to kieron.xyz": `http*://cv.kieron.xyz/assets/*` → `https://kieron.xyz/assets/${2}`, query string preserved.
2. "cv.kieron.xyz to kieron.xyz/cv/": `http*://cv.kieron.xyz/*` → `https://kieron.xyz/cv/`.

The `cv.kieron.xyz` CNAME stays (proxied) so the rules have something to fire on.

3. "www to root": `http*://www.kieron.xyz/*` → `https://kieron.xyz/${2}`, query string preserved.
4. "kieron.xyz HTTP to HTTPS": `http://kieron.xyz/*` → `https://kieron.xyz/${1}`, query string preserved.

New record: `www.kieron.xyz` A `185.199.108.153`, proxied, so rule 3 has something to fire on.

The zone-wide Always Use HTTPS setting was left off so other hostnames are unaffected.
