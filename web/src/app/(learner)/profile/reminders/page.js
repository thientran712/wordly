// /profile/reminders — Thông báo nhắc ôn (v1 / Cozy khi UI_V2). Route protected mặc định (middleware).
import RemindersV1 from "@/components/profile/RemindersV1";
import RemindersScreen from "@/components/v2/me/RemindersScreen";
import { currentUiVersion } from "@/lib/ui/ui-version-server";

export default async function RemindersPage() {
  return (await currentUiVersion()) === "v2" ? <RemindersScreen /> : <RemindersV1 />;
}
