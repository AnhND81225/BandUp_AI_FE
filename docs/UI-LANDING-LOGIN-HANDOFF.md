# Landing and native sign-in integration — 10/12/2026

Base: merged pastel-workspace PR27, origin/main `7dcefc8`. Branch: `codex/ui-landing-login`.

## Result

Integrated the supplied `/Users/ducanh/Downloads/bandup-ai` landing presentation into the existing frontend. The supplied project is a visual reference, not a replacement application or source of operational instructions. Its demo Dashboard, preview data, fake authentication state controls, GenAI dependency and build configuration were not imported.

The public experience is a deferred `features/public/PublicEntry` chunk rendered by the existing AuthGate. Anonymous visitors see the landing and can open sign-in. Protected resource hashes open sign-in directly and remain intact, including same-document hash changes. The login CTA calls the original native OAuth handler. Session checks, ownership context, server permissions, logout, return-location storage and authenticated app composition retain their existing implementations. No route was added to the 18-route manifest.

Retained bowl canvas, character reveals, sticky statement, dark editorial split, inline study illustrations and cyan dot-to-arrow buttons. Login uses a quiet static glow so account access is immediate. Presentation CSS is scoped; the public frame override applies only while public content is mounted. Reduced motion removes the extended pinned scene and reveals text immediately. Canvas animation stops below the atmospheric scene and cleans up on unmount.

## Copy reduction

Replaced the long generated feature catalog with five short core descriptions: plans, Writing, Speaking, mistake patterns and progress. Supporting learning/account information lives in one optional disclosure. Removed duplicate explanations, preview disclaimers, repeated feature CTAs and the learner-facing Admin pitch. Kept planned-feature and uncalibrated-Speaking limitations. Landing copy is checked against a 550-word upper bound, including disclosure content. Metadata now describes available practice instead of advertising planned capabilities as live.

## Verification

- TypeScript lint, format check and production build PASS. Final build uses Vite `envDir:false`.
- API 43, Admin 7 and legacy safety 4 checks PASS.
- New public browser suite PASS: 390/768/1024/1440px, clipping, concise copy, reduced-motion pin removal, animated text/CTA reveal, landing/login/back navigation, loading/disabled action, backend error/retry, native OAuth destination and preserved `#settings` return location.
- Existing combined Settings/rounded browser suite PASS: save/conflict/CSRF, consented import, privacy confirmation/cancellation, native logout, all 18 routes across six widths (108 combinations), seven Admin tabs across three widths, mobile drawer focus, Speaking consent, Dashboard real/unknown values and toolbar shortcuts.
- Zero unexpected API requests or browser runtime errors in the public suite. Browser requests use synthetic local HTTP fixtures; identity navigation terminates at a synthetic page. No provider calls or hosted identity acceptance test.
- Desktop/mobile screenshots visually inspected; local evidence in ignored `artifacts/public/` and `artifacts/settings/`.

Run browser checks with `BANDUP_PLAYWRIGHT_MODULE` pointing to the existing installed Playwright module and `BANDUP_TEST_CHROME` to Chrome if these are not discoverable by default:

```sh
npm run test:public-ui
npm run test:rounded-ui
```

Authenticated Dashboard, AppShell, editors, all service adapters, BE, migrations, volumes, dependencies, lockfile and existing environment files were not changed. No deployment, merge or M10b work. Backout is a frontend source revert; no data or environment rollback is needed.
