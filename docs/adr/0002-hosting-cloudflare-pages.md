# ADR 0002: Hosting on Cloudflare Pages, deployed from GitHub Actions

Status: accepted
Date: 2026-12-02

## Context

SPEC §13 left hosting open. The site is a static build (prerendered from slice 14), so any static host works. The owner wants deployment in the definition of done from the first slice, so every slice is proven live and not only in CI. Preview deployments per PR let the owner, and later Copilot and the end-to-end tests, check a change on a real URL before it merges.

## Decision

- Host on **Cloudflare Pages**, project `web3nabled`, production branch `main`.
- Deploy with **Wrangler direct upload** from the `Deploy` job in `.github/workflows/ci.yml`, after the `Verify` job has passed. Cloudflare's Git integration is not used.
- PRs deploy a preview for their branch, and the preview URL is posted on the PR. Pushes to `main` deploy production.
- A smoke check, the last step of `Deploy`, checks each deployed URL. Slice 02 adds a browser check.
- Credentials are two repository secrets, `CLOUDFLARE_API_TOKEN` (scoped to *Cloudflare Pages: Edit* on one account) and `CLOUDFLARE_ACCOUNT_ID`. There is one deployment target, so no GitHub environments are used.
- Wrangler is a dev dependency, so the lockfile pins its version and Dependabot updates it. The `Deploy` job installs from the lockfile with `npm ci --ignore-scripts`, so no dependency install script runs in the job that holds the token, and only the Wrangler steps receive the secrets.

## Consequences

- Nothing reaches Cloudflare without passing CI, because the only path there is the workflow.
- The workflow creates the Pages project on its first run, so there is no manual Cloudflare setup beyond the token.
- Dependabot and fork PRs do not receive secrets, so they skip `Deploy`. Their changes are first deployed when they reach `main`.
- Cloudflare Pages serves `404.html` for unmatched paths, which slice 14 produces.
- A custom domain and security headers (`_headers`) come in later slices.
- Moving host later means replacing the `Deploy` job and this ADR. The build output is plain static files.
