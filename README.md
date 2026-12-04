# ABDM — Social Media Post Hub (DNH & DD)

Zero-cost, mobile-first showcase of official **Ayushman Bharat Digital Mission (U.T. of Dadra and Nagar Haveli and Daman and Diu)** posts across **Instagram**, **X**, **Facebook**, and **LinkedIn**.

## How to Update Posts (Past & Day-to-Day)
1. **Via Excel (`data/social_posts.xlsx`):**
   - Open `data/social_posts.xlsx` -> `Posts` sheet (`Date`, `Platform`, `Post URL`, `Title`, `Campaign`, `Caption`, `Image URL`, `Embed URL`).
   - Add rows for past or new posts and commit/push `data/social_posts.xlsx` to GitHub.
   - Update your 4 official page URLs in the `Channels` sheet (`Instagram`, `X`, `Facebook`, `LinkedIn`).
2. **Via Admin Login in Browser:**
   - Sign in with the same Admin credentials (`Atulsharma`).
   - Use **Quick Add Social Media Post** (auto-detects platform from URL) or edit Channel Links, then click **Download Excel for GitHub** and replace `data/social_posts.xlsx`.

## Local Usage
Double-click `Start_Hub.bat` (opens `http://localhost:8092`) or host directly on **GitHub Pages** (`main` / `(root)`).
