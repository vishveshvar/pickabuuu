import { useState, useEffect } from "react";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { MapPin, Clock, ArrowRight, ChevronDown, ChevronUp } from "lucide-react";

interface Job {
  id?: string;
  title: string;
  type: string;
  location: string;
  team: string;
  description: string;
  requirements: string[];
  apply_email?: string | null;
}

const ROLES: Job[] = [
  {
    title: "Product Designer",
    type: "Full-time",
    location: "Chennai / Remote",
    team: "Product",
    description:
      "You will own the end-to-end design of Pickabuuu — from flows and wireframes to the final pixel. We want someone who thinks in systems, sweats the copy, and can tell the difference between a good interaction and a great one. You will work directly with the founder.",
    requirements: [
      "3+ years of product design experience, ideally in consumer apps",
      "Strong Figma skills — components, auto-layout, prototyping",
      "A portfolio that shows taste, not just skill",
      "Comfortable working independently without a design team beneath you",
      "Bonus: you have used a wishlist, a registry, or a gifting app and had opinions about it",
    ],
  },
  {
    title: "Full-Stack Engineer",
    type: "Full-time",
    location: "Chennai / Remote",
    team: "Engineering",
    description:
      "We are a React + Node.js + MySQL stack. You will build new features, improve performance, and keep things clean. We move fast and ship real things. If you are the kind of engineer who pushes back on bad product decisions, you will fit right in.",
    requirements: [
      "3+ years building production web applications",
      "Strong with React, TypeScript, and REST APIs",
      "Comfortable with databases — writing queries, thinking about indexes",
      "You ship with care — tests, error states, mobile responsiveness",
      "Bonus: experience with gifting, e-commerce, or consumer fintech",
    ],
  },
  {
    title: "Growth & Marketing Manager",
    type: "Full-time",
    location: "Chennai / Remote",
    team: "Growth",
    description:
      "Pickabuuu is a product that sells itself once people see it — but they have to see it first. You will own acquisition, referrals, partnerships, and content. You understand Indian social behaviour, WhatsApp virality, and the gifting calendar.",
    requirements: [
      "3+ years in growth, marketing, or community for a consumer product",
      "Strong instincts for organic and earned media over paid",
      "You understand the Indian gifting and celebration context natively",
      "Data-comfortable: you can read a funnel, spot a leak, and fix it",
      "Bonus: you have run a referral or influencer campaign end-to-end",
    ],
  },
  {
    title: "Customer Success Lead",
    type: "Full-time",
    location: "Chennai (preferred)",
    team: "Operations",
    description:
      "You will be the person our users talk to. You handle support, write the FAQs, identify product pain points from real conversations, and translate them into things the team can act on. This role is the connective tissue between our users and our product.",
    requirements: [
      "1+ year in customer support or success at a startup",
      "Excellent written communication in English and Tamil or Hindi",
      "You enjoy talking to users — not just resolving tickets, actually curious",
      "Comfortable with tools like Intercom, Notion, or similar",
      "Bonus: you have planned or been involved in organising a celebration",
    ],
  },
  {
    title: "Content Writer & Storyteller",
    type: "Part-time / Contract",
    location: "Remote",
    team: "Brand",
    description:
      "We need someone who can write about gifting, Indian celebrations, and relationships in a way that makes people feel something. Blog posts, landing page copy, email flows, social captions. You will shape how Pickabuuu sounds to the world.",
    requirements: [
      "A portfolio of writing that is clear, warm, and not generic",
      "Understands the emotional context of Indian celebrations",
      "Can write both long-form editorial and short punchy copy",
      "Self-directed — you can take a brief and run with it",
      "Bonus: you have written for a lifestyle, wedding, or gifting brand",
    ],
  },
  {
    title: "Android / iOS Engineer",
    type: "Full-time",
    location: "Remote",
    team: "Engineering",
    description:
      "We are building the Pickabuuu mobile app and want someone who cares deeply about the native experience. Smooth scrolling, smart offline states, push notifications done right. We are not looking for someone to wrap a web view — we want a real mobile engineer.",
    requirements: [
      "3+ years building native or React Native mobile apps that shipped",
      "Strong understanding of mobile UX patterns — gesture, navigation, states",
      "Experience with push notifications, deep linking, and app store releases",
      "You think about performance and battery impact naturally",
      "Bonus: experience in e-commerce or social apps",
    ],
  },
  {
    title: "Vendor Partnerships Manager",
    type: "Full-time",
    location: "Chennai / Mumbai",
    team: "Partnerships",
    description:
      "Pickabuuu is building a curated vendor directory — photographers, caterers, decorators, planners. You will onboard vendors, manage relationships, and ensure quality. This is a BD and relationship role as much as it is operational.",
    requirements: [
      "2+ years in partnerships, BD, or account management",
      "Strong network in the events, weddings, or celebrations industry",
      "You are persuasive without being pushy — you build trust quickly",
      "Organised, owns follow-ups, does what you say you will do",
      "Bonus: experience with vendor quality assessment or marketplace curation",
    ],
  },
  {
    title: "Data Analyst",
    type: "Part-time / Contract",
    location: "Remote",
    team: "Product",
    description:
      "We have data and we need someone who knows what to do with it. Help us understand where users drop off, which events drive retention, and what gifters care about most. You will translate numbers into product decisions.",
    requirements: [
      "2+ years in analytics for a consumer product",
      "Comfortable with SQL and basic BI tools",
      "You ask 'why' before you build a dashboard",
      "Can communicate findings clearly to non-analysts",
      "Bonus: experience with funnel analysis, cohort analysis, or A/B testing",
    ],
  },
  {
    title: "Social Media Manager",
    type: "Part-time / Contract",
    location: "Remote",
    team: "Brand",
    description:
      "Build Pickabuuu's presence across Instagram, YouTube, and WhatsApp. Create content that celebrates Indian occasions beautifully. This is not a post-every-day role — it is a build-something-worth-following role.",
    requirements: [
      "1+ years managing social for a brand you are proud of",
      "Strong visual instincts — you know what stops the scroll",
      "Understands the Indian celebration and gifting calendar deeply",
      "Can plan, shoot (phone is fine), edit, and schedule independently",
      "Bonus: you have grown a social account from scratch",
    ],
  },
  {
    title: "Intern — Product & Growth",
    type: "Internship (3–6 months)",
    location: "Chennai / Remote",
    team: "Product",
    description:
      "If you are sharp, curious, and want to work on a real product from day one — this is for you. You will get real responsibilities, not just research docs. We hire interns seriously and have converted most of them to full-time.",
    requirements: [
      "Final year student or recent graduate in any field",
      "Strong written and analytical thinking",
      "You have built, launched, or shipped something — anything",
      "Eager to learn, not just to add a line to your LinkedIn",
      "Bonus: you have a strong opinion about gifting in India",
    ],
  },
];

