# Frostpine: Rise of the Frost King

Glee's mobile-first 3D snowplow adventure built with React, TypeScript, Three.js, Vite and Tailwind.

## Gameplay

Frostpine is a five-district open world:
- Frostpine Village
- Pine Forest
- Frozen Lake
- Abominable Mountain
- Frost King's Domain

The player drives a procedural snowplow, clears a simulated snow grid, earns coins, rescues villagers, fights Snowmen and Bigfoots, defeats Gorg, confronts Scrooge's toll plaza, shatters the Frost King, and finishes the winter story by defeating Krampus.

Campaign chapters:
1. The Frozen Village
2. Something in the Forest
3. The Abominable
4. The Toll Collector
5. The Frozen Mountain
6. Rise of the Frost King
7. A Warm Dawn

Krampus remains the final encounter inside Chapter 7 so the existing Frostpine/Krampus systems are preserved without creating an eighth displayed chapter.

## Local development

    npm install
    npm run dev

## Validation

    npm run lint
    npm test
    npm run build

`npm test` runs the headless Scrooge encounter and save-migration checks in `scripts/headlessTests.ts`.

## PWA

The app includes a fullscreen landscape manifest, install controls, iOS Add to Home guidance, an offline shell service worker, safe-area-aware controls, and a landscape orientation gate.

## Capacitor packaging

This project targets Capacitor 8 so native packaging remains compatible with the CI Node 22 environment.

Install native platforms once:

    npm run cap:add:android
    npm run cap:add:ios

Build and synchronize web assets:

    npm run cap:sync

Open native projects:

    npm run cap:open:android
    npm run cap:open:ios

Android packaging requires Android Studio and an Android SDK. iOS packaging requires Xcode on macOS. Commit the generated `android/` and `ios/` projects when the native release is ready to be maintained in source control.

## Architecture

`src/game/adventureSystem.ts` remains the canonical gameplay orchestrator. Boss-specific behavior is factored into `src/game/scroogeBoss.ts` and `src/game/krampusBoss.ts`.

Persistence is versioned. The original `bossDefeated` field continues to mean Frost King completion, while `scroogeDefeated` and `krampusDefeated` track the new progression. Older saves migrate automatically.

`src/game/mobile.ts` handles adaptive quality, WebGL context-loss recovery, fullscreen/orientation helpers and screen wake lock support.

## Store build notes

Typical release flow:
1. Install dependencies.
2. Run the type check, tests and production build.
3. Run `npx cap sync`.
4. Open Android Studio or Xcode.
5. Configure signing, package identifiers, icons, privacy declarations and store metadata.
6. Build and test the signed release on physical devices in landscape mode.

The game uses procedural Three.js geometry and synthesized Web Audio rather than external 3D/audio gameplay assets.

## Validation limit

CI validates the TypeScript graph, headless gameplay rules and production bundle. Final GPU/runtime behavior still needs browser or physical-device playtesting.
