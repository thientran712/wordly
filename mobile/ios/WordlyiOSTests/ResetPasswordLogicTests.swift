import XCTest
@testable import Wordly

// Đổi mật khẩu bằng mã OTP 6 số gửi qua email (thay link mở web).
final class ResetPasswordLogicTests: XCTestCase {
    func testValidInputHasNoError() {
        XCTAssertNil(ResetPasswordLogic.error(code: "123456", password: "secret12", confirm: "secret12"))
    }

    func testCodeMustBeSixDigits() {
        XCTAssertNotNil(ResetPasswordLogic.error(code: "12345", password: "secret12", confirm: "secret12"))
        XCTAssertNotNil(ResetPasswordLogic.error(code: "12a456", password: "secret12", confirm: "secret12"))
    }

    func testCodeIgnoresSpacesFromPaste() {
        XCTAssertEqual(ResetPasswordLogic.normalizedCode(" 123 456 "), "123456")
        XCTAssertNil(ResetPasswordLogic.error(code: " 123 456 ", password: "secret12", confirm: "secret12"))
    }

    // Khớp GOTRUE_PASSWORD_MIN_LENGTH=8 trên VPS: 7 ký tự phải bị chặn ở client
    func testPasswordAtLeastEightChars() {
        XCTAssertEqual(ResetPasswordLogic.minPasswordLength, 8)
        XCTAssertNotNil(ResetPasswordLogic.error(code: "123456", password: "abc", confirm: "abc"))
        XCTAssertEqual(ResetPasswordLogic.error(code: "123456", password: "secret1", confirm: "secret1"),
                       "Mật khẩu phải có ít nhất 8 ký tự")
    }

    func testPasswordsMustMatch() {
        XCTAssertNotNil(ResetPasswordLogic.error(code: "123456", password: "secret12", confirm: "secret22"))
    }

    // Review UI 11/11 (A4): ô mã 6 số — dán "123 456" hay "Mã: 123456." vẫn ra 6 số
    func testOTPInputKeepsOnlySixDigits() {
        XCTAssertEqual(ResetPasswordLogic.otpInput("123 456"), "123456")
        XCTAssertEqual(ResetPasswordLogic.otpInput("Mã: 1234567"), "123456")
        XCTAssertEqual(ResetPasswordLogic.otpInput("ab"), "")
    }
}
