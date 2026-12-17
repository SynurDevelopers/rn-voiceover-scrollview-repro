import QuartzCore

final class GeometryChangeBatcher: NSObject {
  private var pendingProbes: [ObjectIdentifier: ScrollStatusProbe] = [:]
  private lazy var displayLink: CADisplayLink = {
    let link = CADisplayLink(target: self, selector: #selector(flushPendingProbes))
    link.isPaused = true
    link.add(to: .main, forMode: .common)
    return link
  }()

  func enqueue(_ probe: ScrollStatusProbe) {
    pendingProbes[ObjectIdentifier(probe)] = probe
    displayLink.isPaused = false
  }

  @objc private func flushPendingProbes() {
    let probes = Array(pendingProbes.values)
    pendingProbes.removeAll()
    displayLink.isPaused = true
    probes.forEach { $0.flushGeometryChanges() }
  }
}
