import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function Privacy() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo
        title="Privacy Policy"
        description="How Pickabuuu collects, uses and protects your personal data."
      />
      <SiteHeader />
      <article className="container max-w-3xl py-16 md:py-24 prose-base">
        <div className="text-[11px] uppercase tracking-[0.32em] text-accent mb-3">Pickabuuu</div>
        <h1 className="font-display text-4xl md:text-5xl mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground mb-10">Effective: {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>

        <Section title="1. Who we are">
          <p>Pickabuuu (“we”, “us”) is a wishlist platform that lets people share gift wishes with friends and family for life’s celebrations. This policy explains what personal information we collect, how we use it, and the choices you have. We comply with applicable Indian law including the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023 (DPDP Act).</p>
        </Section>

        <Section title="2. Information we collect">
          <ul>
            <li><b>Account data:</b> name, email, phone (optional), city, profile photo.</li>
            <li><b>Wishlist content:</b> event details, wish items, photos, messages, links you add.</li>
            <li><b>Gifter data:</b> name, email, phone, optional shipping city, gift commitments and messages.</li>
            <li><b>Engagement data:</b> page views, RSVP status, cheers (after approval), commitments.</li>
            <li><b>Technical data:</b> IP-derived city (hashed), device identifier (for passcode rate-limiting), browser type.</li>
          </ul>
        </Section>

        <Section title="3. How we use your information">
          <ul>
            <li>To create, host and display your wishlist on the link you choose.</li>
            <li>To let gifters commit to items, send notes and request your shipping address (only if you allow it).</li>
            <li>To send transactional emails (verification, password reset, gift reminders, thank-you nudges).</li>
            <li>To moderate user-generated content (messages, item descriptions) for harmful, illegal or offensive material.</li>
            <li>To improve product features and surface relevant gift recommendations.</li>
          </ul>
        </Section>

        <Section title="4. Sharing">
          <p>We never sell personal data. We share data only with: (a) infrastructure providers strictly to operate the service (database, email, payments); (b) law enforcement where required by valid Indian law; (c) third parties only with your explicit consent. Wishlist owners control who sees their wishlist via public, unlisted or private (passcode) modes.</p>
        </Section>

        <Section title="5. Storage &amp; security">
          <p>Data is hosted on managed infrastructure with encryption in transit and at rest. Access is restricted via role-based permissions and database-level row security. Passcodes for private wishlists are stored as one-way bcrypt hashes; we cannot read them back.</p>
        </Section>

        <Section title="6. Your rights">
          <p>You may at any time: access your data, correct inaccuracies, delete your account, or withdraw consent. Email <a className="text-primary hover:underline" href="mailto:support@pickabuuu.app">support@pickabuuu.app</a>. We action verified requests within 30 days.</p>
        </Section>

        <Section title="7. Children">
          <p>Pickabuuu is not intended for users under 18. Adults may create wishlists on behalf of minors (e.g. baby showers, first birthdays); the adult is the data controller for that content.</p>
        </Section>

        <Section title="8. Cookies &amp; analytics">
          <p>We use first-party cookies and local storage strictly to keep you signed in, remember preferences, and rate-limit passcode attempts. We do not run third-party advertising trackers.</p>
        </Section>

        <Section title="9. Grievance Officer (India)">
          <p>In line with the Information Technology (Intermediary Guidelines) Rules, 2021, our designated Grievance Officer is reachable at <a className="text-primary hover:underline" href="mailto:support@pickabuuu.app">support@pickabuuu.app</a>. Complaints will be acknowledged within 24 hours and resolved within 15 days.</p>
        </Section>

        <Section title="10. Changes">
          <p>We will update this page when our practices change and notify account holders by email for material updates.</p>
        </Section>
      </article>
      <SiteFooter />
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
