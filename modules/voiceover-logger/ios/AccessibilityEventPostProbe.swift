import UIKit

private let focusEventType = "focus"
private let focusEventNotificationName = "LayoutChanged"

final class AccessibilityEventPostProbe {
  static let shared = AccessibilityEventPostProbe()

  private let stateLock = NSLock()
  private var recordSink: VoiceOverRecordSink?
  private var isInstalled = false

  private init() {}

  func install() {
    let didInstall = VOLAccessibilityEventHook.install { reactTag, eventType, componentView in
      self.emit(Self.postRecord(reactTag: reactTag, eventType: eventType, componentView: componentView))
    }
    stateLock.withLock { isInstalled = didInstall }
  }

  func setRecordSink(_ sink: VoiceOverRecordSink?) {
    stateLock.withLock { recordSink = sink }
  }

  func installRecord() -> [String: Any?] {
    [
      "kind": "accessibilityEventHookInstall",
      "timestampMs": monotonicNowMs(),
      "hookedMethod": VOLAccessibilityEventHook.hookedMethodDescription,
      "isInstalled": stateLock.withLock { isInstalled },
    ]
  }

  private func emit(_ record: [String: Any?]) {
    let sink = stateLock.withLock { recordSink }
    sink?(record)
  }

  private static func postRecord(reactTag: Int, eventType: String, componentView: UIView?) -> [String: Any?] {
    [
      "kind": "accessibilityEventPost",
      "timestampMs": monotonicNowMs(),
      "reactTag": reactTag,
      "eventType": eventType,
      "postedNotification": eventType == focusEventType ? focusEventNotificationName : nil,
      "view": componentView.map(describeTargetView),
    ]
  }

  private static func describeTargetView(_ view: UIView) -> [String: Any?] {
    ViewHierarchyInspector.placement(of: view).merging([
      "className": NSStringFromClass(type(of: view)),
      "testID": view.accessibilityIdentifier.flatMap { $0.isEmpty ? nil : $0 },
      "accessibilityLabel": view.accessibilityLabel,
      "enclosingScrollView": enclosingScrollView(of: view).map(describeScrollView),
    ]) { _, targetViewField in targetViewField }
  }

  private static func enclosingScrollView(of view: UIView) -> UIScrollView? {
    ViewHierarchyInspector.ancestors(of: view)
      .dropFirst()
      .lazy
      .compactMap { $0 as? UIScrollView }
      .first
  }

  private static func describeScrollView(_ scrollView: UIScrollView) -> [String: Any?] {
    ScrollViewSnapshot.identity(of: scrollView).merging([
      "className": NSStringFromClass(type(of: scrollView)),
    ]) { _, scrollViewField in scrollViewField }
  }
}
