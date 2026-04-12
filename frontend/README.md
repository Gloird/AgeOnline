# Frontend — React + Vite PWA PoC

Install and run locally:

```powershell
cd frontend
npm install
npm run dev
```

This is a minimal Proof-of-Concept UI for AgeOnline (castle view). We'll extend it with i18n, PWA support and PixiJS map later.

## Map texture packs

The map renderer auto-selects textures in this order:

1. `/public/textures/exterior/*.png`
2. `/public/textures/medieval/*.svg`
3. `/public/textures/8bit/*.svg`

To use an external pack (for example from itch.io), place these files in `public/textures/exterior/`:

- `plain.png`
- `forest.png`
- `highland.png`
- `river.png`
- `sea.png`

Use seamless textures (64x64 or 128x128 recommended) for clean repetition on large areas.
