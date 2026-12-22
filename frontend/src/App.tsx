import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { BrowserRouter, Route, Routes, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useEffect, Suspense } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { ErrorBoundary, ErrorTestPage } from "@/components/ErrorBoundary";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import CreateWishlist from "./pages/CreateWishlist";
import Dashboard from "./pages/Dashboard";
import MyLists from "./pages/MyLists";
import ManageWishlist from "./pages/ManageWishlist";
import PublicWishlist from "./pages/PublicWishlist";
import Profile from "./pages/Profile";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Grievance from "./pages/Grievance";
import Admin from "./pages/Admin";
import AdminLogin from "./pages/AdminLogin";
import AdminBlog from "./pages/AdminBlog";
import AdminHistory from "./pages/AdminHistory";
import AdminJobs from "./pages/AdminJobs";
import AdminOverview from "./pages/AdminOverview";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminUsers from "./pages/AdminUsers";
import AdminCommitments from "./pages/AdminCommitments";
import AdminWishlists from "./pages/AdminWishlists";
import AdminModeration from "./pages/AdminModeration";
import AdminOccasions from "./pages/AdminOccasions";
import AdminVendorPricing from "./pages/AdminVendorPricing";
import AdminHealth from "./pages/AdminHealth";
import AdminTeam from "./pages/AdminTeam";
import AdminFeatured from "./pages/AdminFeatured";
import AdminCreditLogs from "./pages/AdminCreditLogs";
import AdminAudit from "./pages/AdminAudit";
import AdminSettings from "./pages/AdminSettings";
import AdminPayments from "./pages/AdminPayments";
import AdminVendors from "./pages/AdminVendors";
import { AdminLayout } from "./components/AdminLayout";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import Pricing from "./pages/Pricing";
import Credits from "./pages/Credits";
import About from "./pages/About";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Reviews from "./pages/Reviews";
import Careers from "./pages/Careers";
import VendorHome from "./pages/VendorHome";
import VendorDirectory from "./pages/VendorDirectory";
import VendorProfile from "./pages/VendorProfile";
import VendorForgotPassword from "./pages/VendorForgotPassword";
import VendorMyProfile from "./pages/VendorMyProfile";
import VendorRegister from "./pages/VendorRegister";
import VendorLogin from "./pages/VendorLogin";
import VendorAccess from "./pages/VendorAccess";
import VendorAgreement from "@/pages/VendorAgreement";
import VendorDashboard from "./pages/VendorDashboard";
import VendorSubscription from "./pages/VendorSubscription";
import VendorStaticPage from "./pages/VendorStaticPage";
import VendorLayout from "./components/VendorLayout";
import PlannerHome from "./pages/PlannerHome";
import PlannerSetup from "./pages/PlannerSetup";
import PlannerDetail from "./pages/PlannerDetail";
import PlanPublic from "./pages/PlanPublic";
import PartnerLanding from "./pages/PartnerLanding";
import Discover from "./pages/Discover";
import HowItWorks from "./pages/HowItWorks";
import Trends from "./pages/Trends";
import Glossary from "./pages/Glossary";
import Compare from "./pages/Compare";
import OccasionLanding from "./pages/OccasionLanding";
import OccasionsDirectory from "./pages/OccasionsDirectory";
import NotFound from "./pages/NotFound.tsx";

import { MaintenanceOverlay } from "./components/MaintenanceOverlay";
import { ShareModal } from "./components/ShareModal";
import { VendorApprovalAlert } from "@/components/VendorApprovalAlert";
import { PageLoader } from "@/components/PageLoader";

const queryClient = new QueryClient();

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 80);
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

// The admin console is served on the admin.* subdomain only. On the main domain
// it's hidden; on localhost/LAN development and DEV mode we still expose it.
const _host = typeof window !== "undefined" ? window.location.hostname : "";
const isAdminHost = _host.split(".")[0] === "admin";
const isLocalhost = _host === "localhost" || _host === "127.0.0.1" || _host.startsWith("192.168.") || _host.startsWith("10.") || _host.startsWith("172.") || import.meta.env.DEV;
const showAdmin = isAdminHost || isLocalhost;

import { useAuth } from "@/hooks/useAuth";

function AdminGuard() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user?.is_admin) {
      if (!pathname.startsWith('/admin')) {
        navigate('/admin', { replace: true });
      }
    }
  }, [user, loading, pathname, navigate]);

  return null;
}

