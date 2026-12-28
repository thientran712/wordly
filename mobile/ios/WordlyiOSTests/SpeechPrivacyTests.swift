import Speech
import XCTest
@testable import Wordly

// Chính sách bảo mật hứa: giọng nói nhận dạng TRÊN MÁY khi iOS hỗ trợ ngôn ngữ
// đó; chỉ khi máy không hỗ trợ mới dùng máy chủ nhận dạng của Apple.
final class SpeechPrivacyTests: XCTestCase {
    func testOnDeviceWheneverSupported() {
        XCTAssertTrue(SpeechRecognitionPolicy.requiresOnDevice(supportsOnDevice: true))
        XCTAssertFalse(SpeechRecognitionPolicy.requiresOnDevice(supportsOnDevice: false))
    }

    func testRequestFollowsRecognizerSupport() {
        let en = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
        let r = SpeechRecognitionPolicy.makeRequest(for: en)
        XCTAssertTrue(r.shouldReportPartialResults)
        XCTAssertEqual(r.requiresOnDeviceRecognition, en?.supportsOnDeviceRecognition ?? false)
        XCTAssertFalse(SpeechRecognitionPolicy.makeRequest(for: nil).requiresOnDeviceRecognition)
    }
}

// PrivacyInfo.xcprivacy phải khớp thực tế: có AdMob + hộp thoại ATT → có theo
// dõi khi người dùng đồng ý; khai mua hàng, dữ liệu quảng cáo, mã thiết bị…
final class PrivacyManifestTests: XCTestCase {
    private func manifest() throws -> [String: Any] {
        let url = try XCTUnwrap(Bundle.main.url(forResource: "PrivacyInfo", withExtension: "xcprivacy"))
        let data = try Data(contentsOf: url)
        return try XCTUnwrap(PropertyListSerialization.propertyList(from: data, format: nil) as? [String: Any])
    }

    private func collected() throws -> [String: [String: Any]] {
        let items = try XCTUnwrap(manifest()["NSPrivacyCollectedDataTypes"] as? [[String: Any]])
        return Dictionary(uniqueKeysWithValues: items.map { ($0["NSPrivacyCollectedDataType"] as? String ?? "", $0) })
    }

    func testTrackingDeclaredBecauseOfAdMobAndATT() throws {
        XCTAssertEqual(try manifest()["NSPrivacyTracking"] as? Bool, true)
        XCTAssertNotNil(Bundle.main.object(forInfoDictionaryKey: "NSUserTrackingUsageDescription"))
    }

    func testDeclaresPurchasesAdsAndUsageData() throws {
        let c = try collected()
        for t in ["NSPrivacyCollectedDataTypePurchaseHistory", "NSPrivacyCollectedDataTypeAdvertisingData",
                  "NSPrivacyCollectedDataTypeDeviceID", "NSPrivacyCollectedDataTypeProductInteraction",
                  "NSPrivacyCollectedDataTypePhotosorVideos", "NSPrivacyCollectedDataTypeCoarseLocation",
                  "NSPrivacyCollectedDataTypeEmailAddress", "NSPrivacyCollectedDataTypeName",
                  "NSPrivacyCollectedDataTypeOtherUserContent"] {
            XCTAssertNotNil(c[t], "thiếu \(t)")
        }
        let ads = "NSPrivacyCollectedDataTypePurposeThirdPartyAdvertising"
        for t in ["NSPrivacyCollectedDataTypeAdvertisingData", "NSPrivacyCollectedDataTypeDeviceID"] {
            XCTAssertTrue((c[t]?["NSPrivacyCollectedDataTypePurposes"] as? [String] ?? []).contains(ads), t)
        }
        // IDFA (khi người dùng đồng ý ATT) là theo dõi — khớp manifest của Google Mobile Ads SDK
        XCTAssertEqual(c["NSPrivacyCollectedDataTypeDeviceID"]?["NSPrivacyCollectedDataTypeTracking"] as? Bool, true)
    }

    func testRequiredReasonAPIsStillDeclared() throws {
        let apis = try XCTUnwrap(manifest()["NSPrivacyAccessedAPITypes"] as? [[String: Any]])
        let types = Set(apis.compactMap { $0["NSPrivacyAccessedAPIType"] as? String })
        XCTAssertTrue(types.contains("NSPrivacyAccessedAPICategoryUserDefaults"))
        XCTAssertTrue(types.contains("NSPrivacyAccessedAPICategoryFileTimestamp"))
    }
}
