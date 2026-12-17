import UIKit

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
      "frame": accessibleObject.map { RecordGeometry.rect($0.accessibilityFrame) },
      "hostView": ViewHierarchyInspector.hostView(of: element).map(describeHostView),
    ]
  }

  private static func className(of element: Any) -> String {
    guard let object = element as? NSObject else {
      return String(describing: type(of: element))
    }
    return NSStringFromClass(type(of: object))
  }

  private static func describeHostView(_ view: UIView) -> [String: Any?] {
    let ancestors = ViewHierarchyInspector.ancestors(of: view)
    return ViewHierarchyInspector.placement(of: view).merging([
      "className": NSStringFromClass(type(of: view)),
      "effectiveAlpha": Double(ancestors.reduce(CGFloat(1)) { $0 * $1.alpha }),
      "keyboardFocusWrapperClass": nearestKeyboardFocusLibraryClass(in: ancestors),
    ]) { _, hostViewField in hostViewField }
  }

  private static func nearestKeyboardFocusLibraryClass(in ancestors: [UIView]) -> String? {
    ancestors
      .lazy
      .map { NSStringFromClass(type(of: $0)) }
      .first { $0.hasPrefix(keyboardFocusLibraryClassPrefix) }
  }
}
