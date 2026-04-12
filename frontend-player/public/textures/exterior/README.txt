Drop-in texture pack folder for AgeOnline map.

If `sheet.png` exists in this folder, the client uses it directly as a terrain atlas.
Current atlas slices are configured in `frontend/src/MapViewer.tsx`.

If you buy/download the external pack, export or copy files here using these exact names:
- plain.png (or plain.svg)
- forest.png (or forest.svg)
- highland.png (or highland.svg)
- river.png (or river.svg)
- sea.png (or sea.svg)

Resolution tip:
- Prefer seamless 64x64 or 128x128 textures.

Runtime selection order in the client:
1) /textures/exterior/*.png then /textures/exterior/*.svg
2) /textures/medieval/*.svg
3) /textures/8bit/*.svg

So once these 5 files exist with matching names, the map will use them automatically.