function RoleCard({ role }: { role: Job }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-border rounded-2xl bg-card overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full text-left p-6 flex items-start justify-between gap-4 hover:bg-secondary/30 transition-colors"
      >
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[10px] uppercase tracking-[0.22em] text-accent font-semibold">{role.team}</span>
            <span className="text-muted-foreground/30">·</span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{role.type}</span>
          </div>
          <h3 className="font-display text-xl text-primary">{role.title}</h3>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{role.location}</span>
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{role.type}</span>
          </div>
        </div>
        {open
          ? <ChevronUp className="h-5 w-5 text-muted-foreground shrink-0 mt-1" />
          : <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0 mt-1" />}
      </button>

      {open && (
        <div className="px-6 pb-6 border-t border-border/60 pt-5 space-y-5">
          <p className="text-sm text-foreground/75 leading-relaxed font-light">{role.description}</p>
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-semibold mb-3">What we are looking for</p>
            <ul className="space-y-2">
              {role.requirements.map((req, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/75">
                  <span className="text-accent mt-0.5 shrink-0">♦</span>
                  {req}
                </li>
              ))}
            </ul>
          </div>
          <a href={`mailto:${role.apply_email || "careers@pickabuuu.com"}?subject=Application: ${role.title}`}>
            <Button className="rounded-xl h-10 px-6 text-[11px] font-semibold tracking-[0.2em] uppercase gap-2 bg-accent text-accent-foreground hover:bg-accent/90 shadow-none mt-2">
              Apply for this role <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </a>
        </div>
      )}
    </div>
  );
}

