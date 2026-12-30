# AGC: The Open World

[Play AGC in your browser](https://harshkumar1215.github.io/AGC_3D_GAME/) | [Share feedback](https://github.com/Harshkumar1215/AGC_3D_GAME/issues/new?title=Campus%20feedback)

Press **M** for the campus map and **V** to switch views. Use **Pause > Share feedback on GitHub** to suggest a change. Include your device, browser and a screenshot if possible.

## GitHub Pages

The site runs from the root of `main`. After editing source files, run `npm run build` before publishing. Keep `index.html`, `play/` and `public/surfaces/` together. The build also produces a standalone `dist/` folder for static hosting.

## Run

```bash
npm install
npm run dev
```

Open the local Vite URL. Click in the game view to capture the mouse. Use **WASD** to move, **mouse** to orbit, **Shift** to sprint, **Space** to jump, and **Escape** to pause. On touch devices, use the on-screen joystick, camera, jump, sprint, and pause/settings controls. The initial objective is **Reach AGC Main Entrance**; its distance updates from the player's physics position. Settings include Low, Medium, High, and Ultra rendering presets.

## Reference inventory and limits

The supplied front-building photograph is the only accessible visual reference in this workspace. The Google Street View video mentioned in the request was not attached or otherwise available, so frame-by-frame video analysis and verification of the full roadside sequence have not been possible.

Photo-derived features represented in the current scene:

- Large, dark-brown circular AGC sign, copper-brown rim, recreated AGC mark and white lettering.
- Long horizontal brown sign beams, beige facade, striped brown facade piers and dark lower cladding.
- Silver vertical-bar railing, planted garden, palm trees, and paved roadside shoulder.
- A road in front of the building, built as navigable 3D geometry with markings, shoulder, and divider.

The sign lettering/logo and facade details are procedural recreations, not extracted source artwork. Road widths, building dimensions, unseen side/rear faces, surroundings, and the playable area's exact geography are provisional. No HDFC Bank facade or other unverified building has been invented. The current scene does not claim an exact architectural reconstruction.

## Scene layout

Coordinates are approximate, in metres, with the center of the pictured facade at `(0, 0, 0)`. The facade and sign face the positive-Z direction; the roadside exploration area is in front of them. The road runs along the X axis, with carriageways on both sides of the raised median at `z=29`. The player starts on the far-side shoulder at `(0, 0, 61)`, faces the entrance at `(0, 0.9, -8.4)`, and crosses through the median opening centered on `x=0`. The live objective distance is calculated from the Rapier player position to that entrance destination. Highway dimensions and alignment remain provisional until the referenced video is available.

## Project structure

- `src/game/Game.ts` — renderer, loop, camera, physics and graphics presets.
- `src/game/environment.ts` — modular facade, road, railings, vegetation and collision layout.
- `src/game/PlayerController.ts` — procedural student character, movement, jumping and animation.
- `src/game/InputManager.ts` — keyboard, pointer, joystick, sprint and jump input.
- `src/game/UI.ts` — HUD, minimap, pause/settings and mobile controls.
- `src/styles.css` — responsive gameplay interface.

## Notes

All current environment assets are procedural. There are no supplied GLB models, reference textures, or captured video frames. Replace the provisional layout and procedural sign art with verified survey measurements and approved photo-derived assets when those references are available.
