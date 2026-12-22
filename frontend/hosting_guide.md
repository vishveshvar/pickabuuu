# Pikabuu — Complete Hosting & Backend Setup Guide

> Written for a non-developer. Follow each step in order. Takes ~45 minutes total.

---

## 🏗️ The Stack (What We're Using & Why)

| Service | What It Does | Cost | Why |
|---|---|---|---|
| **Supabase** | Database + Auth + File storage | Free → ₹1,800/mo | Already in your code, best for India latency |
| **Vercel** | Hosts your website | Free → ₹1,500/mo | One-click deploys, auto HTTPS, fastest CDN |
| **GitHub** | Stores your code | Free | Bridge between your Mac and Vercel |
| **Razorpay** | Accept payments (credits) | Free + 2% fee | India-first, UPI + cards + netbanking |
| **Resend** | Send emails (reminders, thank-yous) | Free (3k/month) | Best deliverability, simple setup |
| **Cloudflare** | DNS for pikabuu.com | Free | Fast, protects from attacks |

**Total monthly cost to start: ₹0** (free tiers cover ~10,000 users)

---

## STEP 1 — Set Up Supabase (Your Database)

### 1.1 Create Account
1. Go to **supabase.com** → click "Start your project" → sign up with Google
2. Click "New project"
3. Fill in:
   - **Name:** `pikabuu`
   - **Database Password:** Make something strong, save it in Notes
   - Region: `Southeast Asia (Singapore)` ← closest to India
4. Click "Create new project" — wait 2 minutes

### 1.2 Get Your Keys
1. In Supabase, go to **Settings → API**
2. Copy these two values (save them in Notes):
   - `Project URL` → looks like `https://abcxyz.supabase.co`
   - `anon public key` → a long string starting with `eyJ...`

### 1.3 Connect to Your Code
Open the file below and replace the placeholder values:

**File:** `src/integrations/supabase/client.ts`
```
VITE_SUPABASE_URL = your Project URL
VITE_SUPABASE_ANON_KEY = your anon public key
```

Or create a file called `.env.local` in your project root:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...your-key...
```

### 1.4 Run the Database Schema
1. In Supabase, click **SQL Editor** in the left sidebar
2. Click "New query"
3. Copy the entire contents of `database/schema.sql` (created in your folder) and paste it
4. Click **Run** — you'll see "Success" for each table

### 1.5 Set Up Auth Settings
In Supabase → **Authentication → Settings**:
- **Site URL:** `https://pikabuu.com`
- **Redirect URLs:** add `https://pikabuu.com/dashboard` and `http://localhost:8080/dashboard`

---

## STEP 2 — Push Code to GitHub

### 2.1 Create GitHub Account
Go to **github.com** → sign up (free)

### 2.2 Create Repository
1. Click "+" → "New repository"
2. Name: `pikabuu`
3. Private: ✅ Yes
4. Click "Create repository"

### 2.3 Push Your Code
Open Terminal in your project folder and run:
```bash
git init
git add .
git commit -m "Initial Pikabuu commit"
git remote add origin https://github.com/YOUR_USERNAME/pikabuu.git
git push -u origin main
```

---

## STEP 3 — Deploy to Vercel (Your Website Host)

### 3.1 Create Vercel Account
Go to **vercel.com** → "Sign up with GitHub"

### 3.2 Import Project
1. Click "Add New → Project"
2. Find your `pikabuu` repository → click "Import"
3. Framework: Vite (auto-detected)
4. Add Environment Variables:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon key
5. Click **Deploy** — takes ~2 minutes

Your site is now live at `pikabuu.vercel.app` 🎉

### 3.3 Connect pikabuu.com Domain
1. In Vercel project → **Settings → Domains**
2. Add `pikabuu.com`
3. Vercel gives you DNS records to add
4. Go to wherever you bought pikabuu.com (GoDaddy / Namecheap / etc.)
5. Add the records Vercel shows you
6. Wait 10–30 minutes for DNS to propagate

---

## STEP 4 — Set Up Razorpay (Payments)

### 4.1 Create Account
Go to **razorpay.com** → Sign up → Complete KYC (takes 1-2 days)

### 4.2 Get Keys
Dashboard → Settings → API Keys → Generate Test Key:
- `Key ID` → starts with `rzp_test_...`
- `Key Secret`

### 4.3 Add to Vercel
In Vercel → Settings → Environment Variables:
- `VITE_RAZORPAY_KEY_ID` = your Key ID

### 4.4 Go Live
Once KYC is approved, generate Live Keys (same steps, use `rzp_live_...`)

---

## STEP 5 — Set Up Resend (Emails)

### 5.1 Create Account
Go to **resend.com** → Sign up with Google

### 5.2 Add Domain
1. Resend → Domains → Add Domain → enter `pikabuu.com`
2. Add the DNS records they show you to your domain

### 5.3 Create API Key
Resend → API Keys → Create API Key → copy it

### 5.4 Add to Vercel
- `RESEND_API_KEY` = your API key
- `FROM_EMAIL` = `hello@pikabuu.com`

---

## STEP 6 — After Every Code Change

You never need to do anything manually. Just:
```bash
git add .
git commit -m "describe your change"
git push
```
Vercel auto-deploys in ~90 seconds. ✅

---

## 🔐 Admin Panel Access

| Field | Value |
|---|---|
| URL | `pikabuu.com/admin` |
| Email | `demo@pikabuu.com` |
| Password | `Demo@1234` |

> **Important:** Change this password before going live. Tell me when you're ready and I'll add a proper admin auth system.

---

## 📞 Support Contacts

| Issue | Contact |
|---|---|
| Database/Auth | Supabase Discord: discord.supabase.com |
| Hosting/Deployments | Vercel Support: vercel.com/support |
| Payments | Razorpay Support: razorpay.com/support |
| Domain | Your domain registrar |

---

## 🧾 Monthly Cost Estimate

| Users | Supabase | Vercel | Total |
|---|---|---|---|
| 0–500 | Free | Free | **₹0** |
| 500–5,000 | Free | Free | **₹0** |
| 5,000–50,000 | ₹1,800/mo | Free | **₹1,800/mo** |
| 50,000+ | ₹7,000/mo | ₹1,500/mo | **₹8,500/mo** |
