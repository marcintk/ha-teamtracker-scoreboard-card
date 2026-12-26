# Security Policy

## Automated Scanning

This repo runs several automated checks against every push and pull request:

- **[CodeQL](https://github.com/marcintk/ha-teamtracker-scoreboard-card/security/code-scanning)** —
  static analysis of the TypeScript/JavaScript source.
- **[OSSF Scorecard](https://securityscorecards.dev/viewer/?uri=github.com/marcintk/ha-teamtracker-scoreboard-card)**
  — scores the repo's supply-chain hygiene (branch protection, action pinning, CI hardening).
- **[Dependabot](https://github.com/marcintk/ha-teamtracker-scoreboard-card/security/dependabot)** —
  monthly version update PRs for npm and GitHub Actions dependencies, plus security fix PRs as
  advisories appear.
- **[Socket](https://socket.dev)** — scans `package.json`/lockfile changes on every PR for malware,
  typosquats, and other supply-chain risks in new or changed dependencies, and its Firewall (`sfw`)
  gates `npm ci` in CI so a malicious package can't install even between Dependabot's runs. Repo
  policy is checked in at
  [`socket.yml`](https://github.com/marcintk/ha-teamtracker-scoreboard-card/blob/main/socket.yml).

## Supported Versions

Only the latest published release is supported. Security fixes are released as a new version, not
backported; upgrade older versions via HACS.

## Reporting a Vulnerability

Please **do not** open a public issue for security vulnerabilities. Report them privately through
[GitHub Security Advisories](https://github.com/marcintk/ha-teamtracker-scoreboard-card/security/advisories/new)
(Security tab, then **Report a vulnerability**) and include steps to reproduce, the affected
version(s), and the potential impact.

If you're unable to use GitHub Security Advisories, open a regular issue asking for a private
contact channel and avoid describing the vulnerability publicly.

You should expect an initial response within a week. This is a hobby project maintained in spare
time, so please be patient. If the report is accepted, a fix will be released and credited in the
release notes; if declined, you'll get an explanation why.

## Scope

This project is a Home Assistant Lovelace card (frontend JavaScript bundled to `dist/card.js`). It
renders data from `sensor.*` entities provided by the
[ha-teamtracker](https://github.com/vasqued2/ha-teamtracker) integration and does not itself make
network requests, handle credentials, or execute server-side code. Relevant reports include
(non-exhaustively) XSS/HTML-injection via sensor attribute rendering, supply-chain issues in the
build/release pipeline, and dependency vulnerabilities.
