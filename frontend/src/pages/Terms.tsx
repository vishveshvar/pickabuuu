import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function Terms() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo
        title="Terms of Service"
        description="Read the terms and conditions for using Pickabuuu."
      />
      <SiteHeader />
      <article className="container max-w-3xl py-16 md:py-24">
        <div className="text-[11px] uppercase tracking-[0.32em] text-accent mb-3">Pickabuuu</div>
        <h1 className="font-display text-4xl md:text-5xl mb-2">Terms &amp; Agreement</h1>
        <p className="text-sm text-muted-foreground mb-10">Effective: {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>

        <S title="1. Acceptance">
          By creating an account or using Pickabuuu, you agree to these Terms and our <a className="text-primary hover:underline" href="/privacy">Privacy Policy</a>. If you do not agree, please do not use the service.
        </S>

        <S title="2. Eligibility">
          You must be at least 18 years old and able to enter a binding contract under Indian law. Adults may create wishlists on behalf of minors in their care; the adult remains responsible for the content.
        </S>

        <S title="3. Your account">
          You are responsible for the accuracy of your information and for all activity on your account. Notify us immediately if you suspect unauthorised access.
        </S>

        <S title="4. Acceptable use">
          You agree not to upload or share content that is unlawful, hateful, defamatory, obscene, infringes intellectual-property rights, promotes self-harm or violence, or solicits gifts of illegal goods or services. You may not impersonate others or misuse the service to harass anyone.
        </S>

        <S title="5. Moderation &amp; flagging">
          We use automated and manual moderation. We may remove content, suspend or delete accounts that violate these Terms or applicable law. Wishlist messages from guests are visible publicly only after the wishlist owner approves them.
        </S>

        <S title="6. User-generated content licence">
          You retain ownership of the content you post. You grant Pickabuuu a worldwide, royalty-free licence to host, display, copy and adapt that content solely to operate and improve the service. You are responsible for ensuring you have the rights to anything you upload.
        </S>

        <S title="7. Pricing &amp; plans">
          Pickabuuu offers a free tier (3 wishlists per year) and paid plans: <b>₹299 for 3 listings</b> or <b>₹1,999 for unlimited listings</b>, each valid for one year from purchase. Prices are inclusive of applicable taxes unless stated otherwise. Payments are processed by our payment partner; we do not store your card details.
        </S>

        <S title="8. Refunds">
          Digital plans are non-refundable once any listing has been used. If a charge was made in error, write to <a className="text-primary hover:underline" href="mailto:support@pickabuuu.app">support@pickabuuu.app</a> within 7 days for review.
        </S>

        <S title="9. Gift fulfillment">
          Pickabuuu is a wishlist tool. We do not sell, ship or guarantee any gifts. All gift transactions, including any monetary contributions or shipping arrangements, happen directly between the wishlist owner and the gifter. We are not party to those transactions.
        </S>

        <S title="10. Third-party links">
          Wishlists may contain links to third-party stores. We are not responsible for the content, prices, availability or policies of those sites.
        </S>

        <S title="11. Termination">
          You may delete your account at any time. We may suspend or terminate accounts for violations of these Terms with notice where reasonable.
        </S>

        <S title="12. Limitation of liability">
          To the maximum extent permitted by law, Pickabuuu's total liability for any claim arising from the service is limited to the amount you paid us in the 12 months preceding the claim. We are not liable for indirect, incidental or consequential damages.
        </S>

        <S title="13. Governing law &amp; jurisdiction">
          These Terms are governed by the laws of India. Courts in Bengaluru, Karnataka shall have exclusive jurisdiction over any disputes.
        </S>

        <S title="14. Contact &amp; grievance">
          Grievance Officer: <a className="text-primary hover:underline" href="mailto:support@pickabuuu.app">support@pickabuuu.app</a>. Acknowledgement within 24 hours; resolution within 15 days.
        </S>
      </article>
      <SiteFooter />
    </div>
  );
}

function S({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="font-display text-2xl mb-3">{title}</h2>
      <p className="text-foreground/85 font-light leading-relaxed">{children}</p>
    </section>
  );
}
