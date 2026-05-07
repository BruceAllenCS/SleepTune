import ExpoModulesCore
import Foundation
import WatchConnectivity

public class SleepTuneWatchBridgeModule: Module {
  private let bridge = SleepTuneWatchBridge.shared

  public func definition() -> ModuleDefinition {
    Name("SleepTuneWatchBridge")

    AsyncFunction("isSupported") { () -> Bool in
      return WCSession.isSupported()
    }

    AsyncFunction("activate") { () -> Bool in
      return bridge.activate()
    }

    AsyncFunction("publishContext") { (context: [String: Any]) throws -> Void in
      try bridge.publishContext(context)
    }

    AsyncFunction("getPendingCommands") { () -> [[String: Any]] in
      return bridge.getPendingCommands()
    }

    AsyncFunction("clearCommand") { (id: String) -> Void in
      bridge.clearCommand(id: id)
    }
  }
}

private final class SleepTuneWatchBridge: NSObject, WCSessionDelegate {
  static let shared = SleepTuneWatchBridge()

  private var pendingCommands: [[String: Any]] = []
  private let queue = DispatchQueue(label: "com.sleeptune.watchbridge")

  func activate() -> Bool {
    guard WCSession.isSupported() else {
      return false
    }
    let session = WCSession.default
    if session.delegate == nil || !(session.delegate is SleepTuneWatchBridge) {
      session.delegate = self
    }
    if session.activationState != .activated {
      session.activate()
    }
    return true
  }

  func publishContext(_ context: [String: Any]) throws {
    guard activate(), WCSession.default.activationState == .activated else {
      return
    }
    try WCSession.default.updateApplicationContext(context)
  }

  func getPendingCommands() -> [[String: Any]] {
    return queue.sync { pendingCommands }
  }

  func clearCommand(id: String) {
    queue.sync {
      pendingCommands.removeAll { command in
        (command["id"] as? String) == id
      }
    }
  }

  func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {}

  func sessionDidBecomeInactive(_ session: WCSession) {}

  func sessionDidDeactivate(_ session: WCSession) {
    session.activate()
  }

  func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
    queue.sync {
      pendingCommands.append(message)
      if pendingCommands.count > 20 {
        pendingCommands.removeFirst(pendingCommands.count - 20)
      }
    }
  }
}
