import ExpoModulesCore
import Foundation
import HealthKit

public class SleepTuneHealthKitModule: Module {
  private let healthStore = HKHealthStore()

  public func definition() -> ModuleDefinition {
    Name("SleepTuneHealthKit")

    AsyncFunction("isAvailable") { () -> Bool in
      return HKHealthStore.isHealthDataAvailable()
    }

    AsyncFunction("requestAuthorization") { () async throws -> [String: String] in
      try await requestHealthAuthorization()
      return ["permissionState": "AUTHORIZED"]
    }

    AsyncFunction("getAuthorizationSummary") { () -> [String: String] in
      guard HKHealthStore.isHealthDataAvailable() else {
        return ["permissionState": "UNAVAILABLE"]
      }
      guard let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) else {
        return ["permissionState": "UNAVAILABLE"]
      }
      let status = healthStore.authorizationStatus(for: sleepType)
      switch status {
      case .sharingAuthorized:
        return ["permissionState": "AUTHORIZED"]
      case .sharingDenied:
        return ["permissionState": "DENIED"]
      case .notDetermined:
        return ["permissionState": "NOT_DETERMINED"]
      @unknown default:
        return ["permissionState": "NOT_DETERMINED"]
      }
    }

    AsyncFunction("getSleepSamples") { (startIso: String, endIso: String) async throws -> [[String: String]] in
      let startDate = try parseIsoDate(startIso)
      let endDate = try parseIsoDate(endIso)
      return try await fetchSleepSamples(startDate: startDate, endDate: endDate)
    }

    AsyncFunction("saveMindfulSession") { (startIso: String, endIso: String, sessionId: String) async throws -> Void in
      let startDate = try parseIsoDate(startIso)
      let endDate = try parseIsoDate(endIso)
      try await saveMindfulSession(startDate: startDate, endDate: endDate, sessionId: sessionId)
    }
  }

  private func requestHealthAuthorization() async throws {
    guard HKHealthStore.isHealthDataAvailable() else {
      throw HealthKitError.unavailable
    }
    guard
      let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis),
      let mindfulType = HKObjectType.categoryType(forIdentifier: .mindfulSession)
    else {
      throw HealthKitError.unavailable
    }

    try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
      healthStore.requestAuthorization(toShare: [mindfulType], read: [sleepType]) { success, error in
        if let error {
          continuation.resume(throwing: error)
        } else if success {
          continuation.resume()
        } else {
          continuation.resume(throwing: HealthKitError.authorizationDenied)
        }
      }
    }
  }

  private func fetchSleepSamples(startDate: Date, endDate: Date) async throws -> [[String: String]] {
    guard let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) else {
      throw HealthKitError.unavailable
    }
    let predicate = HKQuery.predicateForSamples(withStart: startDate, end: endDate, options: .strictEndDate)
    let descriptor = NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)

    return try await withCheckedThrowingContinuation { continuation in
      let query = HKSampleQuery(sampleType: sleepType, predicate: predicate, limit: HKObjectQueryNoLimit, sortDescriptors: [descriptor]) { _, samples, error in
        if let error {
          continuation.resume(throwing: error)
          return
        }

        let mapped = (samples as? [HKCategorySample] ?? []).map { sample in
          [
            "id": sample.uuid.uuidString,
            "source": sample.sourceRevision.source.name,
            "startDate": isoFormatter.string(from: sample.startDate),
            "endDate": isoFormatter.string(from: sample.endDate),
            "value": mapSleepValue(sample.value),
            "createdAt": isoFormatter.string(from: Date())
          ]
        }
        continuation.resume(returning: mapped)
      }
      healthStore.execute(query)
    }
  }

  private func saveMindfulSession(startDate: Date, endDate: Date, sessionId: String) async throws {
    guard let mindfulType = HKObjectType.categoryType(forIdentifier: .mindfulSession) else {
      throw HealthKitError.unavailable
    }
    guard endDate > startDate else {
      throw HealthKitError.invalidDateRange
    }

    let sample = HKCategorySample(
      type: mindfulType,
      value: 0,
      start: startDate,
      end: endDate,
      metadata: ["SleepTuneSessionId": sessionId]
    )

    try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
      healthStore.save(sample) { success, error in
        if let error {
          continuation.resume(throwing: error)
        } else if success {
          continuation.resume()
        } else {
          continuation.resume(throwing: HealthKitError.authorizationDenied)
        }
      }
    }
  }

  private func parseIsoDate(_ iso: String) throws -> Date {
    guard let date = parseIsoString(iso) else {
      throw HealthKitError.invalidDate
    }
    return date
  }
}

private let isoFormatter: ISO8601DateFormatter = {
  let formatter = ISO8601DateFormatter()
  formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
  return formatter
}()

private let isoFormatterWithoutFractionalSeconds: ISO8601DateFormatter = {
  let formatter = ISO8601DateFormatter()
  formatter.formatOptions = [.withInternetDateTime]
  return formatter
}()

private func parseIsoString(_ iso: String) -> Date? {
  return isoFormatter.date(from: iso) ?? isoFormatterWithoutFractionalSeconds.date(from: iso)
}

private func mapSleepValue(_ value: Int) -> String {
  if #available(iOS 16.0, *) {
    switch value {
    case HKCategoryValueSleepAnalysis.inBed.rawValue:
      return "IN_BED"
    case HKCategoryValueSleepAnalysis.asleepUnspecified.rawValue:
      return "ASLEEP"
    case HKCategoryValueSleepAnalysis.asleepCore.rawValue:
      return "ASLEEP_CORE"
    case HKCategoryValueSleepAnalysis.asleepDeep.rawValue:
      return "ASLEEP_DEEP"
    case HKCategoryValueSleepAnalysis.asleepREM.rawValue:
      return "ASLEEP_REM"
    case HKCategoryValueSleepAnalysis.awake.rawValue:
      return "AWAKE"
    default:
      return "UNKNOWN"
    }
  }

  switch value {
  case HKCategoryValueSleepAnalysis.inBed.rawValue:
    return "IN_BED"
  case HKCategoryValueSleepAnalysis.asleep.rawValue:
    return "ASLEEP"
  default:
    return "UNKNOWN"
  }
}

private enum HealthKitError: Error {
  case unavailable
  case authorizationDenied
  case invalidDate
  case invalidDateRange
}
