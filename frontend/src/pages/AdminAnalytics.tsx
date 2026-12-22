import { Seo } from "@/components/Seo";
import { AdminAnalyticsTab } from "@/components/AdminAnalyticsTab";

export default function AdminAnalytics() {
  return (
    <>
      <Seo title="Analytics | Pickabuuu Admin" noindex />
      <div className="max-w-7xl mx-auto p-2">
        <AdminAnalyticsTab />
      </div>
    </>
  );
}
