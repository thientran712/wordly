# Chính sách quyền riêng tư Wordly — BẢN NHÁP (28/12/2026)

> **BẢN NHÁP, CHƯA CÓ HIỆU LỰC.** Trang đang chạy vẫn là `web/src/app/privacy/page.js`
> (cập nhật 11/11/2026). Bản này soạn từ rà soát NFR 28/12/2026 (mục C7, C16), đối chiếu
> với code thật trong repo. Chỗ đánh dấu **[CẦN XÁC NHẬN]** cần chủ dự án và/hoặc luật sư
> xác nhận trước khi đưa lên trang. Khi áp dụng: sửa `privacy/page.js`, cùng lúc
> `terms/page.js` và tăng `CURRENT_TERMS_VERSION` (`web/src/lib/legal/terms.js`) để người
> dùng đồng ý lại; đồng thời cập nhật nhãn quyền riêng tư trên App Store Connect cho khớp
> `mobile/ios/WordlyiOS/PrivacyInfo.xcprivacy`.
>
> Ghi chú cho người soạn (không đưa lên trang) nằm trong khối trích dẫn như thế này.

---

**Cập nhật lần cuối:** [ngày áp dụng]

Wordly (website và ứng dụng iOS) là ứng dụng học từ vựng tiếng Anh. Chính sách này giải thích
Wordly thu thập dữ liệu cá nhân nào, để làm gì, chia sẻ với ai, giữ bao lâu và bạn có những
quyền gì.

## 1. Bên kiểm soát dữ liệu và căn cứ pháp lý

- **Bên kiểm soát và xử lý dữ liệu:** [tên cá nhân/hộ kinh doanh/doanh nghiệp vận hành Wordly,
  địa chỉ, mã số thuế nếu có] **[CẦN XÁC NHẬN]**. Liên hệ: email hỗ trợ ở cuối trang.
- **Căn cứ pháp lý:** Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (hiệu lực từ 01/01/2026)
  và các văn bản hướng dẫn thi hành; Nghị định 13/2023/NĐ-CP trong phạm vi còn áp dụng
  **[CẦN XÁC NHẬN: nghị định hướng dẫn Luật 91/2025 đã ban hành chưa, NĐ 13/2023 còn hiệu lực
  đến đâu]**.
- **Cơ sở xử lý:**
  - *Sự đồng ý của bạn* — khi bạn tạo tài khoản và bấm “Đồng ý” với Điều khoản và Chính sách
    này; khi bạn cho phép thông báo, micro, nhận dạng giọng nói, máy ảnh, hoặc “Cho phép theo
    dõi” trên iOS.
  - *Thực hiện hợp đồng* — cung cấp tính năng bạn yêu cầu và gói Wordly Pro bạn mua.
  - *Nghĩa vụ pháp lý* — lưu chứng từ thanh toán theo quy định kế toán/thuế **[CẦN XÁC NHẬN
    thời hạn lưu]**.

## 2. Dữ liệu Wordly lưu

| Dữ liệu | Để làm gì | Giữ bao lâu |
|---|---|---|
| Email, tên, cách đăng nhập (email/Google/Apple) | Tạo và quản lý tài khoản | Đến khi bạn xoá tài khoản |
| Nội dung bạn tạo: từ đã lưu, lịch sử dịch, sổ tay câu hay, kết quả quiz và ôn tập, hội thoại luyện nói với Alex, lịch sử “vòng quay” nói | Hiện lại cho bạn, tính lịch ôn tập (quiz, widget, thông báo nhắc ôn) | Đến khi bạn xoá (từng mục hoặc cả tài khoản) |
| Cài đặt: giờ nhắc ôn, nguồn từ cho widget, giao diện | Chạy đúng theo lựa chọn của bạn | Đến khi bạn xoá tài khoản |
| Mã thiết bị nhận thông báo (khi bạn bật nhắc ôn) | Gửi nhắc tới đúng máy | Xoá khi đăng xuất, khi mã hết hiệu lực, hoặc khi xoá tài khoản |
| Gói Pro: nguồn mua (App Store/web), thời hạn, mã giao dịch của Apple; với gói mua trên web: mã đơn, gói, số tiền, thời điểm chuyển khoản | Xác định quyền Pro, đối soát thanh toán, hỗ trợ khiếu nại | **[CẦN XÁC NHẬN]** thời hạn lưu chứng từ theo luật kế toán/thuế |
| Số lượt dùng trong ngày (dịch nâng cao, từ điển, ảnh, giọng nói) và ngày bạn mở app (kèm số phiên bản app) | Áp hạn mức gói miễn phí; thống kê tổng hợp số người dùng | Số lượt dùng: 90 ngày; ngày mở app: khoảng 13 tháng (400 ngày) — sau đó tự xoá. Xoá tài khoản thì xoá ngay |
| Thời điểm bạn đồng ý Điều khoản và Chính sách (kèm phiên bản) | Chứng minh sự đồng ý | Đến khi bạn xoá tài khoản |
| Địa chỉ IP | Chống lạm dụng (giới hạn số yêu cầu mỗi phút, nhất là với khách chưa đăng nhập) | Vài phút đến tối đa một ngày, theo khung giới hạn, rồi tự xoá |

