---
title: tsdown Packaging Migration
type: plan
initiative: tsdown-migration
status: completed
active_phase: null
total_phases: 4
---

# tsdown packaging migration

## Status and authority

Execution started on 2026-10-22. Phase 1 is complete, including the Node 22.0.0
SSR minimum check on 2026-10-23; baseline, finalizer audit and isolated minified
candidate findings are recorded in the [Phase 1 brief](phase-01-baseline-and-candidate.md).
The normal build now uses tsdown. The verified tool versions below remain pinned
in package.json and pnpm-lock.yaml.
Phase 2's Vite ESM delivery and independent packed-consumer harness are complete;
the [Phase 2 brief](phase-02-vite-package-harness.md) records the checks and
production-browser evidence. [Phase 3](phase-03-tsdown-swap.md) is complete: the
candidate and final build passed the unchanged harness, and the finalizer is
gone. [Phase 4 browser acceptance](phase-04-browser-acceptance.md) passed ordinary
checks, the user's manual reduced-motion observation and final post-browser
source/build/packed verification on 2026-10-23. All four phases are complete.
The [package extraction roadmap](../package-extraction/plan.md) keeps Phase 7
next within its own initiative; this separate initiative adds no phase to it.

The [package delivery contract](../../architecture/target-library.md#package-delivery)
governs artifacts. The [integration contract](../../architecture/integration-contract.md)
and [ADR-0001](../../decisions/0001-comment-model-v2.md) govern behavior and models.

## Goal

Produce ESM, bundled declarations and one complete stylesheet through tsdown.
Remove custom declaration rewriting. Establish independent package verification
on Vite first, so the bundler swap is measured against a working harness.
Prefer maintained tools over custom scripts; retain focused tests for Thread
Spool's contracts. Build speed is evidence, not a reason to weaken checks.

## Agreed decisions

| Area | Decision |
| --- | --- |
| JS | ESM only. No CJS, UMD, AMD or browser-global artifact. |
| CSS | Official `@tsdown/css` with Lightning CSS. Accept experimental status, subject to minified artifact and browser verification. |
| Stylesheet | Preserve explicit `./style.css` import. Merge all CSS into one file; remove CSS imports from built JS. |
| Declarations | Bundle through tsdown; delete `scripts/finalize-declarations.mjs` without a replacement rewriting script. |
| Dependencies | Externalize runtime dependencies and subpaths. React, React DOM and React Query are peers; Floating UI and the error boundary remain ordinary dependencies. |
| Devtools | Playground and devDependencies only, using its existing QueryClient; no new public API. |
| Development | Keep Vite for playground/consumer development, Vitest and explicit TypeScript checking. |
| Compatibility | Modern browsers and Node SSR; consumer runtime support is separate from the Node 24.15+ development requirement. |

Preserve runtime exports, public types, adapter/session behavior, styling hooks,
theme inputs, replacements, provider modes and source-layer boundaries.
ESM-only delivery and dependency classification are intentional packaging changes.
Private generated CSS names may change.

The package promises ESM import. Any `require()` interoperability depends on the
consumer runtime's `require(esm)` support and applicable export resolution; the
package exposes no require condition and makes no compatibility promise for it.

## Output and configuration

Declare the ESM output extension here once: use `.js` under `"type": "module"`.
Both the intermediate Vite build and tsdown must match this target manifest:

```json
{
  "type": "module",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    },
    "./style.css": "./dist/style.css"
  },
  "sideEffects": ["**/*.css"],
  "files": ["dist"]
}
```

Drop `main` and `module`; publint must confirm output matches the manifest.
Audit other JS side effects and add any necessary files to the side-effect list.
The emitted stylesheet is explicitly included regardless of that audit. Never
use blanket `"sideEffects": false`.

Add `tsdown.config.ts` with the public `src/index.ts` entry, neutral platform,
ESM format and declaration generation. Use `fixedExtension: false` to follow the
package type and target manifest, `exports: false` to keep the export map explicit,
and `dts: { generator: "tsc" }` for the existing TypeScript source. No
`isolatedDeclarations` migration or source annotation sweep is required. Normal
builds validate the manifest rather than rewrite it.

For CSS, keep `transformer: "lightningcss"`, `splitting: false`,
`fileName: "style.css"` and `inject: false` explicit for readability. These are
existing defaults for a bundled build, not additional design decisions.
Set `minify: true` explicitly; its default is false. Use
`css.lightningcss.targets` as the single source of truth for browser CSS targets:
it overrides both top-level `target` and `css.target`. Do not configure competing
CSS target values. JS targets are specified separately.

Leave module naming at its default or use a Lightning CSS pattern string; do not
use function-form `generateScopedName`, which requires PostCSS. Record whether
keyframes are scoped and verify animation references, not just class selectors.

Pin exact versions of `tsdown`, `@tsdown/css` and `lightningcss` in devDependencies
and record them again at implementation time, along with relevant transitive
versions from the lockfile. tsdown is 0.x and CSS support is experimental. For
0.x releases with a nonzero minor, a caret allows patch updates within that
minor, not arbitrary minor updates; exact pins also prevent unreviewed patches.
The exact selections and compatibility findings are recorded below.

## Verified toolchain — 2026-10-22

Checked the official tsdown site displaying **v0.23.1**, npm registry metadata,
and the published packages' implementation and declarations, not the unreleased
documentation site. Exact direct devDependency pins are installed; build scripts,
exports, runtime dependency classifications and library source are unchanged.

| Direct tool | Exact pin | Compatibility evidence |
| --- | --- | --- |
| `tsdown` | `0.23.1` | Registry latest; requires Node `^22.18.0 \|\| ^24.11.0 \|\| >=26.0.0`; accepts TypeScript 5, 6 or 7. |
| `@tsdown/css` | `0.23.1` | Registry latest; exact mutual version pairing with tsdown; same Node requirement. |
| `lightningcss` | `1.33.0` | Registry latest; satisfies CSS package dependency `^1.33.0`; explicit direct pin retained for reproducibility. |
| `publint` | `0.3.25` | Registry latest; satisfies tsdown peer `^0.3.8`; Node >=18. |
| `@arethetypeswrong/core` | `0.18.5` | Registry latest; satisfies tsdown peer `^0.18.1`; Node >=20; used by the tsdown integration. |
| `@arethetypeswrong/cli` | `0.18.5` | Registry latest; pairs exactly with core; needed for the independent Vite-first harness. |

The lockfile resolves tsdown's Rolldown to `1.2.15` and declaration plugin to
`0.28.8`. The existing project TypeScript resolves to `6.0.3`. These are locked
transitives/existing compiler selections, not additional direct pins. Local Node
`24.21.0` and the documented development floor `24.15.0` satisfy the tools'
engines. These build-tool engines do not establish the library's SSR minimum.

Current API findings to retain during implementation:

- The published CSS package already depends on Lightning CSS. No PostCSS,
  postcss-import, postcss-modules or preprocessor is required for our selected
  processing path. Existing optional peer resolution does not select PostCSS.
- Released CSS defaults, target precedence and string-only Lightning CSS scoped
  naming match the configuration above. Modules scope animation identifiers by
  default; our minified-output tests must still prove references agree.
- Use the current `deps.neverBundle` option when making externalization explicit,
  rather than building around deprecated `external`/`noExternal` aliases. Declared
  dependencies/peers are external by default; match runtime subpaths too.
- Pinning `generator: "tsc"` avoids automatically selecting a different emitter.
  TypeScript still performs explicit source checking separately from bundling.
- The tool configuration's own strict declaration check needs `types: ["node"]`
  and `lib: ["ES2023", "ESNext.Disposable"]` for Rolldown's `AsyncDisposable`
  types. Add that support to the build-config TypeScript project in Phase 3;
  it does not require changing the library's browser targets.
- Attw core uses its own TypeScript `5.6.1-rc`, independently of our compiler.
  Keep the actual NodeNext fixture on project TypeScript 6; attw is complementary.
- The independent harness must feed attw an archive created by `pnpm pack`;
  CLI `--pack` invokes npm rather than pnpm. Use `--profile esm-only` and
  `--entrypoints .` for the public JS/type entry. Validate the separate CSS asset
  through archive and production-consumer checks, not as a TypeScript module.
  The corresponding tsdown integration accepts
  `attw: { profile: "esm-only", level: "error", entrypoints: ["."] }`.
  This profile excludes node10 and node16-cjs resolutions; no supported ESM rule
  is suppressed. Publint remains responsible for all manifest export targets.

Verification for this preparation is limited to package metadata/peer matching,
CLI versions, native Lightning CSS loading/minification, and a temporary strict
type check of the proposed configuration API. The temporary browser number in
that API check is not a selected compatibility floor. It does not claim that the
full package build, CSS candidate, harness or browser acceptance has passed.

## Phase 1: Baseline, finalizer audit and CSS candidate

1. Preserve existing working-tree changes. Inspect manifest, scripts, source
   exports, TypeScript configs and consumers before changing delivery.
2. Run `pnpm verify`, `pnpm build`, then `pnpm verify:consumer` sequentially.
   Record outcomes, sizes, runtime exports, packed files and a browser baseline.
3. Audit the finalizer against the inventory below. Record examples from emitted
   declarations for each active transformation, inspect source/path leakage, and
   identify which checks must move into the tool-independent harness. Record the
   existing UMD warning and source-fallback rendering discrepancy separately.
4. Reconfirm the pinned toolchain above, its official requirements and resolved
   lockfile versions at implementation time. Change exact pins only deliberately,
   with compatibility findings recorded rather than silently selecting latest.
5. Record fixed modern browser floors, preferably Baseline Widely Available at
   implementation time, and a tested Node SSR minimum against external dependency
   requirements. Do not infer browser support from development Node or claim an
   untested runtime floor.
6. Generate a candidate in a separate directory without switching the normal
   build. Run with CSS minification enabled. Assert the final effective layer
   order is `thread-spool.theme`, `thread-spool.base`, `thread-spool.components`
   from first appearance; validate repeated layer declarations and layer-qualified
   imports after merging/minification. Check compiled `:global()` handling, root
   scoping, and zero-specificity ancestor treatment. Inspect module-scoped
   keyframes and ensure all animation references match the emitted names.

Exit: baseline, finalizer inventory, versions, targets and minified candidate
findings recorded. If the CSS candidate fails, record the failure and revisit the
approach before any bundler swap; do not add CSS repair scripts. The independent
Phase 2 improvements can still proceed. Phase 3 requires a successful candidate
and the passing Phase 2 harness, even if Phase 1's isolated probe succeeded.

### Finalizer inventory and alternative

The current script performs these jobs; it does not emit declarations itself:

| Job in `scripts/finalize-declarations.mjs` | Expected replacement and proof |
| --- | --- |
| Discover emitted public-entry declarations after Vite cleans the output | tsdown owns declaration emission/output lifecycle; verify a clean build ships the full public type graph. |
| Remove side-effect CSS imports from declarations | Bundling should eliminate private CSS import edges; inspect output and compile the packed NodeNext fixture without CSS declarations/loaders. |
| Rewrite `@/` aliases to relative emitted targets | Declaration bundling should resolve private imports; assert no aliases or repository/source paths leak. The current script is not a general absolute-path scrubber. |
| Resolve extensionless relative imports and directory imports to explicit ESM file/index specifiers | Bundling should remove private edges; any remaining relative targets must resolve through NodeNext and exist in the archive. |
| Handle specifiers in imports, exports, import types and external module references | Exercise public type reachability through real consumer compilation; do not assume checking only import declarations is sufficient. |
| Fail on missing emitted targets or incorrect NodeNext resolution | Packed archive checks, attw and actual NodeNext compilation become authoritative. |
| Normalize path separators and avoid unnecessary file writes | Generated portable declarations replace rewriting; rebuilding must not need a second mutation pass. |

For every row, confirm whether the selected tsdown version removes the job or
merely changes where validation belongs. Do not assume bundling proves absence
of source leakage; inspect and compile actual output.

Record the alternative: retain Vite, use explicit relative ESM-resolvable imports
in library source and plain `tsc` declarations. Relative imports alone do not
remove CSS declaration side effects or extension/directory resolution problems;
that alternative must also address those without another finalizer. Evaluate
its source churn and configuration cost before declaring tsdown necessary.

The reason to retain tsdown in this plan is integrated JS/declaration bundling,
a smaller shipped type graph and maintained package tooling, rather than merely
replacing aliases. Confirm that this actually reduces total maintenance in
Phase 3. If the Vite/tsc alternative is simpler after the audit, record the
comparison before reconsidering the bundler choice.

## Phase 2: Improve Vite delivery and establish the harness

1. Keep Vite as the library bundler for this phase. Remove UMD, emit ESM and
   align the manifest with the layout above. Externalize runtime dependencies
   and their subpaths. Retain declaration emission/finalization temporarily so
   the intermediate package stays valid.
2. Move React Query to peerDependencies with a tested compatible v5 range and
   keep it in devDependencies. Preserve package-owned and host-supplied clients.
3. Move Devtools to the playground using its existing client and the documented
   Devtools `client` prop. Remove its runtime import and library dependence on
   `import.meta.env.DEV`; make Devtools a devDependency. Add no public API.
4. Wire the pinned publint and attw CLI as tool-independent failing checks.
   Run attw on the pnpm-packed archive with `esm-only` and JS entrypoint `.`.
   Do not suppress supported ESM failures
   to obtain a pass; CJS resolution is deliberately outside the contract.
5. Install a fresh packed archive into a temporary consumer outside repository
   resolution scope, with explicit peers and no source aliases or fallback.
   Verify all exported/internal artifact targets ship and ESM runtime exports
   match the recorded baseline. Check stylesheet export resolution.
6. Render the packed ESM entry through `react-dom/server` without DOM globals
   or CSS loaders, for loading and seeded content SSR using the public helper.
   Compile an isolated `.mts` NodeNext consumer and the existing bundler
   consumer with `skipLibCheck: false`, covering models, provider, customization,
   SSR types and host-created QueryClient input. No require or `.cts` fixtures.
7. Build a production browser consumer from the packed package. Verify explicit
   CSS survives tree shaking, mappings in built JS match emitted CSS, and host
   React/React Query integration works without bundled peer copies.
8. Review `scripts/check-artifacts.mjs`, which validates rather than repairs
   output. Replace generic checks with validators/consumer compilation; retain
   focused CSS contract tests. Remove brittle declaration-string checks and
   Vite-specific class-name assumptions without discarding coverage. Make the
   harness repeatable through `pnpm verify:consumer` before changing bundlers.

Exit: the Vite-built ESM package passes the independent packed-consumer, SSR,
NodeNext, bundler and production CSS harness. Peer/Devtools improvements work.
These gains remain useful even if tsdown's CSS candidate prevents the swap.

## Phase 3: Swap to tsdown against the established harness

1. Recheck the pinned versions and minified candidate. Run the unchanged Phase 2
   harness against candidate output before switching the normal build. Only
   output-location plumbing may differ; do not relax checks for tsdown.
2. Configure the public entry, aliases, external dependencies, ESM/declarations
   and official CSS processing to satisfy the manifest and target policy above.
   There is one format build and one merged `style.css` write, with no CJS pass.
3. Switch `pnpm build` to explicit source/config type checking followed by
   tsdown. Keep `pnpm verify` as source tests, types and ESLint. Retain independent
   validation commands; tsdown integrations may invoke equivalent checks without
   weakening the harness or duplicating work unnecessarily.
4. Delete `scripts/finalize-declarations.mjs` after every audit row is accounted
   for by the new output and harness. Remove `tsconfig.build.json` if obsolete.
   Add no post-build declaration or CSS rewriting scripts.
5. Remove Vite's library-build configuration, retaining playground aliases/proxy,
   consumer development and Vitest. Include tsdown config in TypeScript checks.
6. Run the full source/build/consumer sequence. Compare artifact sizes and public
   type reachability. Confirm source playground hot reload and Devtools still
   work and built JS needs neither Vite globals nor CSS loaders in Node.

Exit: the unchanged harness passes for tsdown, the finalizer is gone, and the
normal build is simpler. If a check fails, fix configuration/output rather than
suppressing the failure or changing the package contract to match it.

## Phase 4: Bounded browser acceptance and documentation

Required browser checks after rebuilding/restarting the production consumer:

- Default/night themes side by side, independent root variables and cascade.
- Host classes and replacement components with forwarded package classes.
- 320px and 390px layouts, including wrapping/overflow; fluid width as a baseline.
- Create/edit/reply forms, validation, pending/error states and keyboard focus.
- Reduced motion, including spinner/skeleton/highlight and collapse behavior;
  confirm emitted keyframe references resolve and motion preference is respected.

Spot checks: one representative reply expand/collapse/load-more path, one
root-owned tooltip/portal with correct theme, and semantic prose with a long
link/code block. Expand only when the checks reveal a regression; this phase
is not a full UI redesign or re-execution of every prior acceptance scenario.

Then run `pnpm verify`, `pnpm build`, `pnpm verify:consumer` sequentially.
Test the declared SSR minimum as well as development Node. Record exact commands,
outcomes, browser observations and sizes. Update DEVELOPMENT, consumer and peer
installation guidance, architecture and initiative status to match delivery.
Remove candidate output and obsolete live references; retain historical records
with their original context. Only mark completed when no required work remains.

## Final acceptance gates

| Contract | Evidence |
| --- | --- |
| Source | Tests, TypeScript and ESLint pass; no unrelated behavior changes. |
| Archive and format | All targets ship; ESM import works; no CJS or UMD output or source fallback. |
| Types | ESM NodeNext and bundler consumers pass with library checking enabled. |
| SSR | Packed ESM renders loading and seeded content without DOM globals or CSS loaders. |
| Dependencies | External peers and ordinary runtime dependencies; shared/package-owned clients work; no published Devtools. |
| CSS | One stylesheet; five hooks, six theme inputs; minified first-appearance layer order/root scoping; no module escapes/private global classes; scoped keyframes and references agree. |
| Production | Explicit CSS survives bundling; mappings in built JS match emitted CSS in the production consumer. |
| Browser | Required themes, overrides, 320/390px, forms/focus and reduced motion pass; replies, portals and prose spot-checked. |
| Maintenance | Finalizer audit resolved and script deleted; no replacement repair scripts; standard validators own generic checks. |

## Non-goals

No publishing, release/versioning, Astro/Supabase example, package split, new
public subpaths, React Compiler adoption, source reorganization or UI redesign.
No automatic CSS injection, Node CSS shims, new Devtools API, or legacy browser
polyfills. Package-extraction Phase 7 remains separate.

The source-fallback rendering discrepancy was then a separate rendering fix,
preserved here without redefining ADR-0001 or silently expanding this
migration to change rendering behavior. It was resolved on 2026-10-23, outside
this migration (see the
[workspace-consumer execution record](../workspace-consumer/execution.md)).

## References

Reviewed during planning on 2026-10-22; recheck against pinned versions:

- [tsdown React support](https://tsdown.dev/recipes/react-support)
- [CSS defaults, target precedence and experimental status](https://tsdown.dev/options/css)
- [Declarations](https://tsdown.dev/options/dts)
- [Dependency externalization](https://tsdown.dev/options/dependencies)
- [Package validation and ESM-only attw profile](https://tsdown.dev/options/lint)
- [Devtools client option](https://tanstack.com/query/latest/docs/framework/react/devtools)
- [CSS side effects and tree shaking](https://webpack.js.org/guides/tree-shaking/)
- [Node require(esm) behavior](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require)
- [npm caret range semantics](https://github.com/npm/node-semver#caret-ranges-123-025-004)
- [Published tsdown 0.23.1 metadata](https://registry.npmjs.org/tsdown/0.23.1)
- [Published CSS 0.23.1 metadata](https://registry.npmjs.org/@tsdown%2fcss/0.23.1)
- [Lightning CSS 1.33.0 metadata](https://registry.npmjs.org/lightningcss/1.33.0)
- [publint 0.3.25 metadata](https://registry.npmjs.org/publint/0.3.25)
- [attw core 0.18.5 metadata](https://registry.npmjs.org/@arethetypeswrong%2fcore/0.18.5)
- [attw CLI 0.18.5 metadata](https://registry.npmjs.org/@arethetypeswrong%2fcli/0.18.5)
