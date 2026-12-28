import XCTest
@testable import Wordly

// Tải dữ liệu của tôi (GET /api/account/export): app ghi JSON ra tệp tạm rồi
// mở bảng chia sẻ (Lưu vào Tệp, AirDrop, Mail…).
final class AccountExportTests: XCTestCase {
    func testFileNameMatchesWeb() {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(identifier: "UTC")!
        let d = cal.date(from: DateComponents(year: 2026, month: 12, day: 28, hour: 23))!
        XCTAssertEqual(AccountExport.fileName(now: d), "wordly-data-2026-12-28.json")
    }

    func testWritesDataToTemporaryFile() throws {
        let data = Data(#"{"ok":true}"#.utf8)
        let url = try AccountExport.writeFile(data, now: Date(timeIntervalSince1970: 0))
        XCTAssertEqual(url.lastPathComponent, "wordly-data-1970-01-01.json")
        XCTAssertEqual(try Data(contentsOf: url), data)
        // Ghi lại cùng ngày → ghi đè, không lỗi
        XCTAssertNoThrow(try AccountExport.writeFile(data, now: Date(timeIntervalSince1970: 0)))
        try? FileManager.default.removeItem(at: url)
    }
}
