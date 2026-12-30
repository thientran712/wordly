import SwiftUI

// Logic thuần chọn biến thể component Cozy (spec 2026-12-28 §3.4–3.5), bản Swift của
// web/src/lib/design/variants.js. Cùng bảng ca design/variant-cases.json với web.
// Màu trả về là khoá token (tokens.json) để test đối chiếu; view tra Cozy.Color.all.

enum CozyVariants {
    // MARK: MemoryBar
    // 5 vạch ≈ thang ôn [1,3,7,14,30,90] ngày: mỗi lần ôn đúng thêm một vạch.
    // Vừa quên (relearning) lùi 2 vạch để người học thấy từ đang "mờ" đi.
    static let memoryMax = 5

    static func memoryBars(_ reviewCount: Double?, state: String?) -> Int {
        let n: Int
        if let c = reviewCount, c.isFinite { n = Int(c.rounded(.down)) } else { n = 0 }
        let bars = min(memoryMax, max(0, n))
        return state == "relearning" ? max(0, bars - 2) : bars
    }

    // MARK: CefrTag
    // Màu theo mockup (A nâu nhạt, B1 trời, B2 oải hương, C bơ), chữ ink: chữ -600 trên nền -100
    // chỉ ~2,5:1, không đọc được ở cỡ 11.
    struct CefrTone: Equatable {
        let tone: String
        let bgKey: String
        let fgKey = "ink"
        let label: String?
        let name: String?
    }

    private static let cefr: [String: (tone: String, name: String)] = [
        "A1": ("sand", "Sơ cấp"), "A2": ("sand", "Sơ cấp"),
        "B1": ("sky", "Trung cấp"), "B2": ("lilac", "Trung cao"),
        "C1": ("butter", "Cao cấp"), "C2": ("butter", "Thành thạo"),
    ]

    static func cefrTone(_ level: String?) -> CefrTone {
        let key = (level ?? "").trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        guard let hit = cefr[key] else { return CefrTone(tone: "neutral", bgKey: "line", label: nil, name: nil) }
        return CefrTone(tone: hit.tone, bgKey: hit.tone, label: key, name: hit.name)
    }

    // MARK: ProgressBar
    /// Phần trăm 0–100, làm tròn 2 số lẻ. max ≤ 0 hoặc giá trị lạ → 0.
    static func progressPercent(_ value: Double, max: Double) -> Double {
        guard value.isFinite, max.isFinite, max > 0 else { return 0 }
        let pct = Swift.min(100, Swift.max(0, value / max * 100))
        return (pct * 100).rounded() / 100
    }
}

/// Màu nút. primary: nền leaf-600 + chữ trắng (chỉ đạt AA cho chữ lớn → cỡ ≥ 18 đậm).
enum CozyButtonTone: String, CaseIterable {
    case primary, sky, mint, lilac, butter, coral, white, ghost

    var bgKey: String? {
        switch self {
        case .primary: "leaf-600"
        case .white: "card"
        case .ghost: nil
        default: rawValue
        }
    }

    var fgKey: String {
        switch self {
        case .primary: "card"
        case .ghost: "leaf-700"
        default: "ink"
        }
    }

    var shadowKey: String? {
        switch self {
        case .primary: "leaf-700"
        case .white: "line-2"
        case .ghost: nil
        default: "\(rawValue)-600"
        }
    }
}

enum CozyButtonSize: String, CaseIterable {
    case md, lg

    var minHeight: CGFloat { self == .md ? 48 : 56 }
    var fontSize: CGFloat { self == .md ? 18 : 20 }
    var iconSize: CGFloat { self == .md ? 24 : 28 }
}

/// Chuyển động: mọi hoạt ảnh tắt khi bật Giảm chuyển động (accessibilityReduceMotion).
enum CozyMotion {
    static func animation(_ base: Animation, reduceMotion: Bool) -> Animation? {
        reduceMotion ? nil : base
    }

    /// Nút lún xuống đúng bằng bóng đặc khi nhấn; Giảm chuyển động thì đứng yên.
    static func pressOffset(pressed: Bool, reduceMotion: Bool) -> CGFloat {
        pressed && !reduceMotion ? Cozy.Shadow.buttonY : 0
    }
}

extension Cozy.Color {
    /// Tra màu theo khoá token; khoá lạ → line (trung tính), để view không bao giờ trống màu.
    static func token(_ key: String?) -> SwiftUI.Color {
        key.flatMap { all[$0] } ?? line
    }
}
