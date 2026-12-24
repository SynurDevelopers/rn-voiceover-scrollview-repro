import UIKit

private let maximumContainerHops = 12

enum ViewHierarchyInspector {
  static func hostView(of element: Any) -> UIView? {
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

  static func ancestors(of view: UIView) -> [UIView] {
    Array(sequence(first: view) { $0.superview })
  }

  static func placement(of view: UIView) -> [String: Any?] {
    let owningViewController = owningViewController(of: view)
    return [
      "isInWindow": view.window != nil,
      "isHidden": ancestors(of: view).contains { $0.isHidden },
      "viewControllerClass": owningViewController.map { NSStringFromClass(type(of: $0)) },
      "isViewControllerVisible": owningViewController.map(isVisibleInHierarchy),
    ]
  }

  private static func owningViewController(of view: UIView) -> UIViewController? {
    sequence(first: view as UIResponder) { $0.next }
      .lazy
      .compactMap { $0 as? UIViewController }
      .first
  }

  private static func isVisibleInHierarchy(_ viewController: UIViewController) -> Bool {
    viewController.viewIfLoaded?.window != nil
      && !viewController.isMovingFromParent
      && !viewController.isBeingDismissed
  }
}
