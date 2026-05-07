# SleepTune Android APK Distribution

This path is for private preview distribution outside Google Play.

## Build APK With EAS

```sh
cd /Users/bruceallen/SleepTune
npm install --legacy-peer-deps
npx eas login
npx eas build --platform android --profile preview
```

The `preview` profile in `eas.json` uses:

```json
{
  "distribution": "internal",
  "android": {
    "buildType": "apk"
  }
}
```

When the cloud build finishes, EAS gives you a download link for the APK. Send that link to testers.

## Install On Android

Testers need to allow installation from unknown sources for the browser or file manager they use to open the APK.

## Local Build Alternative

If you have Android Studio, JDK, and Gradle configured locally:

```sh
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

The release APK is usually generated under:

```text
android/app/build/outputs/apk/release/
```

## Before Sharing Widely

- Replace mock audio URLs with licensed audio.
- Test on at least one real Android phone.
- Verify playback, timer stop, fade-out, notifications, SQLite persistence, feedback, and data clearing.
- Keep the non-medical wording. Do not market SleepTune as diagnosing or treating insomnia.
