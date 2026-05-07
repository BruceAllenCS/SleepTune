import SwiftUI

struct WatchHomeView: View {
  @EnvironmentObject private var connectivity: WatchConnectivityController

  var body: some View {
    NavigationStack {
      VStack(spacing: 10) {
        Text("今晚推荐")
          .font(.caption)
          .foregroundStyle(.secondary)

        Text(connectivity.recommendationTitle)
          .font(.headline)
          .multilineTextAlignment(.center)

        Text(connectivity.playbackLabel)
          .font(.caption2)
          .foregroundStyle(.secondary)

        Button(connectivity.primaryButtonTitle) {
          connectivity.sendStartOrToggle()
        }
        .buttonStyle(.borderedProminent)

        Button("停止") {
          connectivity.sendStop()
        }
        .disabled(connectivity.playbackState == .idle)

        if connectivity.pendingFeedbackSessionId != nil {
          NavigationLink("昨晚反馈") {
            WatchFeedbackView()
              .environmentObject(connectivity)
          }
        }
      }
      .padding(.horizontal, 6)
      .navigationTitle("SleepTune")
    }
  }
}

struct WatchFeedbackView: View {
  @EnvironmentObject private var connectivity: WatchConnectivityController
  @State private var sleepEase = 3
  @State private var recovery = 3
  @State private var listenAgain = 2

  var body: some View {
    List {
      Picker("入睡", selection: $sleepEase) {
        Text("很快").tag(4)
        Text("还可以").tag(3)
        Text("困难").tag(2)
        Text("很难").tag(1)
      }
      Picker("醒来", selection: $recovery) {
        Text("不错").tag(4)
        Text("一般").tag(3)
        Text("有点累").tag(2)
        Text("疲惫").tag(1)
      }
      Picker("类似", selection: $listenAgain) {
        Text("想").tag(3)
        Text("可以").tag(2)
        Text("不想").tag(1)
      }
      Button("提交") {
        connectivity.sendFeedback(sleepEase: sleepEase, recovery: recovery, listenAgain: listenAgain)
      }
      .buttonStyle(.borderedProminent)
    }
    .navigationTitle("反馈")
  }
}
