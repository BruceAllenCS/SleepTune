# SleepTune

SleepTune is a React Native + Expo MVP for sleep relaxation playback, local feedback, and local recommendation scoring.

## Android APK Preview

The repo includes a GitHub Actions workflow that builds an installable Android debug APK.

Manual local command:

```sh
npm install --legacy-peer-deps
npm run media:download
npm run build:android:apk
```

GitHub command:

1. Push this repo to GitHub.
2. Open **Actions -> Android APK -> Run workflow**.
3. Download the `sleeptune-release-apk` artifact when the workflow completes.
4. To publish an APK under Releases, push a tag like `v0.1.0`.

## Audio

Preview audio lives under `media/audio` and is documented in `media/ATTRIBUTIONS.md`.

Download or refresh the audio files:

```sh
npm run media:download
```

Run a local static audio server:

```sh
npm run media:server
```

Then build the app with:

```sh
EXPO_PUBLIC_MEDIA_BASE_URL=http://YOUR_LAN_IP:8787/audio npm start
```

By default, the app reads audio from:

```text
https://raw.githubusercontent.com/BruceAllenCS/SleepTune/main/media/audio
```

If you publish under another GitHub owner/repo, set `EXPO_PUBLIC_MEDIA_BASE_URL` during build.

## Checks

```sh
npm run typecheck
npm test
```
