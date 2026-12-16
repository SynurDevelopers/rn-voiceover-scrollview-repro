import UIKit

private let maximumContainerHops = 12
private let keyboardFocusLibraryClassPrefix = "RNCEKV"

enum AccessibilityTraitNames {
  static var hexMaskByName: [String: String] {
    var masks: [String: UIAccessibilityTraits] = [
      "button": .button,
      "link": .link,
      "image": .image,
      "selected": .selected,
      "playsSound": .playsSound,
      "keyboardKey": .keyboardKey,
      "staticText": .staticText,
      "summaryElement": .summaryElement,
      "notEnabled": .notEnabled,
      "updatesFrequently": .updatesFrequently,
      "searchField": .searchField,
      "startsMediaSession": .startsMediaSession,
      "adjustable": .adjustable,
      "allowsDirectInteraction": .allowsDirectInteraction,
      "causesPageTurn": .causesPageTurn,
      "tabBar": .tabBar,
      "header": .header,
    ]
    if #available(iOS 17.0, *) {
      masks["supportsZoom"] = .supportsZoom
      masks["toggleButton"] = .toggleButton
    }
    return masks.mapValues { String($0.rawValue, radix: 16) }
  }
}

enum FocusedElementInspector {
  static func describe(_ element: Any) -> [String: Any?] {
    let accessibleObject = element as? NSObject
    return [
      "className": className(of: element),
      "label": accessibleObject?.accessibilityLabel,
      "value": accessibleObject?.accessibilityValue,
      "hint": accessibleObject?.accessibilityHint,
      "traitsHex": String(accessibleObject?.accessibilityTraits.rawValue ?? 0, radix: 16),
      "identifier": (element as? UIAccessibilityIdentification)?.accessibilityIdentifier,
      "frame": accessibleObject.map { screenFrame($0.accessibilityFrame) },
      "hostView": hostView(of: element).map(describeHostView),
    ]
  }

  private static func className(of element: Any) -> String {
    guard let object = element as? NSObject else {
      return String(describing: type(of: element))
    }
    return NSStringFromClass(type(of: object))
  }

  private static func screenFrame(_ frame: CGRect) -> [String: Any?] {
    [
      "x": Double(frame.origin.x),
      "y": Double(frame.origin.y),
      "width": Double(frame.size.width),
      "height": Double(frame.size.height),
    ]
  }

  private static func hostView(of element: Any) -> UIView? {
    var candidate: Any? = element
    for _ in 0..<maximumContainerHops {
      if let view = candidate as? UIView {
        return view
      }
      guard let accessibilityElement = candidate as? UIAccessibilityElement else {
        return nil
      }
      candidate = accessibilityElement.accessibilityContainer
    }
    return nil
  }

  private static func describeHostView(_ view: UIView) -> [String: Any?] {
    let ancestors = Array(sequence(first: view) { $0.superview })
    let owningViewController = sequence(first: view as UIResponder) { $0.next }
      .lazy
      .compactMap { $0 as? UIViewController }
      .first
    return [
      "className": NSStringFromClass(type(of: view)),
      "isInWindow": view.window != nil,
      "isHidden": ancestors.contains { $0.isHidden },
      "effectiveAlpha": Double(ancestors.reduce(CGFloat(1)) { $0 * $1.alpha }),
      "viewControllerClass": owningViewController.map { NSStringFromClass(type(of: $0)) },
      "isViewControllerVisible": owningViewController.map(isVisibleInHierarchy),
      "keyboardFocusWrapperClass": nearestKeyboardFocusLibraryClass(in: ancestors),
    ]
  }

  private static func nearestKeyboardFocusLibraryClass(in ancestors: [UIView]) -> String? {
    ancestors
      .lazy
      .map { NSStringFromClass(type(of: $0)) }
      .first { $0.hasPrefix(keyboardFocusLibraryClassPrefix) }
  }

  private static func isVisibleInHierarchy(_ viewController: UIViewController) -> Bool {
    viewController.viewIfLoaded?.window != nil
      && !viewController.isMovingFromParent
      && !viewController.isBeingDismissed
  }
}