export default function Careers() {
  const [dbJobs, setDbJobs] = useState<Job[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Admin-posted jobs take over once any exist; otherwise show the built-in roles.
  useEffect(() => {
    api.get<Job[]>("/jobs").then(j => setDbJobs(j ?? [])).catch(() => {}).finally(() => setLoaded(true));
  }, []);

  const roles: Job[] = dbJobs.length ? dbJobs : ROLES;

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Careers at Pickabuuu"
        description="Help us make gifting more joyful across India. See open roles at Pickabuuu."
      />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl py-20 md:py-24 text-center relative">
          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
          <p className="text-[10px] uppercase tracking-[0.38em] text-primary-foreground/50 mb-5">
            Join us
          </p>
          <h1 className="text-primary-foreground leading-tight mb-5">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">Join our</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">team.</span>
          </h1>
          <p className="text-primary-foreground/60 font-light text-base max-w-lg mx-auto">
            We are a small team building something India has never had. If you want to work on a real product, with real users, for celebrations that actually matter — read on.
          </p>
          <div className="flex items-center justify-center gap-5 mt-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
        </div>
      </section>

      {/* Values strip */}
      <section className="border-b border-border bg-card">
        <div className="container max-w-5xl py-10">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
            {[
              { label: "Small team", body: "Everyone ships. No one is just a meeting attendee." },
              { label: "Real product", body: "Real users, real celebrations, real stakes." },
              { label: "Built in India", body: "For the country that celebrates the most." },
            ].map(v => (
              <div key={v.label}>
                <p className="font-display text-lg text-primary mb-1">{v.label}</p>
                <p className="text-sm text-muted-foreground font-light">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Open roles */}
      <section className="container max-w-3xl py-12 md:py-20">
        <div className="mb-10">
          <p className="text-[10px] uppercase tracking-[0.32em] text-accent mb-2">Open positions</p>
          <h2 className="font-display text-3xl md:text-4xl text-primary">Current openings</h2>
        </div>
        {!loaded ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <div key={i} className="h-24 rounded-2xl bg-secondary/40 animate-pulse" />)}
          </div>
        ) : (
          <div className="space-y-4">
            {roles.map((role, i) => (
              <RoleCard key={role.id ?? i} role={role} />
            ))}
          </div>
        )}
      </section>

      {/* General apply */}
      <section className="border-t border-border bg-card">
        <div className="container max-w-3xl py-16 text-center">
          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-14" style={{ background: "hsl(var(--accent)/0.4)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-14" style={{ background: "hsl(var(--accent)/0.4)" }} />
          </div>
          <h2 className="font-display text-2xl text-primary mb-3">Don't see your role?</h2>
          <p className="text-muted-foreground font-light text-sm mb-6 max-w-md mx-auto">
            We hire for mindset as much as skill. If you believe in what we are building and think you belong here, send your resume anyway.
          </p>
          <a href="mailto:careers@pickabuuu.com?subject=General Application — Pickabuuu">
            <Button className="rounded-xl h-11 px-8 text-[11px] font-semibold tracking-[0.22em] uppercase gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-none">
              Send your resume <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </a>
          <p className="text-[11px] text-muted-foreground mt-4">careers@pickabuuu.com</p>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
