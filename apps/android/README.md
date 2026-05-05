# Android App (Kotlin + Jetpack Compose) - Sprint 3 (Offline-first)

This app demonstrates the Sprint 3 "breakthrough" feature:
- **Room** catalog cache (browse even when offline)
- **Cursor-based pull sync** from the backend (`/api/sync/pull?scope=catalog&cursor=...`)
- **Outbox queue** for offline mutations (queue `order.create` ops)
- **Idempotent push** to the backend (`POST /api/sync/push`) using `clientOpId`
- **WorkManager** background sync

## Run (Android Studio)
1. Start backend locally (Docker Compose):
   ```powershell
   docker compose -f infra/compose/dev.yml up -d --build
   ```
2. Open `apps/android` in Android Studio.
3. Ensure the Android SDK path is configured.
   - Android Studio will usually create `apps/android/local.properties` automatically.
   - If you want to build from CLI (`gradlew`), create `apps/android/local.properties` with:
     ```properties
     sdk.dir=C:\\Users\\<you>\\AppData\\Local\\Android\\Sdk
     ```
4. Run the `app` configuration on an emulator.

The emulator talks to the host API via:
- `http://10.0.2.2:35400/api` (configured in `BuildConfig.API_BASE_URL`)

## Build APK (Debug)
From `apps/android`:
```powershell
.\gradlew.bat :app:assembleDebug
```
Output:
- `apps/android/app/build/outputs/apk/debug/app-debug.apk`

Install via ADB:
```powershell
adb install -r .\\app\\build\\outputs\\apk\\debug\\app-debug.apk
```

## Demo flow (offline-first)
1. Open app -> go to `Sync` -> tap **Pull catalog**.
2. Turn off network -> browse products (still works from Room cache).
3. Login with seeded account: `customer@example.com` / `Customer@12345`.
4. Add items to cart -> go to Checkout -> tap **Queue order (outbox)** while offline.
5. Turn network on -> go to `Sync` -> tap **Push outbox** (server creates the order idempotently).
6. Open `Orders` to see the created order and shipping timeline.

## Notes
- `/api/sync/pull` is public for `scope=catalog` (so browsing does not require login).
- `/api/sync/push` requires JWT (customer login).

