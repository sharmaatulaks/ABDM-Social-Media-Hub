# ABDM Social Media Post Hub — User Guide

This guide explains how to add historical and day-to-day posts using **Bulk Excel Upload** or **Bulk Paste**, and how automatic verification works.

---

## 1. Quick Overview: How Data Is Loaded
- Public visitors always see the posts saved in **`data/social_posts.xlsx`** (in the GitHub repository / toolkit folder).
- When you sign in via **Admin Login** (top right), any posts you add or import are saved temporarily in your browser draft so you can preview them before exporting.
- To publish updates permanently for everyone on GitHub Pages, click **Download Excel for GitHub**, replace `data/social_posts.xlsx`, and push to GitHub.

---

## 2. Method A: Bulk Upload Using Excel (Recommended for Past Posts)
1. Click **Admin Login** (top right) and sign in.
2. In the **Admin Post Manager** panel, click **Sample Excel** to download `Sample_Bulk_Social_Posts.xlsx`.
3. Open the Excel file. Only two columns are mandatory:
   - **`Platform`**: `X`, `Instagram`, `Facebook`, or `LinkedIn`
   - **`Post URL`**: Full post link
   *(Optional columns: `Date`, `Title`, `Campaign`, `Caption`, `Image URL`, `Embed URL`)*
4. Save your Excel file.
5. Click **Import Excel** in the Admin panel and select your file.
6. The toolkit will automatically:
   - Verify **Dates** from **Instagram**, **X**, and **LinkedIn** post URLs.
   - Fetch **Title, Caption, and Campaign** automatically for **X (Twitter)** posts.
   - Extract **Title and Campaign** from **LinkedIn** post URLs when a topic slug is present.
   - Keep/use your Excel **Title, Date, and Campaign** for **Instagram** and **Facebook** *(see Section 4 below for why)*.
7. Click **Download Excel for GitHub**, save it as `data/social_posts.xlsx`, and commit/push to GitHub.

---

## 3. Method B: Bulk Paste Links (No Excel Needed)
1. Sign in via **Admin Login**.
2. Scroll to **Bulk Add Post Links (Auto-Verify Date from Handle/URL)**.
3. Paste multiple links (one URL per line).
4. *(Optional)* Enter a default Campaign tag (e.g., `IEC` or `ABHA`).
5. Click **Verify Links, Dates & Titles**.
6. A verification table appears:
   - **X** rows auto-fill Date, Title, and Campaign.
   - **Instagram** rows auto-fill Date; edit the **Title** & **Campaign** inline right in the table.
   - **Facebook** rows allow inline editing of **Date**, **Title**, and **Campaign**.
7. Click **Add Selected Posts to Feed**, then click **Download Excel for GitHub** when ready to publish.

---

## 4. Why Instagram & Facebook Show Manual Titles Unless Typed
- **X (Twitter):** Provides an official public oEmbed endpoint that works without login, so **Date + Title + Caption + Campaign** verify automatically.
- **Instagram:** The URL shortcode (e.g., `DgJ5wifRSyh`) encodes the exact **publish date (`25 Nov 2026`)**, so the Date verifies automatically. However, Meta blocks unauthenticated reading of Instagram Reels/Post captions without a paid/approved Meta App token — so if `Title` is left blank in Excel, it falls back to `"Instagram Post"` (or `"ABDM DNH & DD Instagram Reel"` if set in sample data) until you type the Title in Excel or the Bulk table.
- **Facebook:** `/share/v/...` links block unauthenticated lookup completely (`HTTP 400` / login wall), so Date, Title, and Campaign are entered in Excel or inline.
- **LinkedIn:** Decodes **Date** from Activity/Share IDs and extracts **Title/Campaign** from readable URL slugs (`/posts/handle_topic-activity-...`).

> **Tip if you still see an old title on your screen:**
> If you previously edited posts while logged in as Admin, your browser may still be showing your local browser draft. Click **Reload Saved Data** inside the Admin panel (or sign out and hard-refresh with `Ctrl + F5`) to load the fresh `data/social_posts.xlsx`.
