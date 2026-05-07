# SleepTune iOS Release Notes

This project is now configured as a custom Expo iOS app, not an Expo Go-only app. HealthKit, background audio, and Apple Watch support require a native iOS build through Xcode or EAS.

## Implemented App Store Foundation

- Bundle identifier: `com.sleeptune.app`
- iOS HealthKit entitlement: `com.apple.developer.healthkit`
- HealthKit usage strings:
  - `NSHealthShareUsageDescription`
  - `NSHealthUpdateUsageDescription`
- Background audio mode: `audio`
- Non-exempt encryption flag: `ITSAppUsesNonExemptEncryption=false`
- Privacy manifest: `ios/SleepTune/PrivacyInfo.xcprivacy`
- EAS profiles: `development`, `testflight`, `production`
- Watch companion target: `SleepTuneWatchApp`

## Local Native Build

```sh
npm install --legacy-peer-deps
npx expo prebuild --platform ios
npx pod-install ios
npx expo run:ios
```

If `xcodebuild` reports that only Command Line Tools are selected, switch to a full Xcode install:

```sh
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
```

## TestFlight Build

```sh
npx eas login
npx eas build:configure
npx eas build --platform ios --profile testflight
npx eas submit --platform ios --profile production
```

Before submitting, set the Apple team, App Store Connect app record, signing certificates, privacy policy URL, app category, screenshots, and age rating in the Apple Developer/App Store Connect accounts.

## HealthKit Review Notes

SleepTune reads sleep analysis samples only after explicit permission. It uses those samples to show a sleep summary and add context to local recommendations. It optionally writes a Mindfulness session for completed relaxation playback when the user enables that setting.

App review copy should avoid medical claims. Use language like "sleep relaxation", "subjective feedback", "sleep routine support", and "suspected sleep state". Do not use "treat insomnia", "medical diagnosis", or "accurate sleep detection".

## Required Production Assets

- Real app icon and watch icon set.
- App Store screenshots for iPhone and Apple Watch.
- Licensed sleep audio assets replacing mock URLs.
- Privacy policy and support URL.
- QA pass on physical iPhone plus paired Apple Watch because HealthKit and WatchConnectivity are limited on simulators.

## Extension Points

- Apple Health read/write native code: `modules/sleeptune-healthkit/ios/SleepTuneHealthKitModule.swift`
- Health data normalization: `src/services/healthKitDataService.ts`
- Health sync store actions: `src/store/useAppStore.ts`
- Watch command transport: `modules/sleeptune-healthkit/ios/SleepTuneWatchBridgeModule.swift`
- Watch command reducer: `src/services/watchConnectivityProtocol.ts`
