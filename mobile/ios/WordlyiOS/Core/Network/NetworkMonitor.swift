import Foundation
import Network
import SwiftUI

/// Trạng thái mạng dùng chung cho cả app (NWPathMonitor). Mất mạng → hiện
/// banner "Không có kết nối mạng" ngay, thay vì để người dùng chờ request
/// hết thời gian mà không biết vì sao.
@MainActor
final class NetworkMonitor: ObservableObject {
    static let shared = NetworkMonitor()

    @Published private(set) var isOnline = true

    private let monitor = NWPathMonitor()
    private let queue = DispatchQueue(label: "wordly.network-monitor", qos: .utility)

    private init() {
        monitor.pathUpdateHandler = { path in
            let online = path.status == .satisfied
            Task { @MainActor in
                let monitor = NetworkMonitor.shared
                if monitor.isOnline != online { monitor.isOnline = online }
            }
        }
        monitor.start(queue: queue)
    }
}

enum NetworkBanner {
    static let title = "Không có kết nối mạng"
    static let detail = "Một số tính năng cần mạng sẽ tạm dừng."
}

/// Banner nhỏ ở đầu màn hình khi mất mạng (VoiceOver đọc ngay khi hiện).
struct OfflineBanner: View {
    @ObservedObject private var network = NetworkMonitor.shared

    var body: some View {
        if !network.isOnline {
            HStack(spacing: 8) {
                CozyIcon(icon: .kWarning, size: 26)
                VStack(alignment: .leading, spacing: 2) {
                    Text(NetworkBanner.title).font(.cozy("baloo", weight: 800, size: 15, relativeTo: .subheadline))
                    Text(NetworkBanner.detail).font(.cozy("nunito", weight: 700, size: 13, relativeTo: .footnote))
                        .opacity(0.9)
                }
                Spacer(minLength: 0)
            }
            .foregroundStyle(Color.white)
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .frame(maxWidth: .infinity)
            .background(Cozy.Color.ink)
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(.isStaticText)
            .transition(.move(edge: .top).combined(with: .opacity))
            .onAppear {
                UIAccessibility.post(notification: .announcement, argument: NetworkBanner.title)
            }
        }
    }
}
