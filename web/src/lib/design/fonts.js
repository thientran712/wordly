// Font UI Cozy Journey (spec 2026-12-28 §3.3): Baloo 2 cho tiêu đề, Nunito cho
// nội dung. Chỉ app/dev/design và vỏ v2 (components/v2/shell) nạp file này;
// tắt preload nên trang v1 không tải font (trình duyệt chỉ tải khi có chữ dùng nó).
//
// Tham số phải là literal (luật của next/font). Đổi weight/tên biến thì sửa cả
// design/tokens.json — tests/unit/cozy-fonts.test.mjs đối chiếu hai bên.
import { Baloo_2, Nunito } from "next/font/google";

export const baloo = Baloo_2({ subsets: ["latin", "vietnamese"], weight: ["600", "700", "800"], variable: "--cz-font-baloo", display: "swap", preload: false });

export const nunito = Nunito({ subsets: ["latin", "vietnamese"], weight: ["700", "800", "900"], variable: "--cz-font-nunito", display: "swap", preload: false });
