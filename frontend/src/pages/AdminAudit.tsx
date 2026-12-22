import { Seo } from "@/components/Seo";
import { AdminAuditTab } from "@/components/AdminAuditTab";

export default function AdminAudit() {
  return (
    <>
      <Seo title="Audit Logs | Pickabuuu Admin" noindex />
      <div className="max-w-7xl mx-auto p-2">
        <AdminAuditTab />
      </div>
    </>
  );
}
