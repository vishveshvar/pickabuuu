import { Outlet } from "react-router-dom";
import { VendorSiteHeader } from "@/components/VendorSiteHeader";
import { VendorFooter } from "@/components/VendorFooter";

export default function VendorLayout() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <VendorSiteHeader />
      <div className="flex-1 flex flex-col relative">
        <Outlet />
      </div>
      <VendorFooter />
    </div>
  );
}
