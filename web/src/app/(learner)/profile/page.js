// /profile — Cá nhân (v1) / Tôi (UI_V2). Route protected mặc định (middleware).
import ProfileHubV1 from "@/components/profile/ProfileHubV1";
import MeScreen from "@/components/v2/me/MeScreen";
import { currentUiVersion } from "@/lib/ui/ui-version-server";

export default async function ProfilePage() {
  return (await currentUiVersion()) === "v2" ? <MeScreen /> : <ProfileHubV1 />;
}
