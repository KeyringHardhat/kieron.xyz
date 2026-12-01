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

The origin records behind the Cloudflare proxy are recorded below once read from the dashboard.

## Rollback

1. Pages: set the source back to branch `gh-pages` `/` and the custom domain to `cv.kieron.xyz`.
2. Cloudflare: restore the records in the table above and remove the `cv.kieron.xyz` redirect rule.
3. The old site is intact on the `gh-pages` branch.