const App = () => (
  <HelmetProvider>
  <ErrorBoundary>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <MaintenanceOverlay />
        <ShareModal />
        <VendorApprovalAlert />
        <ScrollToTop />
        <AuthProvider>
          <AdminGuard />
          {isAdminHost ? (
            // ── admin.pickabuuu.com — the admin console ONLY ──
            <Suspense fallback={<PageLoader />}>
              <Routes>
              <Route path="/" element={<Navigate to="/admin" replace />} />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminOverview />} />
                <Route path="analytics" element={<AdminAnalytics />} />
                <Route path="blog" element={<AdminBlog />} />
              <Route path="history" element={<AdminHistory />} />
                <Route path="jobs" element={<AdminJobs />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="wishlists" element={<AdminWishlists />} />
                <Route path="moderation" element={<AdminModeration />} />
                <Route path="occasions" element={<AdminOccasions />} />
                <Route path="vendor-pricing" element={<AdminVendorPricing />} />
                <Route path="health" element={<AdminHealth />} />
                <Route path="team" element={<AdminTeam />} />
                <Route path="featured" element={<AdminFeatured />} />
                <Route path="credit_logs" element={<AdminCreditLogs />} />
                <Route path="audit" element={<AdminAudit />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="payments" element={<AdminPayments />} />
                <Route path="commitments" element={<AdminCommitments />} />
                <Route path="vendors" element={<AdminVendors />} />
                <Route path=":section" element={<Admin />} />
              </Route>
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
            </Suspense>
          ) : (
          <Suspense fallback={<PageLoader />}>
            <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/auth" element={<Auth />} />
            {/* Friendly aliases — the real auth page is /auth?mode=… */}
            <Route path="/login" element={<Navigate to="/auth?mode=signin" replace />} />
            <Route path="/signin" element={<Navigate to="/auth?mode=signin" replace />} />
            <Route path="/signup" element={<Navigate to="/auth?mode=signup" replace />} />
            <Route path="/register" element={<Navigate to="/auth?mode=signup" replace />} />
            <Route path="/create" element={<CreateWishlist />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/my-lists" element={<MyLists />} />
            <Route path="/dashboard/list/:id" element={<ManageWishlist />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/grievance" element={<Grievance />} />
            {/* Admin is served on the admin.* subdomain. On the main domain it's
                hidden; kept here only for localhost development. */}
            {showAdmin && <Route path="/admin/login" element={<AdminLogin />} />}
            {showAdmin && (
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminOverview />} />
                <Route path="analytics" element={<AdminAnalytics />} />
                <Route path="blog" element={<AdminBlog />} />
                <Route path="history" element={<AdminHistory />} />
                <Route path="jobs" element={<AdminJobs />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="wishlists" element={<AdminWishlists />} />
                <Route path="moderation" element={<AdminModeration />} />
                <Route path="occasions" element={<AdminOccasions />} />
                <Route path="vendor-pricing" element={<AdminVendorPricing />} />
                <Route path="health" element={<AdminHealth />} />
                <Route path="team" element={<AdminTeam />} />
                <Route path="featured" element={<AdminFeatured />} />
                <Route path="credit_logs" element={<AdminCreditLogs />} />
                <Route path="audit" element={<AdminAudit />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="payments" element={<AdminPayments />} />
                <Route path="commitments" element={<AdminCommitments />} />
                <Route path="vendors" element={<AdminVendors />} />
                <Route path=":section" element={<Admin />} />
              </Route>
            )}
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/credits" element={<Credits />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/about" element={<About />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/careers" element={<Careers />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/vendors" element={<VendorHome />} />
            <Route path="/vendors/all" element={<VendorDirectory />} />
            <Route path="/vendors/register" element={<VendorRegister />} />
            <Route path="/vendors/agreement" element={<VendorAgreement />} />
            <Route path="/vendor/login" element={<VendorLogin />} />
            <Route path="/vendor/forgot-password" element={<VendorForgotPassword />} />
            <Route path="/vendor/access" element={<VendorAccess />} />
          <Route element={<VendorLayout />}>
            <Route path="/vendor/dashboard" element={<VendorDashboard />} />
            <Route path="/vendor/subscription" element={<VendorSubscription />} />
            <Route path="/vendor/my-profile" element={<VendorMyProfile />} />
            <Route path="/vendor/pricing" element={<VendorStaticPage />} />
            <Route path="/vendor/success-stories" element={<VendorStaticPage />} />
            <Route path="/vendor/help" element={<VendorStaticPage />} />
            <Route path="/vendor-agreement" element={<VendorStaticPage />} />
            <Route path="/vendor/about" element={<VendorStaticPage />} />
            <Route path="/vendor/blog" element={<VendorStaticPage />} />
            <Route path="/vendor/privacy" element={<VendorStaticPage />} />
            <Route path="/vendor/terms" element={<VendorStaticPage />} />
          </Route>
          <Route path="/vendors/:slug" element={<VendorProfile />} />
            <Route path="/planner" element={<PlannerHome />} />
            <Route path="/planner/new" element={<PlannerSetup />} />
            <Route path="/planner/:slug" element={<PlannerDetail />} />
            <Route path="/plan/:slug" element={<PlanPublic />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="/brands/:platform" element={<PartnerLanding />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/how-to-make-a-gift-registry" element={<HowItWorks />} />
            <Route path="/gifting-trends-india" element={<Trends />} />
            <Route path="/trends" element={<Trends />} />
            <Route path="/gift-registry-guide" element={<Glossary />} />
            <Route path="/glossary" element={<Glossary />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/pickabuuu-vs-alternatives" element={<Compare />} />
            <Route path="/w/:slug" element={<PublicWishlist />} />
            <Route path="/occasions" element={<OccasionsDirectory />} />
            <Route path="/occasions/:slug" element={<OccasionLanding />} />
            <Route path="/error-test" element={<ErrorTestPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          )}
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ErrorBoundary>
  </HelmetProvider>
);

export default App;
