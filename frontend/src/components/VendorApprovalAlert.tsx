import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { CheckCircle, ArrowRight } from "lucide-react";
import { BASE_URL } from "@/lib/api";

export function VendorApprovalAlert() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    // If they are currently on the registration page, the local page logic will handle it
    if (location.pathname.startsWith("/vendor/register")) {
      return;
    }

    const checkApproval = async () => {
      const email = localStorage.getItem("pendingVendorEmail");
      if (!email) return;

      try {
        const res = await fetch(`${BASE_URL}/vendors/registration-status?email=${encodeURIComponent(email)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.status === "approved") {
            setOpen(true);
            localStorage.removeItem("pendingVendorEmail");
          } else if (data.status === "not_found" || data.status === "rejected") {
            localStorage.removeItem("pendingVendorEmail");
          }
        } else {
          // If server returns 404 or any non-OK status, clear to prevent repeated polling
          localStorage.removeItem("pendingVendorEmail");
        }
      } catch (e) {
        // Network error: clear to avoid endless polling
        localStorage.removeItem("pendingVendorEmail");
      }
    };

    let intervalId: any = null;
    if (localStorage.getItem("pendingVendorEmail")) {
      checkApproval();
      intervalId = setInterval(() => {
        if (!localStorage.getItem("pendingVendorEmail")) {
          if (intervalId) clearInterval(intervalId);
          return;
        }
        checkApproval();
      }, 15000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [location.pathname]);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent className="max-w-md text-center border-green-500/20">
        <AlertDialogHeader>
          <div className="mx-auto w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
          <AlertDialogTitle className="text-2xl text-center">You're Approved!</AlertDialogTitle>
          <AlertDialogDescription className="text-center text-base">
            Your vendor registration has just been approved by our admin team! You can now log into your dashboard to start receiving leads.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-center mt-6">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
          <Link to="/vendor/login">
            <Button onClick={() => setOpen(false)}>
              Go to Login <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
