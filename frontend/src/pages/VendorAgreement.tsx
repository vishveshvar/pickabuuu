import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function VendorAgreement() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Seo title="Vendor Agreement | Pickabuuu" description="Terms and conditions for vendors listing on Pickabuuu." />
      <SiteHeader />
      
      <main className="flex-1 container max-w-3xl py-14">
        <div className="bg-card border border-border rounded-3xl p-8 sm:p-12 shadow-soft">
          <h1 className="font-display text-3xl sm:text-4xl text-primary mb-8">Vendor Agreement</h1>
          
          <div className="prose prose-sm sm:prose-base text-muted-foreground max-w-none">
            <p><strong>Last Updated: {new Date().toLocaleDateString('en-GB')}</strong></p>
            
            <p className="lead">
              Welcome to Pickabuuu! By registering as a vendor and listing your services on our platform, you agree to the following terms and conditions.
            </p>

            <h2 className="text-foreground mt-8 mb-4">1. Account Verification & Accuracy</h2>
            <p>
              You confirm that all information provided during registration (including your business name, contact details, pricing, and portfolio) is accurate, current, and true. Pickabuuu reserves the right to verify this information and suspend or terminate accounts that provide false or misleading details.
            </p>

            <h2 className="text-foreground mt-8 mb-4">2. Listing & Visibility</h2>
            <p>
              <strong>Free Trial Period:</strong> Your listing will go live at no cost for 90 days from the day it is approved. Any enquiries received during this period are free.
            </p>
            <p>
              <strong>Post-Trial Subscription:</strong> After 90 days, continued access to your vendor dashboard and listing visibility will require a monthly subscription. You will be notified at least 30 days prior to any billing and may opt out with no obligation.
            </p>

            <h2 className="text-foreground mt-8 mb-4">3. Customer Communication & Enquiries</h2>
            <p>
              By listing on Pickabuuu, you agree to respond to customer enquiries in a timely and professional manner. Your WhatsApp number and chosen contact preferences will be shared securely with users who match your service offerings.
            </p>

            <h2 className="text-foreground mt-8 mb-4">4. Content & Intellectual Property</h2>
            <p>
              You retain ownership of the images and content you upload. However, by uploading them, you grant Pickabuuu a non-exclusive, worldwide, royalty-free license to use, display, and distribute these materials across our platform and marketing channels to promote your business.
            </p>

            <h2 className="text-foreground mt-8 mb-4">5. Code of Conduct</h2>
            <p>
              Vendors are expected to maintain high standards of professionalism. Any reports of fraudulent activity, harassment, or persistent negative feedback from users may result in immediate suspension or removal from the platform.
            </p>

            <h2 className="text-foreground mt-8 mb-4">6. Changes to Agreement</h2>
            <p>
              Pickabuuu reserves the right to modify these terms at any time. We will notify you of any significant changes via the email address associated with your account.
            </p>
            
            <hr className="my-8 border-border" />
            
            <p className="text-sm">
              If you have any questions about this agreement, please contact our support team on WhatsApp.
            </p>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
