# Dependency security review

Reviewed on 2026-10-22 against the npm advisory database. Counts below describe
dependency findings, including affected parent packages; they are not counts of
independent vulnerabilities or demonstrated production exploits.

The compatible dependency refresh reduced `npm audit` from **36 high / 5 moderate**
to **5 high / 8 moderate**. No major framework migration or forced cross-major
dependency override was used. `package-lock.json` remains the sole lockfile.

## Originally reported versions

| Package | Reported version(s) | Locked replacement |
| --- | --- | --- |
| minimatch | 9.0.5 | 10.2.6; other consumers use patched 3.1.5 |
| cross-spawn | 7.0.3 | 7.0.6 |
| picomatch | 2.3.1, 4.0.3 | 2.3.2, 4.0.7 |
| lodash | 4.17.21 | 4.18.1 |
| postcss | 8.4.47, 8.5.6 | 8.5.31 |
| brace-expansion | 2.0.1 | 5.0.12; other consumers use patched 1.1.21 |
| nanoid | 3.3.7, 3.3.11 | 3.3.20 |
| @remix-run/router | 1.23.0 | 1.23.4 |
| form-data | 4.0.5 | 4.0.6 |
| glob | 10.4.5 | Removed from the resolved dependency tree |
| rollup | 4.53.5 | 4.65.0, including the explicit Linux binary |
| source-map-js | 1.2.1 | 1.2.2 |
| vite | 7.3.0 | 7.3.7 |

## Remaining findings

- **High: braces 3.0.3**, propagated through micromatch, fast-glob, chokidar and
  Tailwind CSS 3. These five audit findings share an unpatched
  [stack-exhaustion advisory](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm).
  They process repository build/watch patterns, not public tournament requests.
  Revisit when upstream fixes or a separately validated Tailwind migration are
  available. Do not replace glob libraries with incompatible versions merely to
  suppress the audit.
- **Moderate: postcss-selector-parser 6.x**, propagated through postcss-nested,
  Tailwind plugins and lovable-tagger. The
  [flat-selector parsing fix](https://github.com/advisories/GHSA-rj75-hqrm-r3gf)
  is in 7.1.6; the current parents use the 6.x API. Exposure here is during builds
  of repository-controlled CSS.
- **Moderate: React Router 6.30.6**, propagated through react-router-dom and
  vite-react-ssg. Remaining advisories concern
  [untrusted navigation paths](https://github.com/advisories/GHSA-wrjc-x8rr-h8h6)
  and [SSR error hydration](https://github.com/advisories/GHSA-337j-9hxr-rhxg).
  The site constructs its links from fixed routes and repository content and
  does not implement server request/error hydration. The advisory fix requires
  Router 7.18 or later, which needs a coordinated SSG/router migration.

These constraints reduce exposure; they do not make the remaining dependencies
free of vulnerabilities. Recheck advisories before future dependency upgrades.

## Reproduce

```sh
npm ci
npm audit
npm run build
npm run test:content
npm run test:tournament
npx tsc -p scripts/content/tsconfig.json
npx tsc -p functions/tsconfig.json
WRANGLER_LOG_PATH=/tmp/lisjaki-wrangler.log npx wrangler pages functions build --outdir /tmp/lisjaki-pages-functions
git diff --check
```

`npm audit` is expected to exit nonzero while the documented findings remain.
