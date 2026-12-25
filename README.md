# FitBuddy

[Open FitBuddy](https://fitbuddy-daily-log.pages.dev/) · Android 6.4 preview · React and TypeScript

FitBuddy is an offline-first fitness journal for everyday routines. Log a home-cooked meal, start a walk, or record a night of sleep. The dashboard puts those entries together in daily and weekly summaries.

## Features

- **Nutrition** — Log meals and water, adjust servings and search in English or Telugu. The catalogue includes 64 fruits and 25 raw vegetables. Cooked dishes stay in All foods.
- **Movement** — Browse exercise demonstrations, plan a week of workouts, follow timed sessions and save walking totals.
- **Sleep** — Record bedtime and wake-up, correct a late tap and include naps in daily totals.
- **Progress** — Compare Monday–Sunday totals, weekly weight averages and changes, bathroom counts and activity. Export fitness reports as PDFs.
- **Daily routine** — Manage tasks, reminders, study sessions and breaks.
- **Accounts** — Use email sign-in across devices, a local offline profile or a temporary guest session.

## Run locally

Use Node.js 22 and npm. From the repository root, run the following commands.

~~~sh
npm install
npm run build
npm start
~~~

Open [localhost on port 4173](http://127.0.0.1:4173). Keep the server running while testing. After editing the source, rebuild and reload. If you still see an older version, close all FitBuddy tabs and reopen the app.

For a quick trial, choose **Continue as guest**. For a persistent local journal, choose **More options → Offline profile** and save your recovery code privately. The first load needs a connection to the server so the service worker can cache the app.

## Accounts and privacy

Stay signed in is enabled by default. Disable it on shared devices, or sign out in Settings before handing over the device. Guest records are temporary and unencrypted. Keep exported backups private.

Synced journals are encrypted in the browser before upload. An older journal may need its original sync passphrase or previous password after a password reset. Back up unsynced changes before resolving conflicting copies. Browser storage is specific to the site and browser profile. Clearing it can remove local-only records.

## Optional cloud setup

Local profiles need no hosted backend. For your own deployment, use a dedicated Supabase project.

1. Review and run [cloud.sql](cloud.sql) once to create the journal table and owner-specific access policies.
2. Enable email and password authentication and set the site URL and allowed redirects to your deployment.
3. Set the project URL and **publishable** key in [public/cloud.json](public/cloud.json). Never put a service-role key in the client.
4. For the optional Brevo integration, update the site and project URLs in [the email function](supabase/functions/fitbuddy-email/index.ts). Configure FITBUDDY_EMAIL_HOOK_SECRET, FITBUDDY_BREVO_KEY and FITBUDDY_EMAIL_FROM in Supabase secrets. Deploy the function with webhook signature verification and configure the Send Email hook.
5. Rebuild and test signup, confirmation, recovery and sync with two separate browser profiles.

The hosted services have usage limits. Local use does not require a subscription.

## Development and testing

~~~sh
npm run build
npm test
node produce.test.mjs
node android/bridge.test.mjs
~~~

Browser tests use Google Chrome through Playwright Core. The simulated Android bridge tests do not cover real sensors or notification delivery.

| Location | Purpose |
| --- | --- |
| main.tsx, DailyStats.tsx | Dashboard and summaries |
| Meals.tsx, foods.json | Food search and nutrition estimates |
| Planner.tsx, Workout.tsx | Exercise plans and interactive sessions |
| SleepTracker.tsx, SleepTimer.tsx | Sleep records and corrections |
| accounts.ts, cloudApi.ts | Local storage, authentication and sync |
| public/ | App icons, manifest and client configuration |
| android/ | Android WebView app, step sensor and reminders |
| supabase/ | Email hook and function configuration |

## Build for Android

On Windows, install JDK 17 and Android SDK Platform 34 with Build Tools 34.0.0. Set JAVA_HOME and ANDROID_HOME if installed outside the default paths. Run the build from PowerShell.

~~~powershell
.\android\build.ps1
~~~

The preview APK is written to outputs/. The build generates a local preview signing key under work/ if needed. Keep that key private and backed up. Android updates require the same signing key. Use a separate production signing process for release builds.

## Publish the web app

Deploy only the contents of dist/ to an HTTPS static host. The included package-pages.ps1 checks the original project configuration before creating a Cloudflare Pages ZIP. Adapt that check for your own project. Never publish the working directory, signing files or personal backups.

Nutrition values are estimates. FitBuddy records your entries and is not a medical diagnostic tool.
