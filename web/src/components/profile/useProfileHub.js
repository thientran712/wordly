"use client";

// State + API của trang Cá nhân (hồ sơ, thẻ Pro, tóm tắt nhắc ôn/nguồn từ, xuất dữ liệu,
// đăng xuất). Tách khỏi page.js để giao diện cũ (v1) và màn Tôi Cozy (v2) dùng chung.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { reminderSummary } from "@/lib/reminders/schedule";
import { pinnableWords, wordSourceSummary } from "@/lib/word-source/ui";

/** Tải bản xuất dữ liệu cá nhân (GET /api/account/export) về máy. */
async function downloadMyData() {
  const res = await fetch("/api/account/export");
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || "Không tải được dữ liệu, thử lại sau");
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") || "")?.[1] || "wordly-data.json";
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const getJson = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));

function loadProfile() {
  return getJson("/api/profile");
}

/** Dòng tóm tắt "Thông báo nhắc ôn" + "Nguồn từ"; lỗi → chuỗi rỗng (không chặn trang). */
function loadSummaries() {
  const reminders = Promise.all([getJson("/api/push/preferences"), getJson("/api/push/slots")])
    .then(([p, s]) => reminderSummary(p.preferences, (s.slots || []).map((x) => x.send_time)))
    .catch(() => "");
  const source = Promise.all([getJson("/api/word-source"), getJson("/api/translate-history?saved=1&limit=200")])
    .then(([w, h]) => wordSourceSummary(w.settings, new Set(pinnableWords(h.history).map((x) => x.id))))
    .catch(() => "");
  return Promise.all([reminders, source]);
}

export function useProfileHub() {
  const router = useRouter();
  const [data, setData] = useState(null); // { profile, email, auth_provider }
  const [failed, setFailed] = useState(false);
  const [billing, setBilling] = useState(null);
  const [summaries, setSummaries] = useState(["", ""]);
  const [modal, setModal] = useState(null); // "edit" | "password" | "delete"
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const fetchProfile = () =>
    loadProfile().then((d) => { setData(d); setFailed(false); }).catch(() => setFailed(true));

  useEffect(() => {
    fetchProfile();
    // Lỗi → coi như miễn phí (vẫn có lối sang /pro); chưa tải xong thì chưa vẽ thẻ
    getJson("/api/billing/status").then(setBilling).catch(() => setBilling({}));
    loadSummaries().then(setSummaries);
  }, []);

  const exportData = () => {
    if (exporting) return;
    setExporting(true);
    setExportError("");
    downloadMyData().catch((e) => setExportError(e.message)).finally(() => setExporting(false));
  };

  const retry = () => { setFailed(false); fetchProfile(); };

  const signOut = async () => {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return { data, setData, failed, billing, summaries, modal, setModal, exporting, exportError, exportData, retry, signOut };
}
