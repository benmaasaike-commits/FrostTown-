# Frostpine: Rise of the Frost King — Deployment Roadmap

## Release baseline

main is the current canonical gameplay line. The older release/glee-frostpine-ready-v2 branch had diverged from main, including overlapping gameplay, UI, PWA, persistence, and engine files, so the safe conflict resolution is to make the release branch follow the current main product line instead of merging stale code back over newer work.

The current product already includes the Glee branding/loading flow, mobile controls, persistent progression, PWA support, Scrooge, Krampus, the seven-chapter campaign, pause/background handling, audio/haptics, weather/time systems, and native Capacitor configuration.

## Phase 1 — Release branch consolidation

Goal: one clean release candidate.

- Use current main as the source of truth.
- Keep release/glee-frostpine-ready-v2 aligned to that source.
- Remove branch drift instead of resolving dozens of stale file-level conflicts by hand.
- Keep the release branch small and auditable: product changes should land through normal feature PRs, then flow into release.
- Run typecheck, headless tests, and production build on every release candidate.

Exit gate: PR is mergeable and CI is green.

## Phase 2 — PWA acceptance

Goal: stable mobile-web/PWA build.

- Verify install/manifest behavior.
- Verify the service worker and offline application shell.
- Verify orientation/fullscreen behavior on supported phones.
- Verify save migration and persistence after reloads.
- Verify pause/resume after browser backgrounding.
- Test title → campaign → pause → resume → defeat → restart → victory paths.

Exit gate: a fresh install can start, save, reload, resume, and finish a campaign session without a blocking defect.

## Phase 3 — Android release build

Goal: first store-capable native package.

- Generate/sync the Capacitor Android project.
- Build and install a debug APK.
- Produce a release-signed Android App Bundle.
- Test physical touch controls, haptics, audio, orientation, wake-lock behavior, save persistence, and long sessions.
- Profile frame time, memory, battery impact, loading, and asset usage on lower/mid/high Android hardware.

Exit gate: production AAB installs on physical devices and the full campaign is playable.

## Phase 4 — iOS release build

Goal: App Store-capable package.

- Generate/sync Capacitor iOS on macOS.
- Configure bundle identifier, signing, provisioning, icons, launch screen, and required capabilities.
- Test safe areas, touch layout, orientation, audio interruptions, background/foreground transitions, save persistence, and performance.
- Archive and distribute through TestFlight.

Exit gate: the TestFlight build can complete the campaign on a physical Apple device.

## Phase 5 — Release hardening

Goal: production quality rather than merely functional.

- Test all seven campaign chapters.
- Test Scrooge, Frost King, Krampus, Gorg, rescue interactions, barriers, crates, weather, upgrades, customization, pause, defeat, and victory.
- Audit PWA caching/update behavior.
- Audit mobile tap targets and UI readability.
- Check memory growth, GPU cost, and long-session stability.
- Remove debug-only behavior and confirm clean first-launch onboarding.

Exit gate: no known release-blocking gameplay, save, input, performance, or packaging bugs.

## Phase 6 — Store preparation

Goal: submission-ready artifacts.

- Finalize app name, short description, full description, screenshots, icon, feature graphics, and promotional media.
- Finalize privacy and data disclosures based on the shipped build.
- Synchronize app/version/build numbers.
- Create signed release binaries.
- Keep the previous stable build available for rollback.

Exit gate: signed binaries and store metadata are complete.

## Phase 7 — Launch

1. Upload Android App Bundle to the Google Play testing track.
2. Upload the iOS build to TestFlight.
3. Perform final acceptance testing on store-delivered builds.
4. Promote Android and iOS to production.
5. Monitor startup failures, crashes, save problems, and device-specific input issues immediately after launch.

## Remaining release blockers

These cannot be certified from GitHub source alone:

- physical Android device QA
- Android SDK/Gradle release build
- physical iOS device QA
- macOS/Xcode archive and signing
- final performance and memory profiling
- final store screenshots and metadata
- current store policy/declaration checks at submission time

## Recommended order

Code freeze → release branch aligned to main → CI green → PWA acceptance → Android device QA → iOS device QA → store assets → Play/TestFlight testing → production launch.
