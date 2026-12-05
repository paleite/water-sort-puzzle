# ESLint policy

The ESLint Agent Canonical Specification and ESLint Master Preference Specification
define the direction. This file records the repository-specific implementation.
Prefer correctness, refactor safety and explicit boundaries over cosmetic rules.

## Commands

- `pnpm lint`: verify the effective policy, then lint the complete repository.
- `pnpm lint:policy`: assert resolved rules for representative files and execute
  positive and negative fixtures with ESLint.
- `pnpm typecheck`: independent TypeScript compiler gate.
- `pnpm format`: separate Prettier execution.

Warnings are intentionally warnings, including import ordering and exhaustive
dependencies. Do not silently escalate them until the maturity contract is met.
Errors block CI. Keep frozen-lockfile installation in the existing validation
workflow. Never merge with unresolved diagnostics or an out-of-date lockfile.

## Preset registry

| Preset / configuration | Effect | Use when | Do not use when |
| --- | --- | --- | --- |
| TypeScript recommendedTypeChecked | Type-aware async and unsafe-operation checks | Authored TS files in the root tsconfig graph, with projectService | Generated data or JS outside the TS program |
| import-x flat/typescript | TS import semantics | TS syntax and module aliases | JS-only zones |
| React flat/jsx-runtime | Automatic JSX runtime rules | TSX using modern Next/React JSX transform | Non-React code or classic JSX runtime |
| Next core-web-vitals | Escalates framework-specific performance/correctness rules | Next application source | Node-only scripts |
| Next recommended, composed directly | Next rules without the legacy import namespace bundled by eslint-config-next | App source with canonical import-x | Non-Next code |

The direct Next plugin and React plugin avoid introducing the legacy
`eslint-plugin-import` namespace from the broader Next config. The
`import-x/resolver-next` setting uses the TypeScript resolver API to resolve
Next's existing tsconfig aliases. If framework-specific resolution is added,
extend the resolver and test it before enabling dependent rules.

## Condition contracts

Owner for every block: repository maintainers. Revalidate at PR review and by
2027-01-05, or immediately when the listed trigger changes. The date is a
review checkpoint, not permission to suppress diagnostics.

| Named block | Category | Scope | Reason / revalidation trigger |
| --- | --- | --- | --- |
| typescript/syntax | zone | **/*.{ts,tsx,mts,cts} | TS-specific extension rules replace core rules; revisit if parser changes |
| typescript/type-aware | tooling + zone | TS except generated levels | Type graph available; require projectService; revalidate if tsconfig changes |
| imports/resolution, imports/typescript | tooling | JS/TS; TS-only overlay | Resolver is the source of truth for TS aliases; test resolution on resolver or alias changes |
| imports/internal-modules | zone | src TS/TSX except generated levels | Named exports improve refactoring; import extensions are explicit for JSON; revisit framework changes |
| async/promise | risk | authored JS/TS | Async loading, workers and offline workflows; revalidate on promise plugin updates |
| runtime/browser | runtime + zone | src TS/TSX excluding tests and workers | Browser runtime, not Node |
| runtime/workers | runtime | src/**/*-worker.ts | Worker globals, not window globals |
| runtime/node-tooling | runtime + zone | scripts, config files, tests, except service-worker.js | Node scripts and test runner; revisit if runner changes |
| runtime/service-worker | runtime | scripts/offline/service-worker.js | Service-worker global scope; revisit if offline architecture changes |
| react/components | runtime + zone | src/**/*.tsx | React correctness; TS owns props |
| react/hooks | risk + maturity | src TS/TSX | Rules of Hooks error; exhaustive-deps warn until four weeks of low churn, green typed lint, and no recurring false positives |
| next/recommended-and-core-web-vitals | runtime | src TS/TSX | Next framework checks; revisit on Next upgrade |
| next/entrypoint-exports | runtime + zone | src/app framework entrypoint globs in config | Host-owned default exports; remove exceptions when files stop being entrypoints |
| tests/type-boundaries | zone | *.test.*, *.spec.*, scripts/offline/test-browser.mjs | Intentional malformed fixture inputs; other TS safety rules remain enabled |
| tests/node-runner-registration | zone + risk | TypeScript test/spec files | Permit only the imported node:test test registration call to float; the runner tracks it. Other promises still require handling; revalidate if runner changes |
| tooling/type-boundaries | zone | scripts and root config files | Pragmatic interop; other typed TS rules remain enabled |
| generated/levels | zone + tooling | src/lib/water-sort/levels/levels.generated.ts | Generator owns style; compiler and level verification own data validity; revisit if generator changes |

## Compound contracts

- React + TSX: turn off prop-types because TS owns prop contracts. Roll back in
  JS/JSX zones that lack TS contracts.
- unused-imports + TypeScript: disable the core and TS unused-variable rules;
  enable unused-imports/no-unused-imports and unused-imports/no-unused-vars at
  error. Restore the TS extension rule if the plugin is removed.
- Typed baseline + JS tooling: do not apply typed presets to JS outside the
  TS graph. Apply them to authored TS scripts included in tsconfig. Revisit
  if JS is admitted to a type-aware project.
- Next + named exports: exempt only framework-owned entrypoints; remove each
  exemption if the framework no longer owns that export.
- Typed baseline + generated levels: exclude generated data from the typed
  preset, retain syntax checking and generation/verification gates; restore
  typed rules if this becomes authored code.
- Prettier runs separately; eslint-config-prettier is the final compatibility
  layer, not a formatting plugin.

## Conditional plugins not adopted

The unit suite uses Node's test runner, not React Testing Library, Jest DOM or
Vitest. The tsx invocation uses tsconfig.test.json to make the automatic React
JSX transform explicit, matching the lint profile and Next's JSX runtime. The offline browser check uses Playwright as an isolated, standalone
Node program, not the Playwright Test runner. Do not apply a runner-oriented
recommended preset mechanically; re-evaluate curated browser API rules if
the test architecture changes. Next owns HMR; react-refresh is not needed.
TanStack Query is not used. Unicorn, diff-only linting and Sonar-style rules
are not defaults; adopt only with a documented trigger and measured value.

For all new disabled rules or conditional overrides, record reason, target,
condition, owner and revalidation. For assertions that deliberately test literal-valued configuration invariants, an inline, reasoned no-unnecessary-condition exception is allowed; remove it if the value becomes runtime-derived. Lifecycle checks across await must read current state, not rely on TypeScript's stale narrowing.
Temporary migration exceptions require an
expiry or tracking issue. Do not globally disable a rule to repair a local
diagnostic.
