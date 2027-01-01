import SwiftUI
import UIKit

/// Icon UI Cozy (Icons.xcassets, PDF vector lưới 48). Không có `label` → trang trí, VoiceOver bỏ qua.
/// Icon nét (template) nhuộm theo `foregroundStyle`; icon màu giữ màu gốc.
/// Luôn dùng view này, đừng `Image("k-…")` trực tiếp: xem CozyIconBitmap.
struct CozyIcon: View {
    let icon: WordlyIcon
    var size: CGFloat = 24
    var label: String?

    @ScaledMetric private var scale: CGFloat = 1
    @Environment(\.displayScale) private var displayScale

    var body: some View {
        let points = (size * scale).rounded()
        let image = Group {
            if let ui = CozyIconBitmap.image(icon, points: points, scale: displayScale) {
                Image(uiImage: ui).renderingMode(icon.isTemplate ? .template : .original)
            } else {
                Image(icon.rawValue).renderingMode(icon.isTemplate ? .template : .original).resizable()
            }
        }
        .frame(width: points, height: points)
        if let label {
            image.accessibilityElement().accessibilityLabel(label).accessibilityAddTraits(.isImage)
        } else {
            image.accessibilityHidden(true)
        }
    }
}

/// SwiftUI vẽ thẳng PDF vector của asset lên màn hình bị lem nét trắng (k-undo, k-wave trên
/// iOS 26 simulator, 30/12/2026), trong khi UIKit vẽ cùng PDF thì đúng. Nên vẽ bằng UIKit ra
/// bitmap đúng cỡ × độ phân giải màn hình (nét vẫn sắc), cache theo icon + cỡ + scale.
enum CozyIconBitmap {
    private static let cache = NSCache<NSString, UIImage>()

    static func image(_ icon: WordlyIcon, points: CGFloat, scale: CGFloat) -> UIImage? {
        let key = "\(icon.rawValue)@\(points)x\(scale)" as NSString
        if let hit = cache.object(forKey: key) { return hit }
        guard points > 0, let source = UIImage(named: icon.rawValue) else { return nil }
        let format = UIGraphicsImageRendererFormat()
        format.scale = scale
        format.opaque = false
        let size = CGSize(width: points, height: points)
        let drawn = UIGraphicsImageRenderer(size: size, format: format).image { _ in
            source.draw(in: CGRect(origin: .zero, size: size))
        }
        let out = drawn.withRenderingMode(icon.isTemplate ? .alwaysTemplate : .alwaysOriginal)
        cache.setObject(out, forKey: key)
        return out
    }
}
