# Bayan Drive: Jala-Jala — Android PWA

This project can be deployed to Vercel and installed from Chrome on Android as a Progressive Web App (PWA).

## Upload from Android to GitHub
1. Download and extract this ZIP using your Android file manager (or a ZIP app).
2. Open https://github.com in Chrome and sign in.
3. Create a **Public** repository named `bayan-drive-jalajala`.
4. In the repository choose **Add file → Upload files**. Upload the *contents* of this folder, not the outer folder. `package.json`, `index.html`, `src/`, and `public/` must be at repository root.
5. Commit the files.

If GitHub mobile hides the upload controls, use Chrome menu **⋮ → Desktop site**.

## Deploy to Vercel
1. Open https://vercel.com and sign in with GitHub.
2. Choose **Add New → Project**, import `bayan-drive-jalajala`.
3. Framework: **Vite**; Build Command: `npm run build`; Output Directory: `dist`; Install Command: `npm install`.
4. Press **Deploy** and wait for the deployment to finish.

## Install on Android
1. Open the deployed `https://your-project.vercel.app` URL in **Google Chrome** on Android.
2. Open Chrome **⋮ → Install app** (or **Add to Home screen**, depending on Chrome version).
3. Confirm **Install**. Launch **Bayan Drive** from the home screen.
4. Keep internet access on: map tiles, barangay geocoding, and OSRM road routes are online services.

## PWA notes
- Includes a web app manifest, app icons, standalone display settings, and a service worker.
- The app shell can be cached, but live maps and route services are not offline maps.
- Map tiles are © OpenStreetMap contributors; route requests use the public OSRM demo server. For public/high-volume deployment, use services under their applicable usage policies.
- This is a web app install (PWA), not a native APK.
