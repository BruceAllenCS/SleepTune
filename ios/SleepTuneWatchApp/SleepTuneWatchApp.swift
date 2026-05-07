import SwiftUI

@main
struct SleepTuneWatchApp: App {
  @StateObject private var connectivity = WatchConnectivityController()

  var body: some Scene {
    WindowGroup {
      WatchHomeView()
        .environmentObject(connectivity)
    }
  }
}
