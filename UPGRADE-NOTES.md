# TrackYourDay upgrade notes

## Included in this update
- Migrates existing `trackyourday-habits` localStorage data into IndexedDB on first launch, preserving existing habit IDs and completion dates.
- Saves subsequent habit changes to IndexedDB. Theme and reminder preferences remain in localStorage.
- Adds a five-hour reminder toggle with five rotating messages. The sequence index and next due time are persisted.
- Improves the Vite PWA manifest, generated service worker precaching and offline app-shell fallback; adds a 512x512 app icon.
- Adds an Install App action when the browser exposes the install prompt.

## Important notification limitation
The included reminder scheduler can notify while the app is open. It cannot guarantee delivery after the browser is fully closed. Reliable closed-browser delivery requires a push subscription plus a server-side scheduler/push service and VAPID credentials. That backend is intentionally not faked or represented as complete.

## Not yet included
- Supabase account creation and multi-device cloud synchronization.
- Capacitor Android project, native notification integration, APK signing or Play Store packaging.
These need project-specific backend credentials and/or Android build tooling and should be implemented as the next stages.

## Deploy
1. Replace the project files with this updated project (or copy the changed files into your Git working tree).
2. Run `npm install`.
3. Run `npm run build` and confirm it succeeds.
4. Commit and push to the same GitHub repository connected to Vercel. Vercel should rebuild using the existing project settings.
5. Open the deployed site, refresh once, and check Settings. Existing habits migrate from localStorage to IndexedDB on first load.

Do not delete browser storage during migration. Keep a backup of the original repository before replacing files.

## Header readability and local date fix
- Increased contrast for the greeting and date in the hero header so they remain readable against the dark gradient.
- Switched date-key generation for today, streak calculations, and 14-day history to local calendar dates. This avoids UTC timezone shifts that can show the wrong day near midnight in some time zones.


## Dark-theme header visibility update
- Increased the greeting, app title, date, and daily completion text contrast to bright white.
- Increased greeting/date/completion text weight and added a subtle shadow for readability.
- The dark theme colors, layout, and overall design are unchanged.
- Reminder settings now clearly state that closed-app delivery still requires a server-side push backend; it is not included in this ZIP.
