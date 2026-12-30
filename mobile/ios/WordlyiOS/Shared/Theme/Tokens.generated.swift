// SINH TỰ ĐỘNG từ design/tokens.json bởi web/scripts/gen-tokens.mjs. Đừng sửa tay.
// UI Cozy Journey (spec 2026-12-28 §3). Tiền tố Cozy: chạy song song WordlyColors cũ tới Phase 2.

import SwiftUI

enum Cozy {
    enum Color {
        static let bg = SwiftUI.Color(.sRGB, red: 247 / 255, green: 250 / 255, blue: 238 / 255, opacity: 1)
        static let card = SwiftUI.Color(.sRGB, red: 255 / 255, green: 255 / 255, blue: 255 / 255, opacity: 1)
        static let ink = SwiftUI.Color(.sRGB, red: 74 / 255, green: 58 / 255, blue: 53 / 255, opacity: 1)
        static let inkSoft = SwiftUI.Color(.sRGB, red: 127 / 255, green: 110 / 255, blue: 103 / 255, opacity: 1)
        static let inkGhost = SwiftUI.Color(.sRGB, red: 191 / 255, green: 175 / 255, blue: 166 / 255, opacity: 1)
        static let line = SwiftUI.Color(.sRGB, red: 231 / 255, green: 238 / 255, blue: 218 / 255, opacity: 1)
        static let line2 = SwiftUI.Color(.sRGB, red: 217 / 255, green: 228 / 255, blue: 200 / 255, opacity: 1)
        static let stroke = SwiftUI.Color(.sRGB, red: 90 / 255, green: 64 / 255, blue: 56 / 255, opacity: 1)
        static let leaf = SwiftUI.Color(.sRGB, red: 123 / 255, green: 201 / 255, blue: 80 / 255, opacity: 1)
        static let leaf600 = SwiftUI.Color(.sRGB, red: 78 / 255, green: 158 / 255, blue: 50 / 255, opacity: 1)
        static let leaf700 = SwiftUI.Color(.sRGB, red: 62 / 255, green: 130 / 255, blue: 39 / 255, opacity: 1)
        static let leaf100 = SwiftUI.Color(.sRGB, red: 228 / 255, green: 245 / 255, blue: 214 / 255, opacity: 1)
        static let honey = SwiftUI.Color(.sRGB, red: 242 / 255, green: 169 / 255, blue: 59 / 255, opacity: 1)
        static let coral = SwiftUI.Color(.sRGB, red: 255 / 255, green: 159 / 255, blue: 128 / 255, opacity: 1)
        static let coral600 = SwiftUI.Color(.sRGB, red: 232 / 255, green: 121 / 255, blue: 90 / 255, opacity: 1)
        static let coral100 = SwiftUI.Color(.sRGB, red: 255 / 255, green: 231 / 255, blue: 220 / 255, opacity: 1)
        static let mint = SwiftUI.Color(.sRGB, red: 95 / 255, green: 203 / 255, blue: 154 / 255, opacity: 1)
        static let mint600 = SwiftUI.Color(.sRGB, red: 54 / 255, green: 168 / 255, blue: 119 / 255, opacity: 1)
        static let mint100 = SwiftUI.Color(.sRGB, red: 224 / 255, green: 246 / 255, blue: 234 / 255, opacity: 1)
        static let sky = SwiftUI.Color(.sRGB, red: 142 / 255, green: 197 / 255, blue: 255 / 255, opacity: 1)
        static let sky600 = SwiftUI.Color(.sRGB, red: 90 / 255, green: 159 / 255, blue: 232 / 255, opacity: 1)
        static let sky100 = SwiftUI.Color(.sRGB, red: 230 / 255, green: 242 / 255, blue: 255 / 255, opacity: 1)
        static let butter = SwiftUI.Color(.sRGB, red: 255 / 255, green: 214 / 255, blue: 107 / 255, opacity: 1)
        static let butter600 = SwiftUI.Color(.sRGB, red: 232 / 255, green: 181 / 255, blue: 58 / 255, opacity: 1)
        static let butter100 = SwiftUI.Color(.sRGB, red: 255 / 255, green: 243 / 255, blue: 204 / 255, opacity: 1)
        static let lilac = SwiftUI.Color(.sRGB, red: 201 / 255, green: 180 / 255, blue: 255 / 255, opacity: 1)
        static let lilac600 = SwiftUI.Color(.sRGB, red: 159 / 255, green: 133 / 255, blue: 235 / 255, opacity: 1)
        static let lilac100 = SwiftUI.Color(.sRGB, red: 241 / 255, green: 235 / 255, blue: 255 / 255, opacity: 1)
        static let rose = SwiftUI.Color(.sRGB, red: 255 / 255, green: 180 / 255, blue: 194 / 255, opacity: 1)
        static let sand = SwiftUI.Color(.sRGB, red: 239 / 255, green: 231 / 255, blue: 224 / 255, opacity: 1)

