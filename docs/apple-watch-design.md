# SleepTune Apple Watch Design

## MVP Watch Scope

The Watch app is a companion controller for the iPhone app. It is not a standalone audio player in this phase.

Implemented flows:

- See the current iPhone recommendation title.
- Start the recommended SleepTune session on iPhone.
- Pause or resume the active iPhone session.
- Stop the active iPhone session.
- Submit the three-question feedback when the iPhone app has a pending session.

## Watch Screens

### Home

Content:

- App title: `SleepTune`
- Recommendation label: `今晚推荐`
- Current recommendation title from iPhone application context.
- Playback state and elapsed minutes.
- Primary button:
  - `开始` when idle
  - `暂停` when playing
  - `继续` when paused
- Secondary `停止` button.
- `昨晚反馈` navigation link when there is a pending feedback session.

### Feedback

Three compact pickers:

- 入睡: 很快 / 还可以 / 困难 / 很难
- 醒来: 不错 / 一般 / 有点累 / 疲惫
- 类似: 想 / 可以 / 不想

Submit sends a `SUBMIT_FEEDBACK` command to the iPhone app.

## Protocol

Watch to iPhone commands:

- `START_RECOMMENDED_SESSION`
- `PAUSE_OR_RESUME`
- `STOP_SESSION`
- `SUBMIT_FEEDBACK`

iPhone to Watch application context:

- `recommendationTitle`
- `playbackState`: `IDLE`, `PLAYING`, `PAUSED`, `STOPPED`
- `elapsedSeconds`
- `pendingFeedbackSessionId`

The reducer in `src/services/watchConnectivityProtocol.ts` keeps command handling deterministic and ignores duplicate command ids.

## Production Notes

- Test on a paired physical Apple Watch before TestFlight.
- Add full watch icon assets before App Store submission.
- Keep all copy non-medical: the Watch app controls relaxation playback and subjective feedback only.
