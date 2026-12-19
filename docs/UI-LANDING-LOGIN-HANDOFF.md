# Landing and native sign-in integration — 19/12/2026

The public entry adapts the bandup-ai-new presentation while keeping the existing identity flow.

## Result

The public experience is a deferred `features/public/PublicEntry` chunk rendered by the existing AuthGate. Anonymous visitors see the landing and can open sign-in. Protected resource hashes open sign-in directly and remain intact, including same-document hash changes. The login CTA calls the original native OAuth handler. Session checks, ownership context, server permissions, logout, return-location storage and authenticated app composition retain their existing implementations. No route was added to the 18-route manifest.

The public entry shares FloatingBar with learner and Admin screens. The landing view uses a canvas glow, letter reveals, a pinned statement and a lazy Three.js mascot with a local fallback. Login uses the static glow mode. Reduced motion removes the pinned scroll space and reveals text immediately.

## Copy reduction

The bilingual page introduces four skills with illustrated cards. Signed-out calls to action open native sign-in options. The reference application’s local demo account and simulated results are excluded.

## Verification

- TypeScript lint and production build passed with Vite `envDir:false`.
- API 53, Admin 7 and legacy safety 4 checks PASS.
- Public browser suite PASS: 390/768/1024/1440px, clipping, concise copy, reduced-motion pin removal, animated text/CTA reveal, landing/login/back navigation, session loading with sign-in hidden until the identity check resolves, backend error/retry, native OAuth destination and preserved `#settings` return location.
- Existing combined Settings/rounded browser suite PASS: save/conflict/CSRF, consented import, privacy confirmation/cancellation, native logout, all 18 routes across six widths (108 combinations), seven Admin tabs across three widths, mobile drawer focus, Speaking consent, Dashboard real/unknown values and toolbar shortcuts.
- Zero unexpected API requests or browser runtime errors in the public suite. Browser requests use synthetic local HTTP fixtures; identity navigation terminates at a synthetic page. No provider calls or hosted identity acceptance test.
- Desktop/mobile screenshots visually inspected; local evidence in ignored `artifacts/public/` and `artifacts/settings/`.

Run browser checks with `BANDUP_PLAYWRIGHT_MODULE` pointing to the existing installed Playwright module and `BANDUP_TEST_CHROME` to Chrome if these are not discoverable by default:

```sh
npm run test:public-ui
npm run test:rounded-ui
```

The [study theme](UI-ROUNDED-HANDOFF.md) and the lazy mascot are shared with authenticated views. Restore the previous frontend source and package lock together for rollback. No data migration is required for this presentation change.
