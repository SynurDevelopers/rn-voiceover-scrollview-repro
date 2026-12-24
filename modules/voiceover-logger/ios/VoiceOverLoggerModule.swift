import ExpoModulesCore
import os
import QuartzCore
import UIKit

private let voiceOverRecordEvent = "onVoiceOverRecord"
private let millisecondsPerSecond = 1000.0

func monotonicNowMs() -> Double {
  CACurrentMediaTime() * millisecondsPerSecond
}

public final class VoiceOverLoggerModule: Module {
  private let observersLock = NSLock()
  private var accessibilityObservers: [NSObjectProtocol] = []
  private let consoleLogger = Logger(
    subsystem: Bundle.main.bundleIdentifier ?? "VoiceOverLogger",
    category: "VoiceOver"
  )

  public func definition() -> ModuleDefinition {
    Name("VoiceOverLogger")

    Events(voiceOverRecordEvent)

    Constant("traitMasks") {
      AccessibilityTraitNames.hexMaskByName
    }

    Function("nowMs") {
      monotonicNowMs()
    }

    OnCreate {
      #if DEBUG
      ScrollViewProbes.shared.install()
      AccessibilityEventPostProbe.shared.install()
      #endif
    }

    OnStartObserving(voiceOverRecordEvent) {
      self.startObservingAccessibility()
      self.startForwardingScrollViewProbeRecords()
      self.startForwardingAccessibilityEventPostRecords()
    }

    OnStopObserving(voiceOverRecordEvent) {
      self.stopObservingAccessibility()
      ScrollViewProbes.shared.setRecordSink(nil)
      AccessibilityEventPostProbe.shared.setRecordSink(nil)
    }

    OnDestroy {
      self.stopObservingAccessibility()
      ScrollViewProbes.shared.setRecordSink(nil)
      AccessibilityEventPostProbe.shared.setRecordSink(nil)
    }
  }

  private func startForwardingScrollViewProbeRecords() {
    ScrollViewProbes.shared.setRecordSink { [weak self] record in
      self?.emit(record)
    }
    emit(ScrollViewProbes.shared.installRecord())
  }

  private func startForwardingAccessibilityEventPostRecords() {
    AccessibilityEventPostProbe.shared.setRecordSink { [weak self] record in
      self?.emit(record)
    }
    emit(AccessibilityEventPostProbe.shared.installRecord())
  }

  private func startObservingAccessibility() {
    observersLock.withLock {
      guard accessibilityObservers.isEmpty else {
        return
      }
      accessibilityObservers = [
        observeOnMainQueue(UIAccessibility.elementFocusedNotification) { [weak self] notification in
          self?.emit(Self.focusRecord(from: notification))
        },
        observeOnMainQueue(UIAccessibility.announcementDidFinishNotification) { [weak self] notification in
          self?.emit(Self.announcementRecord(from: notification))
        },
        observeOnMainQueue(UIAccessibility.voiceOverStatusDidChangeNotification) { [weak self] _ in
          self?.emit([
            "kind": "voiceOverStatus",
            "timestampMs": monotonicNowMs(),
            "isVoiceOverRunning": UIAccessibility.isVoiceOverRunning,
          ])
        },
      ]
    }
  }

  private func stopObservingAccessibility() {
    let removedObservers = observersLock.withLock {
      let observers = accessibilityObservers
      accessibilityObservers = []
      return observers
    }
    removedObservers.forEach(NotificationCenter.default.removeObserver)
  }

  private func observeOnMainQueue(
    _ name: Notification.Name,
    handler: @escaping (Notification) -> Void
  ) -> NSObjectProtocol {
    NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main, using: handler)
  }

  private func emit(_ record: [String: Any?]) {
    consoleLogger.log("\(Self.jsonLine(record), privacy: .public)")
    sendEvent(voiceOverRecordEvent, record)
  }

  private static func focusRecord(from notification: Notification) -> [String: Any?] {
    let userInfo = notification.userInfo
    let assistiveTechnology = userInfo?[UIAccessibility.assistiveTechnologyUserInfoKey]
    return [
      "kind": "focus",
      "timestampMs": monotonicNowMs(),
      "assistiveTechnology": (assistiveTechnology as? UIAccessibility.AssistiveTechnologyIdentifier)?.rawValue
        ?? assistiveTechnology as? String,
      "element": userInfo?[UIAccessibility.focusedElementUserInfoKey].map(FocusedElementInspector.describe),
    ]
  }

  private static func announcementRecord(from notification: Notification) -> [String: Any?] {
    let userInfo = notification.userInfo
    return [
      "kind": "announcement",
      "timestampMs": monotonicNowMs(),
      "announcement": userInfo?[UIAccessibility.announcementStringValueUserInfoKey] as? String,
      "wasSuccessful": (userInfo?[UIAccessibility.announcementWasSuccessfulUserInfoKey] as? Bool) ?? false,
    ]
  }

  private static func jsonLine(_ record: [String: Any?]) -> String {
    let compatible = jsonCompatible(record)
    guard
      JSONSerialization.isValidJSONObject(compatible),
      let data = try? JSONSerialization.data(withJSONObject: compatible, options: [.sortedKeys]),
      let line = String(data: data, encoding: .utf8)
    else {
      return String(describing: record)
    }
    return line
  }

  private static func jsonCompatible(_ value: Any?) -> Any {
    switch value {
    case .none:
      return NSNull()
    case let dictionary as [String: Any?]:
      return dictionary.mapValues(jsonCompatible)
    case let .some(wrapped):
      return wrapped
    }
  }
}
