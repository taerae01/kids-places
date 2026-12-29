import UIKit
import WebKit

/// 앱에 담긴 홈페이지(index.html)를 보여 준다. 네이버 지도와 백업 공유만 아이폰 기능으로 잇는다.
final class HomeController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    /// 네이버에 등록한 주소. 파일은 앱 안에서 읽지만 이 주소의 화면으로 열어야 네이버 지도가 인증된다.
    /// 저장한 장소도 이 주소에 묶여 있으므로 바꾸면 기록이 보이지 않게 된다.
    static let home = URL(string: "https://taerae01.github.io/kids-places/")!
    private(set) var web: WKWebView!
    private var opening = false
    private var files: [ObjectIdentifier: URL] = [:]
    /// 시험에서 바꿔 끼운다.
    var openOutside: (URL) -> Void = { UIApplication.shared.open($0) }
    var shareFile: ((URL) -> Void)?

    override var preferredStatusBarStyle: UIStatusBarStyle { .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        overrideUserInterfaceStyle = .light
        let cream = UIColor(red: 0xF6 / 255, green: 0xF7 / 255, blue: 0xF1 / 255, alpha: 1)
        view.backgroundColor = .white
        web = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = cream
        web.scrollView.backgroundColor = cream
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        let below = UIView()
        below.backgroundColor = cream
        for v in [below, web!] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: safe.topAnchor), web.bottomAnchor.constraint(equalTo: safe.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: safe.leadingAnchor), web.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            below.topAnchor.constraint(equalTo: safe.bottomAnchor), below.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            below.leadingAnchor.constraint(equalTo: view.leadingAnchor), below.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
        open()
    }

    func open() {
        guard let file = Bundle.main.url(forResource: "index", withExtension: "html"), let page = try? String(contentsOf: file, encoding: .utf8) else { return }
        opening = true
        web.loadHTMLString(page, baseURL: Self.home)
    }

    // MARK: 이동

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler done: @escaping (WKNavigationActionPolicy) -> Void) {
        if a.shouldPerformDownload { return done(.download) }
        guard a.targetFrame?.isMainFrame == true, let url = a.request.url else { return done(.allow) }
        if url.host == Self.home.host {
            if opening { opening = false; return done(.allow) }
            // 화면이 스스로 새로고침할 때 인터넷이 아니라 앱 안의 파일을 다시 연다
            done(.cancel)
            return open()
        }
        if url.scheme == "about" { return done(.allow) }
        done(.cancel)
        outside(url)
    }

    /// 새 창으로 여는 링크(네이버 지도 등)는 네이버 지도 앱이나 사파리로 연다.
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = a.request.url { outside(url) }
        return nil
    }

    private func outside(_ url: URL) { if url.scheme == "https" || url.scheme == "http" { openOutside(url) } }

    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { opening = false }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { open() }

    // MARK: 백업 파일

    func webView(_ w: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }

    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename name: String, completionHandler done: @escaping (URL?) -> Void) {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appendingPathComponent("baby-map-backup.json")
        files[ObjectIdentifier(d)] = file
        done(file)
    }

    func downloadDidFinish(_ d: WKDownload) {
        guard let file = files.removeValue(forKey: ObjectIdentifier(d)) else { return }
        if let shareFile { return shareFile(file) }
        let s = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        s.popoverPresentationController?.sourceView = view
        s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 60, width: 1, height: 1)
        present(s, animated: true)
    }

    func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) {
        files.removeValue(forKey: ObjectIdentifier(d))
        let a = UIAlertController(title: "백업 파일을 만들지 못했어요", message: "잠시 뒤 다시 눌러 주세요.", preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "확인", style: .default))
        present(a, animated: true)
    }
}
