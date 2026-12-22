# Pickabuuu - The Ultimate Exhaustive Manual Testing Guide 🧪🔥

Idhu dhaan oru QA Engineer use pandra level-kku oru Master Test Plan. Indha document-la oru chinna feature kooda miss aaga koodadhu nu ella flows-um in-depth ah cover pannirukken. 

Ovvoru Test Case-kum **Steps** and **Expected Result** (Enna nadakkanum) theliva irukku. 

---

## 1. Authentication System (Auth & Security) 🔐

### Test Case 1.1: New User Registration (Signup)
- **Step 1:** `/auth` page poyi "Sign up" toggle click pannavum.
- **Step 2:** Valid Name, Email, and Password kuduthu register click pannavum.
- **Expected Result:** Account create aagi, dashboard `/dashboard` ku redirect aaganum. Oru welcome toast varanum.

### Test Case 1.2: Registration Negative Test
- **Step 1:** Password-la verum 2 letters mattum adichu Submit pannavum.
- **Expected Result:** "Password must be at least X characters" nu error theliva theriya num. Form submit aaga koodadhu.

### Test Case 1.3: Login
- **Step 1:** Existing account details enter panni login click pannavum.
- **Expected Result:** Dashboard-ku poyi palaya wishlists load aaganum.

### Test Case 1.4: Forgot & Reset Password
- **Step 1:** Login page-la "Forgot password" click panni unga email-a kudukavum.
- **Expected Result:** "Reset link sent" msg varanum. (Supabase email logs la check panni paakavum).

---

## 2. Wishlist Creation Flow (End-to-End) 🎁

### Test Case 2.1: Standard Event Creation
- **Step 1:** Dashboard-la "Create Wishlist" (`/create`) button click pannavum.
- **Step 2:** "Birthday" event select pannanum.
- **Step 3:** Date picker-la next month date select pannanum.
- **Step 4:** Visibility "Public" nu vachi "Create" click pannavum.
- **Expected Result:** Success aagi `/dashboard/list/<id>` (Manage Wishlist) page ku poidanum.

### Test Case 2.2: Custom Event Creation
- **Step 1:** Event list-la "Other" select pannavum.
- **Step 2:** Input box-la "House Warming" nu type pannavum.
- **Expected Result:** Custom name eduthukithu list perfect ah create aaganum.

### Test Case 2.3: Date Validation (Negative)
- **Step 1:** Create wishlist page-la iniku munnadi pona pazhaya date-a select pannanum.
- **Expected Result:** Appadi select panna koodadhu, date picker pazhaya dates-a block/disable panni irukkanum.

---

## 3. Manage Wishlist (Owner Features) 📝

### Test Case 3.1: Add Gift Item
- **Step 1:** Manage list page-la "Add Gift" click pannavum.
- **Step 2:** Item Name (e.g. "iPhone 15"), Price ("80000"), Product Link enter panni "Add" click pannavum.
- **Expected Result:** Item list-la add aagi UI-la card ah theriya num. Total list value update aaganum.

### Test Case 3.2: Edit & Delete Gift Item
- **Step 1:** Add panna item kitta irukka "Edit" click panni price-a maathi save pannavum. 
- **Expected Result:** Price update aaganum.
- **Step 2:** "Delete" icon click panni confirm pannavum.
- **Expected Result:** Item list-la irundhu permanently poyidanum.

### Test Case 3.3: Customize Cover Image
- **Step 1:** "Change Cover" option click panni local image upload pannavum.
- **Expected Result:** Image upload aagi, wishlist header and dashboard card-la theliva theriya num (without cutting - Namba pudhu CSS fix padi!).

### Test Case 3.4: List Settings & Delete
- **Step 1:** Visibility "Public"-la irundhu "Private" ku maathi Save pannavum.
- **Step 2:** Page keela poyi "Delete Wishlist" red button click panni confirm pannavum.
- **Expected Result:** List azhinjidum, user dashboard-ku redirect aaganum.

---

## 4. Public Wishlist & Gifting (Guest Flow) 🛍️

### Test Case 4.1: Access Private List (Negative)
- **Step 1:** Oru Private wishlist link-a copy panni incognito window-la open panni paakavum.
- **Expected Result:** "This list is private" nu error varanum. Items theriya koodadhu.

### Test Case 4.2: Pledge a Gift (Commitment)
- **Step 1:** Public wishlist link-a open panni, oru item mela "I'll get this" click pannavum.
- **Step 2:** Form-la name, email, and "Happy Birthday!" nu message type panni submit pannanum.
- **Expected Result:** Success message varanum. Andha item-la 1 gifted nu maaridum.

