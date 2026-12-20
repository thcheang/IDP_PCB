# Publishing This Repository to GitHub (Private First)

This folder is already cleaned (no personal names, no student IDs, no JLCPCB order tokens, and no `node_modules` or LTspice `.raw` files).

---

## Step 1: Create a **Private** Repository on GitHub
1. Sign in to GitHub and click **+ → New repository**.
2. Enter a repository name, e.g. `wm2-wastewater-sensor-pcb-v2.1`.
3. Select **Private** (recommended until course grading is complete).
4. Leave **"Add a README"**, **".gitignore"**, and **"Choose a license"** **UNCHECKED** (this folder already includes all three).
5. Click **Create repository**.

---

## Step 2: Optional — Keep Your Git Commit Email Private
Before committing, if you don't want your real email or full name inside Git commit metadata:
1. On GitHub go to **Settings → Emails** and turn on **Keep my email addresses private** (copy your `<id>+<username>@users.noreply.github.com` address).
2. Run inside this folder:
```powershell
git config user.name "your-github-username"
git config user.email "your-noreply@users.noreply.github.com"
```

---

## Step 3: Commit & Push to Your Private Repo
Open PowerShell inside this folder and run:
```powershell
git branch -M main
git add .
git commit -m "Initial commit: WM2 Sensor PCB Rev 2.1 hardware, LTspice sims, and 3D bench test guide"
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

---

## Step 4: Later — Switch to Public & Enable Live 3D Web App (GitHub Pages)
When you are ready to share your project publicly (or if you have GitHub Pro / GitHub Student Developer Pack for Private Pages):
1. Go to **Repo Settings → General → Danger Zone → Change visibility → Public** (when ready).
2. Go to **Repo Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Go to **Actions → Deploy Interactive 3D Bench Test Guide to GitHub Pages → Run workflow** (or push any update to `web-test-guide/`).
4. Within ~1 minute, your interactive 3D PCB Bench Test Guide will be live at:
   `https://<your-username>.github.io/<your-repo-name>/`
5. Add that live link near the top of `README.md`!
