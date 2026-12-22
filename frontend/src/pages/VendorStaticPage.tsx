import { Seo } from "@/components/Seo";
import { useLocation } from "react-router-dom";

export default function VendorStaticPage() {
  const { pathname } = useLocation();
  
  let title = "Page Not Found";
  let subtitle = "";
  let content: React.ReactNode = <p>The page you are looking for does not exist.</p>;

  if (pathname.includes("pricing")) {
    title = "Pricing & Plans";
    subtitle = "Simple, transparent pricing for event professionals.";
    content = (
      <>
        <Section title="1. The 'Pay Per Lead' Philosophy">
          <p>Traditional event directories force you to pay massive annual subscription fees upfront, regardless of whether you get business from them or not. We believe that is fundamentally unfair. At Pickabuuu, we have eliminated subscription fees entirely. You only pay when you see a verified lead that matches your exact criteria. If you don't use the platform for a month, you pay zero.</p>
        </Section>
        <Section title="2. How Lead Pricing Works">
          <p>Every lead generated on Pickabuuu is verified through a strict OTP process. The cost to unlock a lead is dynamically calculated based on the client's stated budget, the scale of the event, and the category of service required. For example, a high-budget wedding photography lead will cost more to unlock than a small birthday party catering lead. Lead prices typically range from ₹50 to ₹500.</p>
        </Section>
        <Section title="3. The Wallet System">
          <p>To keep transactions smooth and instantaneous, Pickabuuu operates on a Wallet system. You load your wallet with prepaid credits (1 Credit = ₹1). When you choose to unlock a lead, the specific cost is deducted from your wallet balance. You can recharge your wallet via UPI, Credit Card, or Net Banking at any time. We frequently run top-up offers—for instance, adding ₹5000 to your wallet might yield ₹6000 in credits.</p>
        </Section>
        <Section title="4. Fair Refund Policy">
          <p>We know that despite our best verification efforts, some leads may turn out to be uncontactable. If you unlock a lead and find that the phone number is invalid, or the client denies making the inquiry, you can flag the lead within 48 hours via your dashboard. Our moderation team will investigate, and if verified, 100% of the credits will be refunded to your wallet. No questions asked.</p>
        </Section>
        <Section title="5. Upcoming Premium Tiers">
          <p>While our core platform will always remain Pay-Per-Lead, we are working on introducing optional "Premium Placement" tiers. This will allow high-performing vendors to pay a fixed monthly fee to appear at the absolute top of search results in their city and category, accompanied by a "Verified Plus" badge. This feature is expected to roll out in Q4 2026.</p>
        </Section>
      </>
    );
  } else if (pathname.includes("success-stories")) {
    title = "Success Stories";
    subtitle = "See how vendors are growing their businesses with us.";
    content = (
      <>
        <Section title="Rahul Sharma, RS Photography">
          <blockquote className="border-l-4 border-primary pl-6 py-4 my-6 italic text-lg text-muted-foreground bg-primary/5 rounded-r-xl">
            "Before Pickabuuu, I was spending ₹20,000 a month on social media ads and getting mostly junk inquiries. Now, I spend less than half of that unlocking verified, high-intent leads on Pickabuuu. My bookings have increased by 40%, and my ROI has skyrocketed."
          </blockquote>
          <p>Rahul specializes in intimate weddings and candid photography in Bangalore. By utilizing our granular filtering, he only unlocks leads from clients whose budget matches his premium pricing, ensuring he doesn't waste time negotiating with mismatched prospects.</p>
        </Section>
        <Section title="Anita Desai, The Royal Caterers">
          <blockquote className="border-l-4 border-primary pl-6 py-4 my-6 italic text-lg text-muted-foreground bg-primary/5 rounded-r-xl">
            "The platform's pay-per-lead model is a game changer for small catering businesses like mine. During the off-season, we don't have to worry about paying a fixed monthly platform fee. We just scale our lead generation based on our capacity."
          </blockquote>
          <p>Operating in Mumbai, Anita leverages the wallet system to selectively unlock catering leads that match her capacity and cuisine specialties (specifically, authentic Gujarati and Rajasthani thalis for corporate events).</p>
        </Section>
        <Section title="Karthik & Sons Decorators">
          <blockquote className="border-l-4 border-primary pl-6 py-4 my-6 italic text-lg text-muted-foreground bg-primary/5 rounded-r-xl">
            "The Analytics Dashboard is incredible. Being able to see how many people viewed our profile versus how many inquired helped us realize we needed better cover photos. Once we updated our portfolio, our conversion rate tripled."
          </blockquote>
          <p>A massive event management and decor firm in Chennai, Karthik & Sons uses Pickabuuu not just for lead generation, but as their primary digital storefront, sharing their Pickabuuu profile link directly with prospective clients across Instagram and WhatsApp.</p>
        </Section>
      </>
    );
  } else if (pathname.includes("help")) {
    title = "Vendor Help Center";
    subtitle = "Comprehensive support and FAQs for Pickabuuu Vendors.";
    content = (
      <>
        <Section title="Account Setup & Verification">
          <h3 className="font-bold mt-4 mb-2">How do I verify my business?</h3>
          <p className="mb-4">Go to your Dashboard, navigate to Settings, and upload your business documents (GST Certificate, PAN Card, or MSME Registration). Our moderation team manually reviews every profile to ensure a safe ecosystem for our users. Verification typically takes 24 to 48 hours. Once verified, a blue checkmark will appear next to your business name.</p>
          
          <h3 className="font-bold mt-4 mb-2">Can I list multiple services under one account?</h3>
          <p className="mb-4">Currently, each vendor account is tied to a primary category (e.g., Photography, Catering). If you offer drastically different services (e.g., you own both a Catering company and a separate Photography studio), we recommend creating two distinct profiles to better target the right clientele.</p>
        </Section>
        
        <Section title="Lead Management">
          <h3 className="font-bold mt-4 mb-2">How do I buy leads?</h3>
          <p className="mb-4">Navigate to the "Leads" section in your dashboard. You will see a feed of incoming inquiries in your city. You can preview the client's event type, date, requirements, and budget for free. If it matches your services, click "Unlock Lead" using your wallet balance to reveal their phone number and name.</p>
          
          <h3 className="font-bold mt-4 mb-2">Are leads exclusive to me?</h3>
          <p className="mb-4">To ensure clients get a fair comparison, a single lead can be unlocked by a maximum of 3 vendors. Once 3 vendors have unlocked a specific lead, it is marked as "Sold Out" and removed from the feed. We recommend acting fast when you see a high-value lead.</p>
        </Section>
        
        <Section title="Billing & Refunds">
          <h3 className="font-bold mt-4 mb-2">How do I report a fake or unresponsive lead?</h3>
          <p className="mb-4">If you unlock a lead and the phone number is invalid, or the client explicitly states they never made an inquiry, you can click the "Report Lead" button on the lead details page. You must do this within 48 hours of unlocking. We will verify the claim and refund 100% of the credits back to your wallet.</p>
          
          <h3 className="font-bold mt-4 mb-2">Do wallet credits expire?</h3>
          <p className="mb-4">No. Your purchased wallet credits have lifetime validity. However, promotional or bonus credits granted during special offers may have an expiration date, which will be clearly indicated in your Wallet history.</p>
        </Section>

        <Section title="Contact Support">
          <p>If your issue is not resolved by the FAQs above, our dedicated vendor support team is available Monday to Saturday, 9 AM to 7 PM IST.</p>
          <ul className="list-disc pl-5 mt-4 space-y-2">
            <li><strong>Email:</strong> <a href="mailto:vendorsupport@pickabuuu.app" className="text-primary hover:underline">vendorsupport@pickabuuu.app</a> (Response within 4 hours)</li>
            <li><strong>Phone:</strong> +91 98765 43210 (Direct helpline for verified vendors)</li>
          </ul>
        </Section>
      </>
    );
  } else if (pathname.includes("vendor-agreement")) {
    title = "Vendor Agreement";
    subtitle = `Effective: ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`;
    content = (
      <>
        <Section title="1. Introduction and Scope">
          <p>This Vendor Agreement ("Agreement") forms a legally binding contract between you, the event professional ("Vendor", "you"), and Pickabuuu ("Platform", "we", "us"). By registering a Vendor account, accessing the vendor dashboard, or purchasing wallet credits, you explicitly agree to these terms. If you do not agree to these terms, you may not use the Pickabuuu Vendor platform.</p>
        </Section>
        <Section title="2. Vendor Obligations and Professional Standards">
          <p>As a registered vendor, you represent and warrant that you hold all necessary licenses, permits, and qualifications required to perform the services you advertise. You agree to maintain the highest standards of professionalism and ethical conduct. You must fulfill all commitments made to clients acquired through Pickabuuu. Repeated complaints from clients regarding no-shows, sub-standard service, or unprofessional behavior will result in immediate and permanent suspension of your account without refund of wallet balances.</p>
        </Section>
        <Section title="3. Lead Management, Privacy, and Non-Circumvention">
          <p>Client contact information (including phone numbers and email addresses) unlocked through the platform is strictly confidential. You may use this information solely for the purpose of communicating with the client regarding the specific event they inquired about. You may not share, sell, distribute, or leak client data to any third-party marketing agencies or other vendors. You agree not to use client data for unsolicited marketing campaigns outside the scope of their original inquiry.</p>
        </Section>
        <Section title="4. Content, Portfolio, and Intellectual Property">
          <p>You guarantee that all images, videos, text, logos, and descriptions uploaded to your portfolio are your own exclusive intellectual property, or that you have obtained the explicit, legally binding right to use them for commercial promotion. You agree to indemnify Pickabuuu against any copyright infringement claims arising from content you upload. By uploading content to Pickabuuu, you grant us a non-exclusive, worldwide, royalty-free license to display, reproduce, and use your portfolio content for promotional and marketing purposes related to the Platform.</p>
        </Section>
        <Section title="5. Financial Terms and Taxes">
          <p>All purchases of wallet credits are final. The prices for unlocking leads are dynamic and clearly displayed before you confirm an unlock. You are solely responsible for quoting your own prices to clients and collecting payment directly from them. Pickabuuu does not take a commission on your final booking value. You are solely responsible for all taxes, including GST, applicable to the services you provide to the client.</p>
        </Section>
        <Section title="6. Termination and Dispute Resolution">
          <p>Pickabuuu reserves the right to suspend or terminate your account at our sole discretion if we suspect fraudulent activity, breach of this agreement, or consistent poor performance. In the event of a dispute between you and a client, Pickabuuu may offer mediation, but we are under no legal obligation to do so. Any legal disputes arising from this Agreement shall be subject to the exclusive jurisdiction of the courts in Chennai, Tamil Nadu.</p>
        </Section>
      </>
    );
  } else if (pathname.includes("about")) {
    title = "About Pickabuuu";
    subtitle = "Empowering the next generation of event professionals.";
    content = (
      <>
        <Section title="The Problem We Set Out to Solve">
          <p>Pickabuuu was founded with a single, clear mission: to take the immense stress out of event planning. For families and couples in India, organizing a celebration—be it a wedding, a milestone birthday, or a corporate gala—often involves endless phone calls, haggling, opaque pricing, and chronic uncertainty. We realized that the ecosystem was fundamentally broken, lacking transparency and trust.</p>
        </Section>
        <Section title="Our Solution for Vendor Partners">
          <p>For our Vendor Partners, Pickabuuu is far more than just another online directory; it is a comprehensive business growth engine. We understand the daily struggles you face: the high cost of digital marketing, the frustration of chasing dead-end leads, and the difficulty of standing out in a crowded market.</p>
          <p>Our platform was built to empower you to focus on what you do best—delivering unforgettable, magical experiences to your clients—while we handle the heavy lifting of technology, SEO, and lead generation. By pioneering a transparent Pay-Per-Lead model, we align our success entirely with yours.</p>
        </Section>
        <Section title="Our Vision for the Future">
          <p>Today, Pickabuuu hosts thousands of verified professionals across the country, ranging from boutique cake bakers and intimate candid photographers to grand-scale wedding decorators and premium caterers. As we look towards 2030, our vision is to become the definitive operating system for the Indian events industry. We are building the future of celebrations, and we are absolutely thrilled to have you partner with us on this journey.</p>
        </Section>
      </>
    );
  } else if (pathname.includes("blog")) {
    title = "Vendor Blog & Insights";
    subtitle = "Deep dives, industry trends, and product updates designed to help you succeed.";
    content = (
      <>
        <div className="grid gap-8 mt-8">
          <div className="border border-border/50 rounded-2xl p-8 hover:border-primary/50 transition-colors cursor-pointer group bg-card shadow-sm">
            <span className="text-xs font-bold text-primary tracking-wider uppercase mb-3 block">Marketing Guide • 5 min read</span>
            <h3 className="font-display text-2xl mb-3 group-hover:text-primary transition">The Ultimate Guide to Optimizing Your Pickabuuu Portfolio</h3>
            <p className="text-muted-foreground text-base leading-relaxed mb-4">Your Pickabuuu profile is your digital storefront. Learn how to arrange your gallery, write compelling descriptions, and select cover images that are proven to convert profile views into high-quality inquiries. We analyze data from top-performing vendors to show you exactly what works.</p>
            <span className="text-sm font-medium text-primary flex items-center gap-1 group-hover:underline">Read article &rarr;</span>
          </div>
          <div className="border border-border/50 rounded-2xl p-8 hover:border-primary/50 transition-colors cursor-pointer group bg-card shadow-sm">
            <span className="text-xs font-bold text-primary tracking-wider uppercase mb-3 block">Industry Trends • 8 min read</span>
            <h3 className="font-display text-2xl mb-3 group-hover:text-primary transition">Top Wedding Decor & Catering Trends for 2026</h3>
            <p className="text-muted-foreground text-base leading-relaxed mb-4">The post-pandemic wedding boom has evolved. From sustainable, zero-waste decor materials to hyper-personalized, regional tasting menus, discover what modern Indian couples are actively searching for this season so you can prepare your inventory and update your offerings.</p>
            <span className="text-sm font-medium text-primary flex items-center gap-1 group-hover:underline">Read article &rarr;</span>
          </div>
          <div className="border border-border/50 rounded-2xl p-8 hover:border-primary/50 transition-colors cursor-pointer group bg-card shadow-sm">
            <span className="text-xs font-bold text-primary tracking-wider uppercase mb-3 block">Product Update • 3 min read</span>
            <h3 className="font-display text-2xl mb-3 group-hover:text-primary transition">Introducing the New Vendor Analytics Dashboard</h3>
            <p className="text-muted-foreground text-base leading-relaxed mb-4">We've completely overhauled the Vendor Dashboard. Track your profile views over time, monitor your lead conversion rate, and analyze customer engagement metrics. Understand your ROI better than ever before with our new interactive charts.</p>
            <span className="text-sm font-medium text-primary flex items-center gap-1 group-hover:underline">Read article &rarr;</span>
          </div>
        </div>
      </>
    );
  } else if (pathname.includes("privacy")) {
    title = "Vendor Privacy Policy";
    subtitle = `Effective: ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`;
    content = (
      <>
        <Section title="1. Introduction and Scope">
          <p>Pickabuuu ("we", "us") is committed to protecting the privacy and security of our vendor partners. This Vendor Privacy Policy explicitly explains how we collect, use, process, and share information when you register for, access, or use the Pickabuuu Vendor platform. This policy complies with applicable Indian data protection laws, including the Digital Personal Data Protection Act, 2023.</p>
        </Section>
        <Section title="2. Information We Collect">
          <p>We collect information that you provide directly to us during the registration and onboarding process. This includes:</p>
          <ul className="list-disc pl-5 mt-2 space-y-2">
            <li><strong>Account Data:</strong> Business name, owner name, email address, phone number, and physical business address.</li>
            <li><strong>Verification Data:</strong> Government identifiers strictly for verification purposes, such as GSTIN, PAN, or MSME certificates.</li>
            <li><strong>Profile Content:</strong> Images, videos, descriptions, and pricing information you upload to showcase your services.</li>
            <li><strong>Financial Data:</strong> Bank account details or UPI IDs required for processing refunds or promotional payouts. Note that credit card details for wallet top-ups are handled securely by our payment gateway partners (e.g., Razorpay) and are not stored on our servers.</li>
          </ul>
        </Section>
        <Section title="3. How We Use Your Information">
          <p>We utilize the collected information for the following core purposes:</p>
          <ul className="list-disc pl-5 mt-2 space-y-2">
            <li>To publicly display your business profile and portfolio to prospective clients on the Pickabuuu directory.</li>
            <li>To verify the legitimacy of your business to maintain trust within the ecosystem.</li>
            <li>To send you critical transactional notifications via SMS, WhatsApp, and Email regarding new leads, wallet balances, and account security.</li>
            <li>To provide customer support and respond to your inquiries or dispute resolutions.</li>
            <li>To analyze usage trends and improve the platform's features and user experience.</li>
          </ul>
        </Section>
        <Section title="4. Sharing of Information">
          <p>We maintain strict confidentiality regarding your personal data. We do not sell your data to third-party marketing firms. We only share information in the following circumstances: (a) publicly displaying the business details you explicitly added to your portfolio; (b) sharing necessary data with trusted infrastructure providers (cloud hosting, SMS gateways) strictly to operate the service; (c) complying with valid legal requests or court orders from Indian law enforcement agencies.</p>
        </Section>
        <Section title="5. Data Security and Retention">
          <p>We implement robust, industry-standard security measures including data encryption in transit (HTTPS/TLS) and at rest to protect your account against unauthorized access, alteration, or destruction. We retain your profile data for as long as your account remains active. If you request account deletion, we will purge your personal data within 30 days, retaining only transactional logs required by law for taxation and audit purposes.</p>
        </Section>
        <Section title="6. Your Rights">
          <p>You have the right to access, correct, or update your profile information at any time via the Vendor Dashboard. You also have the right to request the complete deletion of your account and associated data. For any privacy-related concerns or data requests, please contact our Data Protection Officer at <a href="mailto:privacy@pickabuuu.app" className="text-primary hover:underline">privacy@pickabuuu.app</a>.</p>
        </Section>
      </>
    );
  } else if (pathname.includes("terms")) {
    title = "Vendor Terms of Service";
    subtitle = `Effective: ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`;
    content = (
      <>
        <Section title="1. Acceptance of Terms">
          <p>By registering a Pickabuuu Vendor account, you confirm that you have read, understood, and agreed to be bound by these Terms of Service. If you are registering on behalf of a company or legal entity, you represent that you have the authority to bind that entity to these Terms.</p>
        </Section>
        <Section title="2. Account Eligibility and Security">
          <p>You must be at least 18 years of age and operating a legitimate business entity in India to register as a Vendor. You are solely responsible for maintaining the confidentiality of your account credentials (passwords, OTPs). You agree to notify us immediately of any unauthorized use of your account. Pickabuuu will not be liable for any losses caused by unauthorized access to your account.</p>
        </Section>
        <Section title="3. Platform Usage Guidelines">
          <p>You agree to use the platform exclusively for lawful business purposes related to event services. You explicitly agree NOT to:</p>
          <ul className="list-disc pl-5 mt-2 space-y-2">
            <li>Create fake listings or impersonate another business.</li>
            <li>Upload offensive, obscene, or illegal content.</li>
            <li>Use automated scripts, bots, or scraping tools to extract data from the platform.</li>
            <li>Harass, threaten, or abuse clients or Pickabuuu staff.</li>
            <li>Attempt to bypass the wallet system or exploit bugs to acquire free leads.</li>
          </ul>
        </Section>
        <Section title="4. Payments, Credits, and Refunds">
          <p>Wallet credits are purchased in Indian Rupees (INR) and are non-transferable. Credits hold no cash value outside the Pickabuuu platform and cannot be encashed or withdrawn to a bank account under any circumstances. Refunds for invalid leads are issued solely as wallet credits, subject to our verification of the claim within the stipulated 48-hour window.</p>
        </Section>
        <Section title="5. Limitation of Liability and Indemnification">
          <p>Pickabuuu operates solely as a technology facilitator bridging clients and vendors. We are not a party to any contract, agreement, or transaction between you and the client. Pickabuuu makes no guarantees regarding the volume of leads or the conversion rate of those leads. We hold absolutely no liability for any disputes, non-payment by clients, damages, event cancellations, or loss of profits arising from your use of the platform. You agree to indemnify and hold harmless Pickabuuu and its affiliates from any claims arising out of your services provided to the client.</p>
        </Section>
        <Section title="6. Modifications to the Service">
          <p>We reserve the right to modify, suspend, or discontinue any aspect of the platform at any time, including the pricing of leads or the functionality of the dashboard. We will provide reasonable notice for significant changes that impact your usage.</p>
        </Section>
      </>
    );
  }

  return (
    <div className="flex-1 bg-background text-foreground flex flex-col">
      <Seo title={`${title} | Vendor`} />
      <article className="container max-w-3xl py-16 md:py-24 prose-base flex-1">
        <div className="text-[11px] uppercase tracking-[0.32em] text-accent mb-3">Pickabuuu Vendors</div>
        <h1 className="font-display text-4xl md:text-5xl mb-2">{title}</h1>
        <p className="text-sm text-muted-foreground mb-10">{subtitle}</p>
        
        {content}
      </article>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="font-display text-2xl mb-3">{title}</h2>
      <div className="text-foreground/85 font-light leading-relaxed space-y-3">{children}</div>
    </section>
  );
}