        /// Theo khoá tokens.json, cho test và màn xem thử duyệt hết màu.
        static let all: [String: SwiftUI.Color] = [
            "bg": bg,
            "card": card,
            "ink": ink,
            "ink-soft": inkSoft,
            "ink-ghost": inkGhost,
            "line": line,
            "line-2": line2,
            "stroke": stroke,
            "leaf": leaf,
            "leaf-600": leaf600,
            "leaf-700": leaf700,
            "leaf-100": leaf100,
            "honey": honey,
            "coral": coral,
            "coral-600": coral600,
            "coral-100": coral100,
            "mint": mint,
            "mint-600": mint600,
            "mint-100": mint100,
            "sky": sky,
            "sky-600": sky600,
            "sky-100": sky100,
            "butter": butter,
            "butter-600": butter600,
            "butter-100": butter100,
            "lilac": lilac,
            "lilac-600": lilac600,
            "lilac-100": lilac100,
            "rose": rose,
            "sand": sand,
        ]
    }

    /// Mã hex gốc, để test đối chiếu với design/tokens.json.
    enum ColorHex {
        static let bg = "#F7FAEE"
        static let card = "#FFFFFF"
        static let ink = "#4A3A35"
        static let inkSoft = "#7F6E67"
        static let inkGhost = "#BFAFA6"
        static let line = "#E7EEDA"
        static let line2 = "#D9E4C8"
        static let stroke = "#5A4038"
        static let leaf = "#7BC950"
        static let leaf600 = "#4E9E32"
        static let leaf700 = "#3E8227"
        static let leaf100 = "#E4F5D6"
        static let honey = "#F2A93B"
        static let coral = "#FF9F80"
        static let coral600 = "#E8795A"
        static let coral100 = "#FFE7DC"
        static let mint = "#5FCB9A"
        static let mint600 = "#36A877"
        static let mint100 = "#E0F6EA"
        static let sky = "#8EC5FF"
        static let sky600 = "#5A9FE8"
        static let sky100 = "#E6F2FF"
        static let butter = "#FFD66B"
        static let butter600 = "#E8B53A"
        static let butter100 = "#FFF3CC"
        static let lilac = "#C9B4FF"
        static let lilac600 = "#9F85EB"
        static let lilac100 = "#F1EBFF"
        static let rose = "#FFB4C2"
        static let sand = "#EFE7E0"

        static let all: [String: String] = [
            "bg": "#F7FAEE",
            "card": "#FFFFFF",
            "ink": "#4A3A35",
            "ink-soft": "#7F6E67",
            "ink-ghost": "#BFAFA6",
            "line": "#E7EEDA",
            "line-2": "#D9E4C8",
            "stroke": "#5A4038",
            "leaf": "#7BC950",
            "leaf-600": "#4E9E32",
            "leaf-700": "#3E8227",
            "leaf-100": "#E4F5D6",
            "honey": "#F2A93B",
            "coral": "#FF9F80",
            "coral-600": "#E8795A",
            "coral-100": "#FFE7DC",
            "mint": "#5FCB9A",
            "mint-600": "#36A877",
            "mint-100": "#E0F6EA",
            "sky": "#8EC5FF",
            "sky-600": "#5A9FE8",
            "sky-100": "#E6F2FF",
            "butter": "#FFD66B",
            "butter-600": "#E8B53A",
            "butter-100": "#FFF3CC",
            "lilac": "#C9B4FF",
            "lilac-600": "#9F85EB",
            "lilac-100": "#F1EBFF",
            "rose": "#FFB4C2",
            "sand": "#EFE7E0",
        ]
    }

    enum Radius {
        static let sm: CGFloat = 14
        static let md: CGFloat = 18
        static let lg: CGFloat = 24
        static let xl: CGFloat = 28
        static let pill: CGFloat = 999
    }

    enum Space {
        static let s1: CGFloat = 4
        static let s2: CGFloat = 8
        static let s3: CGFloat = 12
        static let s4: CGFloat = 16
        static let s5: CGFloat = 20
        static let s6: CGFloat = 24
        static let screen: CGFloat = 16
    }

    /// Bóng đặc: lệch xuống y điểm, không nhoè.
    enum Shadow {
        static let chipY: CGFloat = 3
        static let chipColor = Color.line2
        static let cardY: CGFloat = 5
        static let cardColor = Color.line2
        static let buttonY: CGFloat = 5
        static let buttonColor = Color.leaf700
    }

    struct TextStyle {
        let font: String
        let weight: Int
        let size: CGFloat
        let lineHeight: CGFloat
        let letterSpacing: CGFloat
        let uppercase: Bool
    }

    enum Typography {
        static let display = TextStyle(font: "baloo", weight: 800, size: 38, lineHeight: 59, letterSpacing: 0, uppercase: false)
        static let title1 = TextStyle(font: "baloo", weight: 800, size: 28, lineHeight: 44, letterSpacing: 0, uppercase: false)
        static let title2 = TextStyle(font: "baloo", weight: 800, size: 20, lineHeight: 31, letterSpacing: 0, uppercase: false)
        static let title3 = TextStyle(font: "baloo", weight: 800, size: 17, lineHeight: 27, letterSpacing: 0, uppercase: false)
        static let body = TextStyle(font: "nunito", weight: 800, size: 15, lineHeight: 21, letterSpacing: 0, uppercase: false)
        static let bodySoft = TextStyle(font: "nunito", weight: 700, size: 13, lineHeight: 19, letterSpacing: 0, uppercase: false)
        static let label = TextStyle(font: "nunito", weight: 900, size: 11.5, lineHeight: 17, letterSpacing: 0.7, uppercase: true)
    }
}
