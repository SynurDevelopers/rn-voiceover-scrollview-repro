import UIKit

private let reactNativeIdentifierKey = "nativeId"

enum ScrollViewSnapshot {
  static func identity(of scrollView: UIScrollView) -> [String: Any?] {
    let identifiedAncestor = ViewHierarchyInspector.ancestors(of: scrollView)
      .enumerated()
      .lazy
      .map { depth, view in (depth: depth, testID: testID(of: view), nativeID: nativeID(of: view)) }
      .first { $0.testID != nil || $0.nativeID != nil }
    return [
      "testID": identifiedAncestor?.testID,
      "nativeID": identifiedAncestor?.nativeID,
      "identifierDepth": identifiedAncestor?.depth,
    ]
  }

  static func geometry(of scrollView: UIScrollView) -> [String: Any?] {
    [
      "contentOffset": RecordGeometry.point(scrollView.contentOffset),
      "contentSize": RecordGeometry.size(scrollView.contentSize),
      "bounds": RecordGeometry.rect(scrollView.bounds),
      "contentInset": RecordGeometry.insets(scrollView.contentInset),
      "adjustedContentInset": RecordGeometry.insets(scrollView.adjustedContentInset),
      "contentInsetAdjustmentBehavior": name(of: scrollView.contentInsetAdjustmentBehavior),
    ]
  }

  static func isVoiceOverFocusInside(_ scrollView: UIScrollView) -> Bool {
    guard
      let focusedElement = UIAccessibility.focusedElement(using: .notificationVoiceOver),
      let focusedView = ViewHierarchyInspector.hostView(of: focusedElement)
    else {
      return false
    }
    return focusedView.isDescendant(of: scrollView)
  }

  private static func testID(of view: UIView) -> String? {
    view.accessibilityIdentifier.flatMap { $0.isEmpty ? nil : $0 }
  }

  private static func nativeID(of view: UIView) -> String? {
    guard view.responds(to: NSSelectorFromString(reactNativeIdentifierKey)) else {
      return nil
    }
    return (view.value(forKey: reactNativeIdentifierKey) as? String).flatMap { $0.isEmpty ? nil : $0 }
  }

  private static func name(of behavior: UIScrollView.ContentInsetAdjustmentBehavior) -> String {
    switch behavior {
    case .automatic:
      return "automatic"
    case .scrollableAxes:
      return "scrollableAxes"
    case .never:
      return "never"
    case .always:
      return "always"
    @unknown default:
      return "unknown(\(behavior.rawValue))"
    }
  }
}
