import Link from "next/link";
import Icon from "@/components/ui/cozy/Icon";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import { ROUTES } from "@/lib/routes";

// Khung chung màn auth Cozy (lát F): logo linh vật + bong bóng + thẻ trắng giữa nền kem.
export default function AuthFrame({ bubble, character = "c-mochi", children }) {
  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-8 md:py-14" style={{ background: "var(--cz-bg)" }}>
      <div className="w-full flex flex-col gap-5" style={{ maxWidth: 440 }}>
        <Link href={ROUTES.translate} className="flex items-center gap-2 self-center" aria-label="Wordly, về trang Dịch" style={{ color: "var(--cz-ink)" }}>
          {!bubble && <Icon name="c-mochi" size={40} />}
          <span className="cz-text-title-2">Wordly</span>
        </Link>
        {bubble && <SpeechBubble character={character} animate>{bubble}</SpeechBubble>}
        <div
          className="flex flex-col gap-4"
          style={{ background: "var(--cz-card)", borderRadius: "var(--cz-radius-xl)", boxShadow: "var(--cz-shadow-card)", padding: "24px 20px" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/** Ô nhập Cozy có nhãn (nhãn hiện, không chỉ placeholder). */
export function AuthField({ label, id, big = false, ...input }) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5">
      {label && <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{label}</span>}
      <input
        id={id}
        className={`cz-auth-input w-full px-4 py-3 outline-none ${big ? "text-center" : "cz-text-body"}`}
        style={{
          background: "var(--cz-bg)", borderRadius: "var(--cz-radius-md)", boxShadow: "inset 0 0 0 2px var(--cz-line-2)", color: "var(--cz-ink)",
          ...(big ? { fontSize: "1.75rem", fontWeight: 800, letterSpacing: "0.5em", paddingLeft: "0.5em", fontVariantNumeric: "tabular-nums" } : {}),
        }}
        {...input}
      />
    </label>
  );
}

export function AuthError({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="cz-text-body-soft px-3 py-2" style={{ color: "var(--cz-ink)", background: "var(--cz-coral-100)", borderRadius: "var(--cz-radius-md)" }}>
      {children}
    </p>
  );
}

export function AuthInfo({ children }) {
  if (!children) return null;
  return <p className="cz-text-body-soft" style={{ color: "var(--cz-leaf-700)" }}>{children}</p>;
}

export function TextLink({ href, onClick, children, disabled }) {
  const style = { color: disabled ? "var(--cz-ink-soft)" : "var(--cz-leaf-700)", fontWeight: 800 };
  if (href) return <Link href={href} className="hover:underline" style={style}>{children}</Link>;
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="hover:underline disabled:no-underline" style={{ ...style, fontVariantNumeric: "tabular-nums" }}>
      {children}
    </button>
  );
}
