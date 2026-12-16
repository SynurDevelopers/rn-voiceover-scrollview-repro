import UIKit

enum RecordGeometry {
  static func point(_ point: CGPoint) -> [String: Any?] {
    ["x": Double(point.x), "y": Double(point.y)]
  }

  static func size(_ size: CGSize) -> [String: Any?] {
    ["width": Double(size.width), "height": Double(size.height)]
  }

  static func rect(_ rect: CGRect) -> [String: Any?] {
    point(rect.origin).merging(size(rect.size)) { _, sizeField in sizeField }
  }

  static func insets(_ insets: UIEdgeInsets) -> [String: Any?] {
    [
      "top": Double(insets.top),
      "left": Double(insets.left),
      "bottom": Double(insets.bottom),
      "right": Double(insets.right),
    ]
  }
}
