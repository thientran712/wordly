import SwiftUI

/// Nhãn trình độ CEFR: nền theo bậc, chữ ink. Mức lạ → không hiện gì.
struct CefrTag: View {
    let level: String?
    var showName = false

    var body: some View {
        let t = CozyVariants.cefrTone(level)
        if let label = t.label {
            HStack(spacing: 3) {
                Text(label)
                if showName, let name = t.name { Text("· \(name)").fontWeight(.bold) }
            }
            .font(.cozy("nunito", weight: 800, size: 11, relativeTo: .caption2))
            .foregroundStyle(Cozy.Color.token(t.fgKey))
            .padding(.horizontal, 7)
            .padding(.vertical, 1)
            .background(RoundedRectangle(cornerRadius: 8, style: .continuous).fill(Cozy.Color.token(t.bgKey)))
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Trình độ \(label)\(t.name.map { ", \($0)" } ?? "")")
        }
    }
}

/// Thanh tiến độ bo tròn.
struct CozyProgressBar: View {
    let value: Double
    let max: Double
    var label: String
    var toneKey = "leaf"
    var height: CGFloat = 10

    var body: some View {
        let pct = CozyVariants.progressPercent(value, max: max)
        Capsule()
            .fill(Cozy.Color.line)
            .frame(height: height)
            .overlay(alignment: .leading) {
                GeometryReader { geo in
                    Capsule().fill(Cozy.Color.token(toneKey)).frame(width: geo.size.width * pct / 100)
                }
            }
            .clipShape(Capsule())
            .accessibilityElement()
            .accessibilityLabel(label)
            .accessibilityValue("\(Int(pct.rounded())) phần trăm")
    }
}

/// Độ nhớ 5 vạch; đang học lại (vừa quên) vạch màu san hô.
struct MemoryBar: View {
    let reviewCount: Double?
    let state: String?

    var body: some View {
        let n = CozyVariants.memoryBars(reviewCount, state: state)
        HStack(spacing: 2.5) {
            ForEach(0..<CozyVariants.memoryMax, id: \.self) { i in
                Capsule()
                    .fill(i < n ? (state == "relearning" ? Cozy.Color.coral : Cozy.Color.leaf) : Cozy.Color.line2)
                    .frame(width: 14, height: 5)
            }
        }
        .accessibilityElement()
        .accessibilityLabel("Độ nhớ \(n)/\(CozyVariants.memoryMax)")
    }
}
