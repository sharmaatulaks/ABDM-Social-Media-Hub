# ABDM Social Media Post Hub — Google Sheets Live Sync Setup

Skip downloading Excel files and pushing to GitHub forever! Once connected, **any post added, edited, or deleted from Admin Login** (or directly in the Google Sheet) appears **instantly in every browser, phone, and computer**.

---

## Step 1: Create the Google Sheet (30 seconds)
1. Open https://sheets.new in Chrome (signed into your Google account).
2. Name the sheet **`ABDM Social Media Posts`**.

## Step 2: Add the Sync Script (1 minute)
1. In the sheet menu, click **Extensions → Apps Script**.
2. Delete any placeholder code (`function myFunction() {}`).
3. Open [apps-script/Code.gs](apps-script/Code.gs), copy **everything**, paste it into the Apps Script editor, and press **Ctrl + S** (Save).

## Step 3: Deploy as a Web App (1 minute)
1. Click **Deploy → New deployment** (top right).
2. Click the gear icon next to *Select type* → choose **Web app**.
3. Set:
   - **Description:** `ABDM Social Hub Live Sync`
   - **Execute as:** **Me**
   - **Who has access:** **Anyone**
4. Click **Deploy**.
5. Click **Authorize access** → pick your Google account → click **Advanced → Go to ... (unsafe) → Allow**.
6. Copy the **Web app URL** — it **must end with `/exec`** (not `/edit`).

## Step 4: Connect in the Hub & Push Existing Posts (1 minute)
1. Open **ABDM Social Media Hub** → click **Admin Login**.
2. Inside the **Google Sheet Live Cloud Sync** box:
   - Paste your `/exec` URL.
   - Enter the **Admin Secret Key** (default: `Admin@2026`).
   - Click **Test & Save Connection**.
3. Click **Push All Posts to Sheet** once — all **161 existing posts + 4 channels** automatically populate the Google Sheet!
4. *(Optional but recommended)* Paste your `/exec` URL here in chat so we embed it permanently in GitHub Pages — then **every public visitor on every device** automatically loads live from your Google Sheet!

---

## Security Tip (Optional)
To change the default Admin Secret Key (`Admin@2026`) in Apps Script:
- **Project Settings → Script Properties → Add script property**
  - Property: `SOCIAL_HUB_ADMIN_SECRET`
  - Value: *your secret key*
- Re-use that new key inside the Hub Admin panel.

> **Fallback safety:** `data/social_posts.xlsx` remains in the GitHub repo as a backup copy in case Google Sheets is ever unreachable.
