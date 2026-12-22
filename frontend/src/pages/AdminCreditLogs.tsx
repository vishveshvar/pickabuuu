import { Seo } from "@/components/Seo";
import { AdminCreditHistoryTab } from "@/components/AdminCreditHistoryTab";

export default function AdminCreditLogs() {
  return (
    <>
      <Seo title="Credit Logs | Pickabuuu Admin" noindex />
      <div className="max-w-7xl mx-auto p-2">
        <AdminCreditHistoryTab />
      </div>
    </>
  );
}
