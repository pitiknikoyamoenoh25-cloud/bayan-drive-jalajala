# Bayan Drive: Jala-Jala — 3D Android PWA

This is an early **3D open-world driving prototype** using Three.js. It replaces the old flat map/car marker with a third-person 3D scene, a modeled vehicle, procedural houses, tropical trees, roads, and touch controls.

## Important scope note
The current 3D scene is a **fictional/procedural Jala-Jala-inspired prototype**, not yet a geographically accurate 1:1 reconstruction of every Jala-Jala road, building, and barangay. The barangay selector currently sets a destination marker and label; it does not provide GPS-accurate navigation or real-world route guidance. The environment uses generated roads and buildings. A later map-data pass is needed to align roads/buildings to verified OpenStreetMap or other properly licensed GIS data.

The visuals aim for a mobile-friendly semi-realistic style, not GTA 5 fidelity. Detailed assets, textures, traffic, pedestrians, missions, collisions, and exact local landmarks are not included yet.

## Upload from Android to GitHub
1. Extract the ZIP on Android.
2. Open the extracted `bayan-drive-jalajala` folder.
3. Upload the **contents** of that folder to the root of your GitHub repository.
4. Confirm that `index.html`, `package.json`, `src/`, and `public/` are directly visible in the repository root.
5. Commit the upload.

## Deploy on Vercel
Import the GitHub repository into Vercel. Use:
- Framework Preset: **Vite**
- Install Command: `npm install`
- Build Command: `npm run build`
- Output Directory: `dist`

Then deploy. If the existing Vercel project is already connected to the same GitHub repository, a new commit should trigger a deployment automatically.

## Install on Android
Open the deployed HTTPS Vercel URL in Chrome, open the three-dot menu, and choose **Install app** or **Add to Home screen**.

## Controls
- Hold left/right buttons to steer.
- Hold Accelerate to move forward.
- Hold Brake/Reverse to slow down and reverse.
- Keyboard: W/Up, S/Down, A/Left, D/Right.

## Development
```bash
npm install
npm run dev
npm run build
```

This project uses Three.js and Vite. It is a PWA, not a native APK. A 3D scene requires a capable device and may run at reduced detail on older phones/tablets.
