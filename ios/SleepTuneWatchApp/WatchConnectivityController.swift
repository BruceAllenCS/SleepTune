import Foundation
import WatchConnectivity

enum WatchPlaybackState: String {
  case idle = "IDLE"
  case playing = "PLAYING"
  case paused = "PAUSED"
  case stopped = "STOPPED"
}

final class WatchConnectivityController: NSObject, ObservableObject, WCSessionDelegate {
  @Published var recommendationTitle = "打开 iPhone 同步"
  @Published var playbackState: WatchPlaybackState = .idle
  @Published var elapsedSeconds = 0
  @Published var pendingFeedbackSessionId: String?

  override init() {
    super.init()
    if WCSession.isSupported() {
      WCSession.default.delegate = self
      WCSession.default.activate()
    }
  }

  var playbackLabel: String {
    switch playbackState {
    case .idle:
      return "等待开始"
    case .playing:
      return "播放中 \(elapsedSeconds / 60) 分钟"
    case .paused:
      return "已暂停"
    case .stopped:
      return "已停止"
    }
  }

  var primaryButtonTitle: String {
    playbackState == .playing ? "暂停" : playbackState == .paused ? "继续" : "开始"
  }

  func sendStartOrToggle() {
    if playbackState == .idle || playbackState == .stopped {
      sendCommand(type: "START_RECOMMENDED_SESSION")
    } else {
      sendCommand(type: "PAUSE_OR_RESUME")
    }
  }

  func sendStop() {
    sendCommand(type: "STOP_SESSION")
  }

  func sendFeedback(sleepEase: Int, recovery: Int, listenAgain: Int) {
    guard let sessionId = pendingFeedbackSessionId else { return }
    sendMessage([
      "id": UUID().uuidString,
      "type": "SUBMIT_FEEDBACK",
      "createdAt": isoFormatter.string(from: Date()),
      "sessionId": sessionId,
      "feedback": [
        "sleepEase": sleepEase,
        "morningRecovery": recovery,
        "listenAgain": listenAgain
      ]
    ])
  }

  private func sendCommand(type: String) {
    sendMessage([
      "id": UUID().uuidString,
      "type": type,
      "createdAt": isoFormatter.string(from: Date())
    ])
  }

  private func sendMessage(_ message: [String: Any]) {
    guard WCSession.default.activationState == .activated else { return }
    WCSession.default.sendMessage(message, replyHandler: nil, errorHandler: nil)
  }

  func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {}

  func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
    DispatchQueue.main.async {
      if let title = applicationContext["recommendationTitle"] as? String {
        self.recommendationTitle = title
      }
      if let state = applicationContext["playbackState"] as? String,
         let playback = WatchPlaybackState(rawValue: state) {
        self.playbackState = playback
      }
      if let elapsed = applicationContext["elapsedSeconds"] as? Int {
        self.elapsedSeconds = elapsed
      }
      self.pendingFeedbackSessionId = applicationContext["pendingFeedbackSessionId"] as? String
    }
  }
}

private let isoFormatter: ISO8601DateFormatter = {
  let formatter = ISO8601DateFormatter()
  formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
  return formatter
}()
