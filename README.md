# Flatmates — Interactive 3D Apartment Tour & Shared-Living Dashboard

An architectural 3D promotional website and live interactive browser dashboard for **Flatmates** — a smart shared-living, roommate matching, expense splitting, and household rhythm app.

## Experience Highlights

- **The Resting Portal**: Full-screen `100dvh` 3D entryway (`4B`) backlit by a living warm terracotta-sand `cnoise` shader atmosphere (`#E6D5C3`, `#C86D51`, `#F4EFEA`).
- **One-Take Entrance**: Smooth GSAP camera push across the threshold as the oak doorway swings open, paired with synced lower-left chapter captions.
- **Scroll-Driven "Page Road"**: Three.js `CatmullRomCurve3` spline synchronized with Lenis smooth scroll and GSAP ScrollTrigger across five connected apartment zones (**Entryway** → **Living Room** → **Kitchen** → **Bedroom & Desk** → **Balcony**).
- **3D-Anchored Editorial Cards & Paper Shaders**: World-projected warm-paper cards (powered by `@paper-design/shaders` `PaperTexture` and `Dithering` with `IntersectionObserver` pausing) supporting click-to-focus camera transitions for Vibe Matching, Compatibility Score, Lounge Rules, Splitwise-style Bills & Groceries, Today's Chores, Rent Auto-Split, and Quiet/Guest Mode.
- **360° Room Spin**: Drag horizontally inside any room or toggle **360° Explore** for inertia-damped 360° spherical inspection with seamless scroll-to-resume onto the Page Road.
- **Live Flatmates Network Globe (`cobe`)**: Interactive warm matte charcoal & sand 3D globe in the Balcony landing view and Live Dashboard marking active Indian metro hubs.
- **Custom `.glb`/`.gltf` Room Support**: Configured via `public/models/manifest.json`, `?model=` query param, or the dashboard's **Load Custom .GLB** picker, with a built-in procedural 2BHK interior out of the box.

## Local Development

```bash
npm install
npm run dev
```

Build and lint:

```bash
npm run lint
npm run build
```
