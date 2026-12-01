# Solar Mini‑Hub – Shareable 3D Model

This repository contains a static web project for the **Solar Mini‑Hub**. All assets are pure HTML/CSS/JS and can be hosted on any static‑file web host (GitHub Pages, Netlify, Vercel, etc.).

## Quick preview (local)
```powershell
# From the project folder
python -m http.server 8000   # or any static file server you prefer
``` 
Open `http://localhost:8000/3d-model.html` in a browser.

## Deploy to **GitHub Pages**
1. Create a new repository on GitHub (e.g., `username/solar-mini-hub`).
2. Push the entire folder:
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/username/solar-mini-hub.git
git push -u origin main
```
3. In the repository settings, enable **Pages**:
   - Source: `main` branch (root)
   - Save – GitHub will publish the site at:
```
https://username.github.io/solar-mini-hub/3d-model.html
```
Replace `username` with your GitHub username.

## Deploy to **Netlify** (drag‑and‑drop)
1. Sign in at https://app.netlify.com.
2. Click **New site from Git** (or **Deploy manually** → **Drag & drop** the `solar-mini-hub` folder).
3. Netlify will assign a site URL like `https://awesome‑name.netlify.app`.
4. Access the 3‑D model at:
```
https://awesome-name.netlify.app/3d-model.html
```

## Deploy to **Vercel**
1. Install Vercel CLI (`npm i -g vercel`) – optional.
2. Run `vercel` in the project folder and follow prompts.
3. Vercel will give you an HTTPS URL, e.g., `https://solar-mini-hub.vercel.app/3d-model.html`.

## No hard‑coded localhost URLs
All links are relative, so the site works on any host without modification.

---
### Shareable HTTPS link (example)
Once you have deployed, the 3‑D model is reachable at:
```
https://<your‑host>/<repo‑or‑site‑name>/3d-model.html
```
Replace `<your‑host>` and `<repo‑or‑site‑name>` with the values from the hosting service you chose.
