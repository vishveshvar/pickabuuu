import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { vapi, vendorSession } from "@/lib/vendorApi";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, ArrowLeft, CheckCircle, ShieldCheck, Sparkles, CreditCard, Crown, Zap, Rocket, Check, ArrowRight } from "lucide-react";
import { format } from "date-fns";

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function VendorSubscription() {
  const navigate = useNavigate();
  const [vendor, setVendor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!vendorSession.isActive()) {
      navigate("/vendor/login", { replace: true });
      return;
    }
    const fetchVendor = () => {
      vapi.get("/vendor-auth/me")
        .then(v => setVendor(v))
        .catch(() => toast.error("Could not load vendor data"))
        .finally(() => setLoading(false));
    };
    
    fetchVendor();
    const interval = setInterval(fetchVendor, 3000);
    return () => clearInterval(interval);
  }, [navigate]);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleSubscribe = async () => {
    setProcessing(true);
    try {
      const res = await loadRazorpayScript();
      if (!res) {
        toast.error("Razorpay SDK failed to load. Are you online?");
        setProcessing(false);
        return;
      }

      const order = await vapi.post<{ amount: number; currency: string; id: string }>("/subscription/create-order");

      const options = {
        key: "rzp_test_dummy", // Using a dummy key for testing
        amount: order.amount,
        currency: order.currency,
        name: "Pickabuuu",
        description: "Unlimited Leads Yearly Subscription",
        order_id: order.id,
        handler: async function (response: any) {
          try {
            await vapi.post("/subscription/verify-payment", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success("Subscription activated successfully!");
            navigate("/vendor/dashboard");
          } catch (err: any) {
            toast.error(err.message || "Payment verification failed");
          }
        },
        prefill: {
          name: vendor?.business_name,
        },
        theme: {
          color: "#000000",
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function () {
        toast.error("Payment failed or cancelled");
      });
      rzp.open();
    } catch (err: any) {
      toast.error(err.message || "Could not create subscription order");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-background grid place-items-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const isActive = vendor?.subscription_active;
  const endDate = vendor?.subscription_end_date ? new Date(vendor.subscription_end_date) : null;

  return (
    <div className="min-h-screen flex flex-col bg-background relative overflow-hidden font-body text-foreground">
      <Seo title="Subscription - Pickabuuu" noindex />
      
      {/* Dynamic Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] right-[-10%] w-[50rem] h-[50rem] bg-primary/10 rounded-full blur-[120px] animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[-20%] left-[-10%] w-[50rem] h-[50rem] bg-accent/10 rounded-full blur-[120px] animate-pulse" style={{ animationDuration: '10s' }} />
        <div className="absolute top-[20%] left-[20%] w-[30rem] h-[30rem] bg-primary/5 rounded-full blur-[100px]" />
      </div>

      <main className="flex-1 container max-w-5xl py-8 md:py-12 relative z-10 flex flex-col items-center justify-center text-center">
        <button 
          onClick={() => navigate("/vendor/dashboard")}
          className="group flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground font-medium transition-colors mb-8 self-start bg-secondary/30 hover:bg-secondary/60 px-4 py-2 rounded-full border border-border backdrop-blur-md"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" /> Back to Dashboard
        </button>

        {isActive ? (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 max-w-2xl w-full">
             <div className="relative p-1 rounded-[2.5rem] bg-gradient-to-b from-primary/30 to-transparent">
               <div className="bg-card/90 backdrop-blur-xl border border-border text-card-foreground p-10 rounded-[2.4rem] flex flex-col items-center shadow-card">
                 <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
                 <div className="h-24 w-24 bg-gradient-to-br from-primary/10 to-primary/20 rounded-full grid place-items-center mb-6 ring-1 ring-primary/30 relative">
                   <div className="absolute inset-0 rounded-full bg-primary/10 animate-ping" />
                   <CheckCircle className="h-12 w-12 text-primary relative z-10" />
                 </div>
                 <h2 className="text-4xl font-display font-bold mb-4 text-foreground tracking-tight">You're a Pro Member!</h2>
                 <p className="text-lg text-muted-foreground max-w-md mx-auto leading-relaxed">
                   Your profile is supercharged. You have unlimited access to all buyer leads and maximum visibility to couples.
                 </p>
                 {endDate && (
                   <div className="mt-8 px-6 py-3 bg-secondary/50 rounded-full font-medium border border-border text-foreground flex items-center gap-2 shadow-inner">
                     <Sparkles className="h-4 w-4 text-accent" /> Auto-renews on {format(endDate, "MMMM do, yyyy")}
                   </div>
                 )}
               </div>
             </div>
          </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 max-w-[1000px] w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center text-left">
            
            {/* Left Side: Value Proposition */}
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-widest">
                <Crown className="h-3.5 w-3.5" /> Premium Access
              </div>
              <h1 className="font-display text-5xl md:text-6xl text-foreground font-bold leading-[1.1] tracking-tight">
                Supercharge your <span className="text-primary">event business.</span>
              </h1>
              <p className="text-muted-foreground text-lg md:text-xl leading-relaxed max-w-md">
                Stop losing high-quality leads. Upgrade to Pickabuuu Pro and get instant access to every couple looking for your services.
              </p>
              
              <div className="space-y-5">
                {[
                  { icon: Zap, title: "Instant Lead Unlocks", desc: "See phone numbers and emails instantly." },
                  { icon: Rocket, title: "Boosted Visibility", desc: "Rank higher in search results across the platform." },
                  { icon: ShieldCheck, title: "No Hidden Fees", desc: "Cancel anytime with one click. No questions asked." }
                ].map((feature, i) => (
                  <div key={i} className="flex items-start gap-4 animate-in fade-in slide-in-from-left-4" style={{ animationDelay: `${200 + i * 150}ms`, animationFillMode: 'both' }}>
                    <div className="mt-1 h-10 w-10 rounded-2xl bg-secondary border border-border flex items-center justify-center shrink-0 shadow-inner">
                      <feature.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground text-lg">{feature.title}</h3>
                      <p className="text-muted-foreground text-sm mt-0.5 leading-relaxed">{feature.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Side: Pricing Card */}
            <div className="relative group perspective-1000">
              <div className="absolute inset-0 bg-gradient-candy rounded-[3rem] blur-2xl opacity-10 group-hover:opacity-20 transition-opacity duration-500" />
              
              <div className="relative bg-white dark:bg-card border border-border rounded-[3rem] p-8 sm:p-10 shadow-pop transition-transform duration-500 hover:scale-[1.02] text-foreground overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
                
                <div className="flex justify-between items-start mb-8 relative z-10">
                  <div>
                    <h3 className="text-2xl font-display font-bold text-foreground mb-2">Pickabuuu Pro</h3>
                    <p className="text-sm text-muted-foreground">Everything you need to grow.</p>
                  </div>
                  <div className="h-12 w-12 rounded-2xl bg-primary flex items-center justify-center shadow-glow">
                    <Sparkles className="h-6 w-6 text-primary-foreground" />
                  </div>
                </div>
                
                <div className="mb-8 relative z-10">
                  <div className="flex items-baseline gap-2">
                    <span className="text-6xl font-display font-bold text-foreground tracking-tight">₹{vendor?.subscription_base_price_paise ? Math.round(vendor.subscription_base_price_paise / 100) : 299}</span>
                    <span className="text-muted-foreground font-medium text-lg">/ year</span>
                  </div>
                  <div className="text-sm text-muted-foreground mt-2 font-medium">+ 18% GST</div>
                </div>
                
                <div className="space-y-4 mb-10 relative z-10">
                  {[
                    "Unlimited access to all leads",
                    "Premium profile badge",
                    "Priority customer support",
                    "Monthly performance reports"
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <Check className="h-3 w-3 text-primary stroke-[3]" />
                      </div>
                      <span className="text-foreground/90 font-medium">{item}</span>
                    </div>
                  ))}
                </div>
                
                <Button 
                  onClick={handleSubscribe} 
                  disabled={processing}
                  className="w-full h-14 rounded-2xl bg-[#C4933A] text-[hsl(351,84%,13%)] hover:bg-[#b08332] text-lg font-bold shadow-[0_0_40px_rgba(196,147,58,0.3)] hover:shadow-glow transition-all duration-300 gap-2 group/btn relative overflow-hidden z-10"
                >
                  <span className="absolute top-0 bottom-0 w-8 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 animate-shine pointer-events-none" />
                  {processing ? <Loader2 className="h-5 w-5 animate-spin relative z-10" /> : <span className="relative z-10 flex items-center gap-2">Subscribe Now <ArrowRight className="h-5 w-5 group-hover/btn:translate-x-1 transition-transform" /></span>}
                </Button>
                
                <div className="flex items-center justify-center gap-2 mt-6 text-xs font-semibold text-muted-foreground relative z-10">
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" /> Secure payment powered by Razorpay
                </div>
              </div>
            </div>
            
          </div>
        )}
      </main>
    </div>
  );
}
