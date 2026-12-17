import UIKit

private let probedScrollViewClassName = "RCTEnhancedScrollView"
private let probeAssociationKey = UnsafeRawPointer(UnsafeMutablePointer<UInt8>.allocate(capacity: 1))

final class ScrollViewProbes {
  static let shared = ScrollViewProbes()

  private let stateLock = NSLock()
  private var recordSink: VoiceOverRecordSink?
  private var isInstalled = false
  private let geometryBatcher = GeometryChangeBatcher()

  private init() {}

  func install() {
    let didInstall = VOLScrollViewWindowHook.install(onClassNamed: probedScrollViewClassName) { scrollView in
      self.probe(for: scrollView).scrollViewDidMoveToWindow()
    }
    stateLock.withLock { isInstalled = didInstall }
  }

  func setRecordSink(_ sink: VoiceOverRecordSink?) {
    stateLock.withLock { recordSink = sink }
  }

  func installRecord() -> [String: Any?] {
    [
      "kind": "scrollProbeInstall",
      "timestampMs": monotonicNowMs(),
      "hookedClassName": probedScrollViewClassName,
      "isInstalled": stateLock.withLock { isInstalled },
    ]
  }

  private func probe(for scrollView: UIScrollView) -> ScrollStatusProbe {
    if let probe = objc_getAssociatedObject(scrollView, probeAssociationKey) as? ScrollStatusProbe {
      return probe
    }
    let probe = ScrollStatusProbe(scrollView: scrollView, geometryBatcher: geometryBatcher) { record in
      self.emit(record)
    }
    objc_setAssociatedObject(scrollView, probeAssociationKey, probe, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
    return probe
  }

  private func emit(_ record: [String: Any?]) {
    let sink = stateLock.withLock { recordSink }
    sink?(record)
  }
}