### Test Case 4.3: Anonymous Pledging
- **Step 1:** Vera oru item select panni, "Keep it anonymous" tick panni pledge pannanum.
- **Expected Result:** List owner dashboard-la "Someone" or "Anonymous" nu kaatanum, unga real name theriya koodadhu.

---

## 5. Dashboard, Commitments & Notifications 🏠

### Test Case 5.1: Notifications 
- **Step 1:** Dashboard mela irukka Bell icon click panni paakavum.
- **Expected Result:** Guest pledge panna udane "X has gifted you Y" nu notification vandhirukanum.

### Test Case 5.2: Commitments Tab
- **Step 1:** Dashboard-la "Commitments" tab click pannavum.
- **Expected Result:** Neenga mathavangaluku pledge panna gifts list aaganum.

### Test Case 5.3: Thank You Note
- **Step 1:** Manage Wishlist-la yarachum gift commit pannirundha, avangaluku "Send Thank You" click panni msg anupanum.
- **Expected Result:** Note sent successfully nu varanum.

---

## 6. Vendor Management Flow (B2B) 🏪

### Test Case 6.1: Vendor Registration
- **Step 1:** `/vendor/register` poyi Business Name, Contact, Category (Photography, Catering etc.), and City kuduthu signup pannavum.
- **Expected Result:** Account create aagi "Awaiting Approval" dashboard varanum.

### Test Case 6.2: Vendor Profile & Dashboard
- **Step 1:** Admin approve panna piragu `/vendor/dashboard` login pannavum.
- **Step 2:** Cover photo add pandradhu, services description ezhudhuradhu, pricing packages add pandradha test pannavum.
- **Expected Result:** Profile save aagi public vendor directory-la update aaganum.

### Test Case 6.3: Vendor Subscription
- **Step 1:** Vendor dashboard-la Upgrade Plan poyi "Premium" select pannavum.
- **Expected Result:** Stripe payment checkout page open aaganum. (Test mode card pottu success aagudha nu check pannavum).

---

## 7. Event Planner Concept 📋

### Test Case 7.1: Setup Event
- **Step 1:** `/planner/setup` poyi oru Event Name (e.g., "Suresh Wedding") and Budget (Rs.500000) enter pannanum.
- **Expected Result:** Planner dashboard open aagi Overview kaatanum.

### Test Case 7.2: Task & Guest Management
- **Step 1:** Tasks tab-la puthusa "Book DJ" nu task add panni adha "Done" nu mark panni paakavum.
- **Expected Result:** Task strikethrough aagi progress bar move aaganum.
- **Step 2:** Guest list-la oru peru add panni RSVP status "Attending" nu maathi paakavum.

---

## 8. Admin Panel (Super User) Flow 🛡️

### Test Case 8.1: Vendor Approval
- **Step 1:** Admin account vachi `/admin` login pannanum.
- **Step 2:** `/admin/vendors` tab poyi puthusa vandha pending vendor mela "Approve" click pannavum.
- **Expected Result:** Vendor status "Active" aagidum.

### Test Case 8.2: User Moderation
- **Step 1:** `/admin/users` poyi oru spam user-a thedi "Block" or "Delete" click pannavum.
- **Expected Result:** Andha user-aala platform-a thirumba access panna mudiyadhu.

### Test Case 8.3: System Analytics
- **Step 1:** `/admin/overview` and `/admin/analytics` check pannanum.
- **Expected Result:** Total users, total wishlists, revenue graphs ellam proper ah load aagi numbers kaatutha nu paakanum.

---

## 9. Static Pages & Edge Cases 🌐

### Test Case 9.1: Footer Links
- **Step 1:** Home page-oda footer-la ulla `Terms`, `Privacy`, `Contact`, `Grievance`, `Careers` links-a click pannavum.
- **Expected Result:** Correct aana content ulla pages open aaganum (404 error vara koodadhu).

### Test Case 9.2: Mobile Responsiveness
- **Step 1:** Chrome browser-a chinna size aaki (Mobile view), hamburger menu open aagudha, bottom nav theliva work aagudha nu check pannanum. 
- **Step 2:** Grid-la irukka cards 2x2-lerundhu 1 column-ku wrap aagudha nu check pannanum.

---
**Happy Testing! ✅** Indha steps padi oru user-aah, guest-aah, vendor-aah, and admin-aah maari maari ukkandhu system-a fulla test pannidunga!
