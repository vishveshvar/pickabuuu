import { Seo } from "@/components/Seo";
import { AdminSettingsTab } from "@/components/AdminSettingsTab";

export default function AdminSettings() {
  return (
    <>
      <Seo title="Settings | Pickabuuu Admin" noindex />
      <div className="max-w-7xl mx-auto p-2">
        <AdminSettingsTab />
      </div>
    </>
  );
}
