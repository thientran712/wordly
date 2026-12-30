import { baloo, nunito } from "@/lib/design/fonts";

// Chỉ trang xem thử design system nạp font Cozy (Q3, plan Phase 1).
export default function DesignLayout({ children }) {
  return <div className={`${baloo.variable} ${nunito.variable}`}>{children}</div>;
}
