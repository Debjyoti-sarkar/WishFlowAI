# WishFlow AI — Android build

Application id `com.wishflowai.app` (dev builds use `com.wishflowai.app.dev` so they can sit next to the release app). Display name **WishFlow AI**. minSdk 24, target/compile SDK from Expo SDK 58 (36).

## Build profiles (`apps/mobile/eas.json`)
| Profile | Output | Purpose |
|---|---|---|
| `development` | debug APK with dev client | daily development |
| `preview` | release APK, internal distribution | QA / testers |
| `production` | signed AAB, auto-incremented versionCode | Google Play |

## Cloud builds (EAS)
```bash
cd apps/mobile
eas login && eas init
eas secret:create --name EXPO_PUBLIC_SUPABASE_URL --value https://<ref>.supabase.co
eas secret:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <anon key>
eas build -p android --profile preview      # APK
eas build -p android --profile production   # AAB (EAS generates & stores the upload keystore)
eas submit -p android --profile production  # optional: Play internal track
```

## Local builds (no Expo account needed)
```bash
cd apps/mobile
export APP_VARIANT=preview                       # or production
set -a; . ./.env.local; set +a                   # EXPO_PUBLIC_* values
npx expo prebuild -p android --clean
cd android
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
./gradlew assembleRelease     # APK → app/build/outputs/apk/release/app-release.apk
./gradlew bundleRelease       # AAB → app/build/outputs/bundle/release/app-release.aab
```

> **Changing only `EXPO_PUBLIC_*` values?** Gradle doesn't treat them as inputs and will reuse the cached JS bundle.
> Force a fresh bundle: `./gradlew :app:createBundleReleaseJsAndAssets --rerun assembleRelease`.

### Testing on a USB-connected phone against the local backend
Wi-Fi addresses change (and some networks isolate clients), so for local testing build with
`EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:55321` and tunnel the port over USB: `adb reverse tcp:55321 tcp:55321`.
The app then works whenever the phone is plugged in, regardless of Wi-Fi.

### Release signing (local)
Create an upload key once and keep it **outside the repo** (back it up — losing it blocks Play updates):
```bash
keytool -genkeypair -v -storetype PKCS12 -keystore ~/keys/wishflow-upload.jks -alias wishflow-upload -keyalg RSA -keysize 2048 -validity 10000
export WISHFLOW_UPLOAD_STORE_FILE=~/keys/wishflow-upload.jks
export WISHFLOW_UPLOAD_STORE_PASSWORD=... WISHFLOW_UPLOAD_KEY_ALIAS=wishflow-upload WISHFLOW_UPLOAD_KEY_PASSWORD=...
```
The `plugins/withReleaseSigning.js` config plugin wires these into `signingConfigs.release`. Without them, local release builds are signed with the **debug** key: fine for testing, rejected by Play.

## Install & verify
```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
adb shell monkey -p com.wishflowai.app -c android.intent.category.LAUNCHER 1
adb logcat -s ReactNativeJS:V AndroidRuntime:E
```

## What's configured
- Adaptive launcher icon (foreground/background/monochrome), notification icon (`#7C3AED`), splash screen — generated from the brand logo.
- Notification channels: `birthdays` (high), `approvals` (high), `deliveries`, `default`; Android 13+ `POST_NOTIFICATIONS` requested only after explaining why.
- Permissions: INTERNET, VIBRATE, POST_NOTIFICATIONS, READ/WRITE_CALENDAR (requested only when the user turns on calendar sync). CAMERA, RECORD_AUDIO, storage and overlay permissions are explicitly removed; photos use the Android photo picker.
- Deep links: `wishflowai://` (e.g. `wishflowai://contacts/<id>`, `wishflowai://messages/<id>`, auth callbacks).
- Session tokens in Android Keystore via `expo-secure-store`; `allowBackup` rules exclude secure-store data.
