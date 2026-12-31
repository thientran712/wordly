import XCTest
@testable import Wordly

// Vỏ 5 tab UI Cozy (spec §4.0, plan Phase 2 lát A): Dịch · Hành trình · Ôn tập · Thi đấu · Tôi.
// Giống bảng TABS của web (web/src/lib/routes.js).
@MainActor
final class AppRouterTests: XCTestCase {
    func testFiveTabsInOrderWithLabelsAndIcons() {
        XCTAssertEqual(AppRouter.Tab.allCases, [.translate, .journey, .review, .arena, .profile])
        XCTAssertEqual(AppRouter.Tab.allCases.map(\.label), ["Dịch", "Hành trình", "Ôn tập", "Thi đấu", "Tôi"])
        XCTAssertEqual(AppRouter.Tab.allCases.map(\.icon), [.kTranslate, .kPath, .kInbox, .kDuel, .kUser])
    }

    func testPreviewNamesIncludingOldTabNames() {
        // UI test cũ mở app bằng tên tab cũ (vocab, speak) — vẫn vào đúng chỗ mới.
        XCTAssertEqual(AppRouter.Tab(previewName: "translate"), .translate)
        XCTAssertEqual(AppRouter.Tab(previewName: "vocab"), .review)
        XCTAssertEqual(AppRouter.Tab(previewName: "review"), .review)
        XCTAssertEqual(AppRouter.Tab(previewName: "speak"), .journey)
        XCTAssertEqual(AppRouter.Tab(previewName: "journey"), .journey)
        XCTAssertEqual(AppRouter.Tab(previewName: "arena"), .arena)
        XCTAssertEqual(AppRouter.Tab(previewName: "profile"), .profile)
        XCTAssertNil(AppRouter.Tab(previewName: "design"))
        XCTAssertEqual(AppRouter.ReviewSection(previewName: "vocab"), .notebook)
        XCTAssertEqual(AppRouter.ReviewSection(previewName: "review"), .practice)
        XCTAssertNil(AppRouter.ReviewSection(previewName: "translate"))
    }

    func testWidgetWordLinkOpensNotebookInReviewTab() {
        let router = AppRouter()
        router.open(URL(string: "wordly://word?id=1&w=resilient&bank=0")!)
        XCTAssertEqual(router.selectedTab, .review)
        XCTAssertEqual(router.reviewSection, .notebook)
        XCTAssertEqual(router.vocabMode, .saved)
        XCTAssertEqual(router.widgetWord?.word, "resilient")

        router.open(URL(string: "wordly://word?id=2&w=resolve&bank=1")!)
        XCTAssertEqual(router.vocabMode, .topics)
    }

    func testOpenPracticeAndNotebook() {
        let router = AppRouter()
        router.openNotebook()
        XCTAssertEqual(router.selectedTab, .review)
        XCTAssertEqual(router.reviewSection, .notebook)
        router.openPractice()
        XCTAssertEqual(router.selectedTab, .review)
        XCTAssertEqual(router.reviewSection, .practice)
    }

    func testTabBarVisibleByDefault() {
        XCTAssertFalse(AppRouter().tabBarHidden)
    }
}
