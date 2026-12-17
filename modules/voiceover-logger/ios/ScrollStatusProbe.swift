import UIKit

typealias VoiceOverRecordSink = ([String: Any?]) -> Void

private let callerFrameLimit = 8

enum ScrollGeometryProperty: String, CaseIterable {
  case contentOffset
  case contentSize
  case bounds
  case contentInset
}

final class ScrollStatusProbe: NSObject, UIScrollViewAccessibilityDelegate {
  private weak var scrollView: UIScrollView?
  private let geometryBatcher: GeometryChangeBatcher
  private let emitRecord: VoiceOverRecordSink
  private var geometryObservations: [NSKeyValueObservation] = []
  private var changedGeometryProperties: Set<ScrollGeometryProperty> = []

  init(
    scrollView: UIScrollView,
    geometryBatcher: GeometryChangeBatcher,
    emitRecord: @escaping VoiceOverRecordSink
  ) {
    self.scrollView = scrollView
    self.geometryBatcher = geometryBatcher
    self.emitRecord = emitRecord
    super.init()
    // UIKit asks for scroll status through -delegate, which RCTEnhancedScrollView answers with its public
    // delegate only, so a delegate added with delegateSplitter.addDelegate: alone is never asked.
    // RCTEnhancedScrollView's setDelegate: adds the public delegate to its delegateSplitter too.
    if scrollView.delegate == nil {
      scrollView.delegate = self
    }
  }

  func scrollViewDidMoveToWindow() {
    guard let scrollView else {
      return
    }
    if scrollView.window == nil {
      flushGeometryChanges()
      stopObservingGeometry()
      emitWindowRecord(for: scrollView, event: "detach")
    } else {
      startObservingGeometry(of: scrollView)
      emitWindowRecord(for: scrollView, event: "attach")
    }
  }

  func accessibilityScrollStatus(for scrollView: UIScrollView) -> String? {
    emitRecord([
      "kind": "scrollStatusQuery",
      "timestampMs": monotonicNowMs(),
      "scrollView": ScrollViewSnapshot.identity(of: scrollView),
      "placement": ViewHierarchyInspector.placement(of: scrollView),
      "geometry": ScrollViewSnapshot.geometry(of: scrollView),
      "isVoiceOverFocusInside": ScrollViewSnapshot.isVoiceOverFocusInside(scrollView),
      "callerFrames": Self.callerFrames(),
    ])
    return nil
  }

  func flushGeometryChanges() {
    guard let scrollView, !changedGeometryProperties.isEmpty else {
      return
    }
    let changedProperties = ScrollGeometryProperty.allCases.filter(changedGeometryProperties.contains)
    changedGeometryProperties.removeAll()
    emitRecord([
      "kind": "scrollGeometry",
      "timestampMs": monotonicNowMs(),
      "scrollView": ScrollViewSnapshot.identity(of: scrollView),
      "changedProperties": changedProperties.map(\.rawValue),
      "geometry": ScrollViewSnapshot.geometry(of: scrollView),
    ])
  }

  private func emitWindowRecord(for scrollView: UIScrollView, event: String) {
    guard UIAccessibility.isVoiceOverRunning else {
      return
    }
    emitRecord([
      "kind": "scrollViewWindow",
      "timestampMs": monotonicNowMs(),
      "event": event,
      "scrollView": ScrollViewSnapshot.identity(of: scrollView),
      "placement": ViewHierarchyInspector.placement(of: scrollView),
      "geometry": ScrollViewSnapshot.geometry(of: scrollView),
      "isScrollStatusProbeInstalled": scrollView.delegate === self,
    ])
  }

  private func startObservingGeometry(of scrollView: UIScrollView) {
    guard geometryObservations.isEmpty else {
      return
    }
    geometryObservations = [
      observeGeometry(\.contentOffset, of: scrollView, as: .contentOffset),
      observeGeometry(\.contentSize, of: scrollView, as: .contentSize),
      observeGeometry(\.bounds, of: scrollView, as: .bounds),
      observeGeometry(\.contentInset, of: scrollView, as: .contentInset),
    ]
  }

  private func stopObservingGeometry() {
    geometryObservations.forEach { $0.invalidate() }
    geometryObservations = []
    changedGeometryProperties.removeAll()
  }

  private func observeGeometry<Value>(
    _ keyPath: KeyPath<UIScrollView, Value>,
    of scrollView: UIScrollView,
    as property: ScrollGeometryProperty
  ) -> NSKeyValueObservation {
    scrollView.observe(keyPath) { [weak self] _, _ in
      self?.noteGeometryChange(property)
    }
  }

  private func noteGeometryChange(_ property: ScrollGeometryProperty) {
    guard UIAccessibility.isVoiceOverRunning else {
      return
    }
    changedGeometryProperties.insert(property)
    geometryBatcher.enqueue(self)
  }

  private static func callerFrames() -> [String] {
    let probeTypeName = String(describing: ScrollStatusProbe.self)
    return Array(
      Thread.callStackSymbols
        .drop { $0.contains(probeTypeName) }
        .prefix(callerFrameLimit)
    )
  }
}
