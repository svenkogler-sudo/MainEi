import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = MainViewController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}

final class MainViewController: UIViewController, WKUIDelegate, WKScriptMessageHandler, WKScriptMessageHandlerWithReply {
    private var webView: WKWebView!
    private let storeURL = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("MainEi/Hofdaten.json")

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.965, green: 0.961, blue: 0.937, alpha: 1)
        let controller = WKUserContentController()
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "maineiSave")
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "maineiCloud")
        controller.add(self, name: "maineiExport")
        controller.add(self, name: "maineiPrint")
        controller.add(self, name: "maineiTheme")
        var saved = ""
        var readError = false
        if FileManager.default.fileExists(atPath: storeURL.path) {
            do { saved = try String(contentsOf: storeURL, encoding: .utf8) }
            catch { readError = true }
        }
        let encoded = (try? JSONEncoder().encode(saved)).flatMap { String(data: $0, encoding: .utf8) } ?? "\"\""
        controller.addUserScript(WKUserScript(source: "window.__mainEiSaved = \(encoded);", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let configuration = WKWebViewConfiguration()
        configuration.userContentController = controller
        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.uiDelegate = self
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.isOpaque = false
        webView.backgroundColor = view.backgroundColor
        view.addSubview(webView)
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor)
        ])
        if readError {
            DispatchQueue.main.async { self.showError("Die gespeicherten Hofdaten konnten nicht gelesen werden. Bitte starte die App erneut, bevor du Einträge änderst.") }
            return
        }
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") else {
            DispatchQueue.main.async { self.showError("Die App-Oberfläche fehlt im Installationspaket.") }; return
        }
        webView.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        if message.name == "maineiCloud" { cloudRequest(message, replyHandler: replyHandler); return }
        guard message.name == "maineiSave", message.frameInfo.isMainFrame, let raw = message.body as? String, let data = raw.data(using: .utf8) else { replyHandler(nil, "Ungültige Daten"); return }
        do {
            guard let object = try JSONSerialization.jsonObject(with: data) as? [String: Any], ["stalls", "animals", "cash", "customers"].allSatisfy({ object[$0] is [Any] }) else { replyHandler(nil, "Ungültige Hofdaten"); return }
            try FileManager.default.createDirectory(at: storeURL.deletingLastPathComponent(), withIntermediateDirectories: true)
            try data.write(to: storeURL, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            replyHandler(true, nil)
        } catch { replyHandler(nil, "Speichern fehlgeschlagen: \(error.localizedDescription)") }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame else { return }
        if message.name == "maineiTheme", let fields = message.body as? [String: String], let theme = fields["resolved"] {
            overrideUserInterfaceStyle = fields["mode"] == "system" ? .unspecified : (theme == "dark" ? .dark : .light)
            let color = theme == "dark" ? UIColor(red: 0.067, green: 0.102, blue: 0.086, alpha: 1) : UIColor(red: 0.957, green: 0.957, blue: 0.929, alpha: 1)
            view.backgroundColor = color
            webView.backgroundColor = color
            return
        }
        if message.name == "maineiPrint" {
            let printController = UIPrintInteractionController.shared
            let info = UIPrintInfo(dictionary: nil)
            info.jobName = "MainEi Kassenbuch"
            info.outputType = .general
            printController.printInfo = info
            printController.printFormatter = webView.viewPrintFormatter()
            printController.present(animated: true, completionHandler: nil)
            return
        }
        guard message.name == "maineiExport", let fields = message.body as? [String: Any], let name = fields["name"] as? String, let content = fields["content"] as? String,
              name == (name as NSString).lastPathComponent, name.hasPrefix("MainEi_"), (name.hasSuffix(".json") || name.hasSuffix(".csv") || name.hasSuffix(".pdf")) else { return }
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let file = folder.appendingPathComponent(name)
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            if name.hasSuffix(".pdf") {
                guard let data = Data(base64Encoded: content) else { showError("Ungültige PDF-Daten."); return }
                try data.write(to: file, options: .atomic)
            } else {
                try content.write(to: file, atomically: true, encoding: .utf8)
            }
            let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            sheet.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: folder) }
            present(sheet, animated: true)
        } catch { showError("Export fehlgeschlagen: \(error.localizedDescription)") }
    }

    // Native HTTPS transport avoids file-origin restrictions in WKWebView.
    private func cloudRequest(_ message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        let paths = ["login": "/auth/v1/token?grant_type=password", "refresh": "/auth/v1/token?grant_type=refresh_token", "read": "/rest/v1/rpc/mainei_read", "write": "/rest/v1/rpc/mainei_write"]
        guard message.frameInfo.isMainFrame,
              let fields = message.body as? [String: String], let base = fields["url"],
              base.range(of: #"^https://[a-z0-9]+\.supabase\.co$"#, options: .regularExpression) != nil,
              let key = fields["key"], key.range(of: #"^sb_publishable_[A-Za-z0-9_-]+$"#, options: .regularExpression) != nil,
              let action = fields["action"], let path = paths[action], let url = URL(string: base + path),
              let body = fields["body"], let data = body.data(using: .utf8), data.count <= 8_000_000 else {
            replyHandler(nil, "Ungültige Cloud-Anfrage"); return
        }
        var req = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
        req.httpMethod = "POST"
        req.httpBody = data
        req.setValue(key, forHTTPHeaderField: "apikey")
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token = fields["token"], !token.isEmpty { req.setValue("Bearer " + token, forHTTPHeaderField: "Authorization") }
        URLSession.shared.dataTask(with: req) { data, response, error in
            DispatchQueue.main.async {
                guard error == nil, let http = response as? HTTPURLResponse, let data = data, let text = String(data: data, encoding: .utf8) else {
                    replyHandler(nil, "Keine Verbindung – lokale Daten bleiben erhalten"); return
                }
                replyHandler(["status": http.statusCode, "text": text], nil)
            }
        }.resume()
    }

    private func showError(_ message: String) {
        let alert = UIAlertController(title: "MainEi", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        present(alert, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: "MainEi", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: "MainEi", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Abbrechen", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }
}
