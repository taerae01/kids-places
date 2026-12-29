import WebKit
import XCTest
@testable import BabyMap

/// 앱에 담긴 화면을 진짜 WKWebView로 열어 확인한다.
@MainActor final class BabyMapTests: XCTestCase {
    private var home: HomeController!
    private var window: UIWindow!
    private var opened: [URL] = []

    override func setUp() async throws { opened = []; try await launch(); try await js("localStorage.clear()"); try await launch() }
    override func tearDown() async throws { window?.isHidden = true; window = nil; home = nil }

    private func launch() async throws {
        home = HomeController()
        home.openOutside = { [weak self] in self?.opened.append($0) }
        window = UIWindow(windowScene: UIApplication.shared.connectedScenes.first as! UIWindowScene)
        window.rootViewController = home
        window.makeKeyAndVisible()
        try await until("document.readyState=='complete'&&!!document.getElementById('list')?.children.length")
    }
    @discardableResult private func js(_ s: String) async throws -> Any? {
        try await home.web.callAsyncJavaScript("return eval(s)", arguments: ["s": s], contentWorld: .page)
    }
    private func until(_ s: String, line: UInt = #line) async throws {
        for _ in 0..<150 { if (try? await js("!!(\(s))")) as? Bool == true { return }; try await Task.sleep(nanoseconds: 100_000_000) }
        XCTFail("기다려도 안 됨: \(s)", line: line)
    }
    private func add() async throws {
        try await js("document.getElementById('addOpen').click();var e=document.getElementById('paste');e.value='[네이버 지도]\\n서울숲\\n서울 성동구 뚝섬로 273\\nhttps://naver.me/abc123';e.oninput();document.getElementById('editForm').requestSubmit();0")
        try await until("[...document.querySelectorAll('.place h3')].some(h=>h.textContent=='서울숲')")
    }

    func testOpensAsRegisteredSite() async throws {
        let host = try await js("location.origin") as? String
        XCTAssertEqual(host, "https://taerae01.github.io")
        let fits = try await js("document.documentElement.scrollWidth<=innerWidth") as? Bool
        XCTAssertEqual(fits, true, "옆으로 넘침")
        try await js("document.getElementById('settingsOpen').click();0")
        let site = try await js("document.getElementById('siteUrl').value") as? String
        XCTAssertEqual(site, "https://taerae01.github.io")
    }

    func testPlacesStayAfterRestart() async throws {
        try await add()
        try await Task.sleep(nanoseconds: 1_000_000_000)
        try await launch()
        let kept = try await js("[...document.querySelectorAll('.place h3')].some(h=>h.textContent=='서울숲')") as? Bool
        XCTAssertEqual(kept, true)
    }

    /// 지도를 연결하면 화면이 새로고침된다. 인터넷 주소가 아니라 앱 안의 화면이 다시 떠야 한다.
    func testConnectingMapReopensBundledPage() async throws {
        try await add()
        try await js("window.old=1;document.getElementById('apiKey').value='test-id';document.getElementById('settingsForm').requestSubmit();0")
        try await until("!window.old&&[...document.querySelectorAll('.place h3')].some(h=>h.textContent=='서울숲')")
        let key = try await js("localStorage.getItem('baby-map-naver-key')") as? String
        XCTAssertEqual(key, "test-id")
        try await until("!document.getElementById('mapStatus').textContent.includes('연결 중')")
        print("지도 상태:", try await js("document.getElementById('mapStatus').textContent") ?? "")
    }

    func testNaverLinksOpenOutside() async throws {
        try await add()
        try await js("[...document.querySelectorAll('.place')].find(c=>c.querySelector('h3').textContent=='서울숲').querySelector('a').click();0")
        for _ in 0..<50 where opened.isEmpty { try await Task.sleep(nanoseconds: 100_000_000) }
        XCTAssertEqual(opened.map(\.absoluteString), ["https://naver.me/abc123"])
        try await until("[...document.querySelectorAll('.place h3')].some(h=>h.textContent=='서울숲')")
    }

    func testBackupIsShared() async throws {
        try await add()
        let got = expectation(description: "백업 파일")
        var text = ""
        home.shareFile = { text = (try? String(contentsOf: $0, encoding: .utf8)) ?? ""; got.fulfill() }
        try await js("document.getElementById('export').click();0")
        await fulfillment(of: [got], timeout: 15)
        XCTAssertTrue(text.contains("서울숲"))
    }
}
