import { Link } from "react-router-dom";
import { BRAND } from "@/lib/constants";
import logoSrc from "@/assets/Colored_white.png";

const SOCIALS = [
  {
    href: "https://www.instagram.com/pickabuuugifts/", label: "Instagram",
    path: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z",
  },
  {
    href: "https://www.facebook.com/pickabuuugifts/", label: "Facebook",
    path: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z",
  },
  {
    href: "https://www.youtube.com/@pickabuuugifts", label: "YouTube",
    path: "M23.495 6.205a3.007 3.007 0 0 0-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 0 0 .527 6.205a31.247 31.247 0 0 0-.522 5.805 31.247 31.247 0 0 0 .522 5.783 3.007 3.007 0 0 0 2.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 0 0 2.088-2.088 31.247 31.247 0 0 0 .5-5.783 31.247 31.247 0 0 0-.5-5.805zM9.609 15.601V8.408l6.264 3.602z",
  },
  {
    href: "https://x.com/pickabuuugifts", label: "X / Twitter",
    path: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
  },
];

export function SiteFooter() {
  return (
    <footer id="footer" className="pt-16 pb-12" style={{ backgroundColor: "hsl(351, 84%, 13%)", color: "white" }}>
      <div className="container w-full max-w-[1400px] mx-auto px-6 md:px-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-8 md:gap-6 text-sm">

          {/* Brand col — spans 2 on md */}
          <div className="md:col-span-2 md:pr-6">
            <Link to="/" aria-label={BRAND.name}>
              <img src={logoSrc} alt={BRAND.name} className="h-[28px] md:h-[34px] w-auto mb-6 select-none" />
            </Link>
            <p className="font-light leading-relaxed max-w-xs" style={{ color: "rgba(255,255,255,0.7)" }}>
              Wishlists for the celebrations that matter: birthdays, weddings, Diwali, and every Indian occasion in between.
            </p>
            <div className="flex items-center gap-2 mt-5 flex-wrap">
              {SOCIALS.map(({ href, label, path }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="h-9 w-9 rounded-[10px] flex items-center justify-center transition"
                  style={{ backgroundColor: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.7)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.2)"; e.currentTarget.style.color = "#fff"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.1)"; e.currentTarget.style.color = "rgba(255,255,255,0.7)"; }}
                >
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden>
                    <path d={path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Celebrations & Occasions */}
          <div>
            <div className="text-[10px] uppercase tracking-[0.28em] font-semibold mb-4 text-[#C4933A]">Celebrations</div>
            <ul className="space-y-2.5" style={{ color: "rgba(255,255,255,0.75)" }}>
              <li><Link to="/occasions/wedding" className="hover:text-white transition-colors">Wedding Registry</Link></li>
              <li><Link to="/occasions/baby-shower" className="hover:text-white transition-colors">Baby Shower</Link></li>
              <li><Link to="/occasions/housewarming" className="hover:text-white transition-colors">Housewarming</Link></li>
              <li><Link to="/occasions/birthday" className="hover:text-white transition-colors">Birthday Wishlist</Link></li>
              <li><Link to="/occasions/anniversary" className="hover:text-white transition-colors">Anniversary</Link></li>
              <li><Link to="/occasions" className="hover:text-white transition-colors">All Occasions →</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <div className="text-[10px] uppercase tracking-[0.28em] font-semibold mb-4 text-[#C4933A]">Company</div>
            <ul className="space-y-2.5" style={{ color: "rgba(255,255,255,0.75)" }}>
              <li><Link to="/about" className="hover:text-white transition-colors">Our Story</Link></li>
              <li><Link to="/reviews" className="hover:text-white transition-colors">Reviews</Link></li>
              <li><Link to="/blog" className="hover:text-white transition-colors">Blog</Link></li>
              <li><Link to="/careers" className="hover:text-white transition-colors">Careers</Link></li>
              <li>
                <a href="mailto:support@pickabuuu.com" className="hover:text-white transition-colors">
                  Contact us
                </a>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <div className="text-[10px] uppercase tracking-[0.28em] font-semibold mb-4 text-[#C4933A]">Resources</div>
            <ul className="space-y-2.5" style={{ color: "rgba(255,255,255,0.75)" }}>
              <li><Link to="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white transition-colors">How It Works</Link></li>
              <li><Link to="/gifting-trends-india" className="hover:text-white transition-colors">Trends</Link></li>
              <li><Link to="/compare" className="hover:text-white transition-colors">Compare Alternatives</Link></li>
              <li><Link to="/credits#faq" className="hover:text-white transition-colors">FAQ</Link></li>
              <li><Link to="/discover" className="hover:text-white transition-colors">Discover</Link></li>
              <li><Link to="/vendors" className="hover:text-white transition-colors">Vendors</Link></li>
              <li><Link to="/planner" className="hover:text-white transition-colors">Event Planner</Link></li>
              <li><span style={{ color: "rgba(255,255,255,0.5)" }}>Mobile App <span className="text-[10px]">(coming soon)</span></span></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <div className="text-[10px] uppercase tracking-[0.28em] font-semibold mb-4 text-[#C4933A]">Legal</div>
            <ul className="space-y-2.5" style={{ color: "rgba(255,255,255,0.75)" }}>
              <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white transition-colors">Terms &amp; Agreement</Link></li>
              <li><Link to="/grievance" className="hover:text-white transition-colors">Grievance Redressal</Link></li>
            </ul>
          </div>
        </div>
        <div className="my-12 h-px w-full md:w-[70%] md:ml-auto" style={{ background: "hsl(var(--accent)/0.35)" }} />

        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.5)" }}>
          <span className="uppercase tracking-[0.22em]">&copy; {new Date().getFullYear()} {BRAND.name} &mdash; Crafted in India</span>
          <span className="text-xs normal-case tracking-normal">
            Designed &amp; built by{" "}
            <a href="https://theeyelevelstudio.com/" target="_blank" rel="noopener noreferrer" className="transition-colors text-[#C4933A]">Eyelevel Growth Studio</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