Wordly **không** lưu số thẻ, tài khoản ngân hàng hay nội dung chuyển khoản đầy đủ của bạn:
với gói mua trên web, Wordly chỉ nhận từ SePay mã giao dịch, mã đơn, số tiền và thời điểm.

> Kiểm code: `sepay_transactions` lưu `sepay_id, ref_code, amount, account_ok,
> transacted_at, order_id, result` — không lưu nội dung/số tài khoản người chuyển.
> `rate_limit_counters` lưu khoá `ip:<IP>` thô đến khi hết khung (nhóm reliability đang thêm
> dọn định kỳ). `usage_daily` giữ 90 ngày, `app_activity_daily` giữ 400 ngày: cron
> `/api/cron/send-emails` xoá theo lô mỗi giờ (`web/src/lib/privacy/daily-stats-ttl.js`,
> migration `20261229020000_daily_stats_ttl.sql`). Cả hai `ON DELETE CASCADE` theo tài khoản.

## 3. Dữ liệu chỉ xử lý rồi bỏ, không lưu

- **Ảnh** bạn chụp/chọn để dịch chữ — gửi tới Google Gemini để nhận diện chữ, trả kết quả
  ngay, Wordly không lưu ảnh.
- **Giọng nói:**
  - *Trên iOS* (dịch bằng giọng nói và luyện nói với Alex): nhận dạng bằng Apple Speech.
    Khi iPhone hỗ trợ nhận dạng ngay trên máy cho ngôn ngữ đó (thường là tiếng Anh), âm thanh
    **không rời khỏi máy**. Khi không hỗ trợ (ví dụ một số máy với tiếng Việt), iOS gửi âm
    thanh tới máy chủ nhận dạng của **Apple** theo chính sách của Apple. Wordly chỉ nhận chữ
    đã nhận dạng, không nhận âm thanh.
  - *Trên web*: trình duyệt nhận dạng bằng dịch vụ có sẵn (Chrome/Edge thường gửi âm thanh tới
    máy chủ của Google/Microsoft theo chính sách của trình duyệt). Nếu trình duyệt không hỗ
    trợ, đoạn ghi âm được gửi qua máy chủ Wordly tới **Groq (Whisper)** để chuyển thành chữ —
    Wordly không lưu đoạn ghi âm.
- **Câu bạn gõ để dịch** — được gửi tới nhà cung cấp dịch (DeepL hoặc Google Gemini). Để đỡ
  tốn chi phí dịch lại, bản dịch của từng câu được lưu tạm trong bộ nhớ đệm dùng chung **không
  gắn với tài khoản** và **tự xoá sau 90 ngày**. Vì không gắn tài khoản, xoá tài khoản không
  xoá ngay được bộ nhớ đệm này — nó tự hết hạn sau 90 ngày. Lịch sử dịch của riêng bạn thì
  xoá theo tài khoản như mục 2.

## 4. Bên nhận dữ liệu và chuyển dữ liệu ra nước ngoài

Wordly dùng các nhà cung cấp dưới đây, chỉ để trả kết quả cho yêu cầu của bạn hoặc vận hành
dịch vụ. Phần lớn đặt máy chủ **ngoài Việt Nam** (chủ yếu Hoa Kỳ/Liên minh châu Âu), nên dữ
liệu tương ứng được chuyển ra nước ngoài. Bằng việc đồng ý Chính sách này, bạn đồng ý việc
chuyển đó.

