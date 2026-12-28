import Foundation

/// "Tải dữ liệu của tôi" (GET /api/account/export): JSON server trả về được ghi
/// ra tệp tạm rồi mở bảng chia sẻ — người dùng lưu vào Tệp, gửi Mail, AirDrop…
enum AccountExport {
    /// Cùng tên tệp web gửi về: wordly-data-YYYY-MM-DD.json (ngày UTC).
    static func fileName(now: Date = Date()) -> String {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(identifier: "UTC")!
        let c = cal.dateComponents([.year, .month, .day], from: now)
        return String(format: "wordly-data-%04d-%02d-%02d.json", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    /// Ghi (đè) vào thư mục tạm của app — iOS tự dọn, không chiếm bộ nhớ lâu dài.
    static func writeFile(_ data: Data, now: Date = Date()) throws -> URL {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(fileName(now: now))
        try data.write(to: url, options: [.atomic, .completeFileProtection])
        return url
    }
}