| Nhà cung cấp | Dữ liệu nhận | Mục đích |
|---|---|---|
| Google Gemini (Google LLC) | Câu/từ cần dịch, ảnh cần nhận diện chữ, nội dung hội thoại với Alex, từ cần giải nghĩa | Dịch, nhận diện chữ, trò chuyện luyện nói, từ điển AI |
| Groq, Inc. | Nội dung hội thoại với Alex và từ cần giải nghĩa (khi Gemini quá tải); đoạn ghi âm trên web (khi trình duyệt không tự nhận dạng được) | Dự phòng AI, chuyển giọng nói thành chữ |
| DeepL SE | Từ và câu cần dịch | Dịch |
| Google Cloud Text-to-Speech | Từ/câu cần phát âm | Phát âm |
| Cloudflare R2 (Cloudflare, Inc.) | Tệp âm thanh phát âm (không gắn người dùng); bản sao lưu cơ sở dữ liệu **đã mã hoá** | Lưu đệm âm thanh; sao lưu |
| Firebase Cloud Messaging (Google) và Apple Push Notification service | Mã thiết bị, nội dung thông báo (từ và nghĩa cần ôn, nhắc gia hạn) | Gửi thông báo |
| Resend, Inc.; Google (Gmail) | Email, tên, nội dung email | Gửi email (mã xác nhận đăng ký/đặt lại mật khẩu **[CẦN XÁC NHẬN SMTP đang cấu hình cho Supabase Auth trên VPS]**, nhắc gia hạn Pro, email từ vựng nếu bạn bật) |
| Google AdMob (Google LLC) — chỉ app iOS | Xem mục 6 | Quảng cáo |
| Google Analytics (Google LLC) — chỉ website | Trang đã xem, loại thiết bị/trình duyệt, IP (Google rút gọn), mã cookie phân tích | Thống kê lượt truy cập |
| Google, Apple (đăng nhập) | Thông tin bạn cho phép khi đăng nhập bằng Google/Apple | Đăng nhập |
| Apple (App Store) | Giao dịch mua gói Pro trong app | Thanh toán gói Pro trên iOS |
| SePay (Việt Nam) | Thông tin chuyển khoản ngân hàng của bạn (do ngân hàng gửi SePay) | Xác nhận thanh toán gói Pro trên web |
| Nhà cung cấp máy chủ (Contabo GmbH) | Toàn bộ cơ sở dữ liệu của Wordly | Lưu trữ và chạy dịch vụ |

> **[CẦN XÁC NHẬN]**
> - Vị trí máy chủ Contabo (quốc gia) và vùng R2.
> - Luật 91/2025 có yêu cầu lập và lưu **hồ sơ đánh giá tác động chuyển dữ liệu ra nước ngoài**
>   (và gửi cơ quan chuyên trách — A05 Bộ Công an) hay không, ngưỡng miễn trừ cho hộ kinh
>   doanh/doanh nghiệp nhỏ; cả **hồ sơ đánh giá tác động xử lý dữ liệu**. Cần luật sư.
> - Nhà cung cấp AI dùng gói API trả phí: Google/Groq/DeepL cam kết không dùng dữ liệu API
>   để huấn luyện mô hình — kiểm điều khoản từng gói đang dùng (gói Gemini miễn phí thì Google
>   **được** dùng để cải thiện sản phẩm).
> - Gmail SMTP (`send-email.js`) chỉ còn dùng cho email từ vựng/nút gửi thử; nếu bỏ hẳn thì
>   xoá dòng Gmail.

## 5. Website: Google Analytics và cookie

Website dùng cookie đăng nhập (bắt buộc để giữ phiên) và Google Analytics để đếm lượt truy
cập. **[CẦN LÀM TRƯỚC KHI ÁP DỤNG]**: hiện Google Analytics được tải ngay khi mở trang, chưa
hỏi đồng ý (`web/src/app/layout.js`). Theo Luật 91/2025, cookie phân tích không bắt buộc nên
chỉ bật sau khi người dùng đồng ý — cần thêm thanh hỏi đồng ý cookie (hoặc Consent Mode của
Google, mặc định từ chối) rồi mới sửa câu này thành: “Google Analytics chỉ bật khi bạn đồng ý
ở thanh cookie; bạn đổi lựa chọn bất cứ lúc nào ở chân trang.”

## 6. Quảng cáo (ứng dụng iOS)

Bản miễn phí của ứng dụng iOS có thể hiện một quảng cáo khi bạn mở app, do Google AdMob cung
cấp. Gói Pro không có quảng cáo. Để hiển thị và đo quảng cáo, AdMob nhận:

- **Mã quảng cáo của thiết bị (IDFA)** — chỉ khi bạn bấm “Cho phép” ở hộp thoại “Cho phép
  theo dõi” của iOS. Khi đó Google có thể dùng mã này để hiện quảng cáo dựa trên hoạt động
  của bạn ở app và website khác (theo cách gọi của Apple, đây là “theo dõi”). Không cho phép
  thì AdMob chỉ hiện quảng cáo không dùng IDFA.
- **Thông tin thiết bị và mạng** — loại máy, phiên bản iOS, ngôn ngữ, địa chỉ IP (để ước
  lượng vị trí gần đúng cấp vùng, chọn quảng cáo phù hợp và chống gian lận).
- **Tương tác với quảng cáo và dữ liệu chẩn đoán** — quảng cáo đã hiện/bấm/xem hết, lỗi và
  hiệu năng của bộ hiển thị quảng cáo.

Wordly không gửi email, tên hay nội dung bạn dịch/lưu cho AdMob. Bạn đổi lựa chọn theo dõi
bất cứ lúc nào tại Cài đặt iOS → Quyền riêng tư & Bảo mật → Theo dõi. Chi tiết:
policies.google.com/technologies/ads.

## 7. Những điều Wordly không làm

- Không bán dữ liệu cá nhân của bạn.
- Không chia sẻ email, tên hay nội dung bạn tạo cho quảng cáo.
- Không hiện nội dung của bạn cho người dùng khác.
- Wordly tự nó không theo dõi bạn qua app/website khác; việc theo dõi phục vụ quảng cáo chỉ
  do AdMob thực hiện và chỉ khi bạn cho phép trên iOS.

## 8. Bảo mật và sao lưu

- Dữ liệu được mã hoá khi truyền (HTTPS). Mỗi người dùng chỉ đọc được dữ liệu của chính mình
  (phân quyền theo từng hàng trong cơ sở dữ liệu).
- Cơ sở dữ liệu được sao lưu hằng ngày; bản sao lưu **được mã hoá** trước khi tải lên
  Cloudflare R2 và **tự xoá sau 30 ngày**. Vì vậy dữ liệu bạn đã xoá có thể còn trong bản sao
  lưu tối đa 30 ngày rồi mới mất hẳn; bản sao lưu chỉ dùng để khôi phục khi có sự cố.
- Nếu xảy ra sự cố lộ lọt dữ liệu cá nhân, Wordly sẽ thông báo cho cơ quan có thẩm quyền và
  người dùng bị ảnh hưởng theo thời hạn luật định **[CẦN XÁC NHẬN thời hạn theo Luật 91/2025
  — NĐ 13/2023 là 72 giờ]**.

## 9. Quyền của bạn

Theo Luật Bảo vệ dữ liệu cá nhân, bạn có quyền: được biết; đồng ý hoặc không đồng ý; rút lại
sự đồng ý; truy cập, xem, chỉnh sửa; **nhận bản sao dữ liệu**; xoá; hạn chế hoặc phản đối xử
lý; khiếu nại, tố cáo, khởi kiện và yêu cầu bồi thường theo quy định **[CẦN XÁC NHẬN danh mục
quyền đúng điều khoản Luật 91/2025]**.

Cách thực hiện ngay trong app:

- **Xem, sửa:** trong các mục của app; sửa tên ở Cá nhân → Sửa hồ sơ.
- **Tải bản sao dữ liệu:** Cá nhân → *Tải dữ liệu của tôi* (tệp JSON gồm toàn bộ dữ liệu
  Wordly lưu về bạn).
- **Xoá tài khoản và toàn bộ dữ liệu / rút lại sự đồng ý:** Cá nhân → Xoá tài khoản (web và
  iOS).
- **Tắt thông báo, email:** Cá nhân → Thông báo nhắc ôn; email từ vựng huỷ được một chạm bằng
  nút “Huỷ đăng ký” của ứng dụng email.
- **Theo dõi quảng cáo:** Cài đặt iOS → Quyền riêng tư & Bảo mật → Theo dõi.
- Yêu cầu khác: gửi email hỗ trợ; Wordly trả lời trong **[CẦN XÁC NHẬN: số ngày theo luật]**.

## 10. Trẻ em

Wordly dành cho người từ **[CẦN XÁC NHẬN: 16]** tuổi trở lên. Người dưới tuổi này chỉ dùng
khi có sự đồng ý của cha mẹ hoặc người giám hộ. **[CẦN XÁC NHẬN: yêu cầu của Luật 91/2025 với
dữ liệu trẻ em — xác minh tuổi, đồng ý của cha mẹ; đối tượng của app có học sinh.]**

## 11. Thay đổi chính sách

Khi Chính sách thay đổi theo cách bạn cần biết, app sẽ hiện bản mới và hỏi bạn đồng ý lại
trước khi dùng tiếp.

## 12. Liên hệ

[email hỗ trợ — `SUPPORT_EMAIL` trong `web/src/components/legal/LegalPage.js`]

Xem thêm Điều khoản sử dụng.
