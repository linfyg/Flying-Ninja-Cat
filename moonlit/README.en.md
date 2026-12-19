# Flying Ninja Cat · Moonlit Run

[中文](README.md) · Offline edition v1.4.0

Extract the archive and open **index.html** in a recent desktop browser, preferably Edge or Chrome in landscape. The game includes locally drawn artwork and a synthesized score. It works without a server, network connection or build step. Start a run to enable sound.

![The cat swings across a rooftop gap using the illuminated beam](docs/gameplay.png)

## Motion in 1.4

The game keeps its 30 Hz physics. `src/motion.js` blends poses between ticks, bends the knees at touchdown and ties the reaching paw to the hook line. High releases ease through a single flip while the camera follows the cat. These visual adjustments leave collision tests and scoring intact.

## Back up and restore

For a personal backup, create a private repository. Upload just `index.html` for a playable copy, or commit all extracted files for development. Keep the HTML file at the root. To restore, use **Code → Download ZIP**, extract into an empty directory, disconnect from the network and open the HTML file. Check artwork, music, controls and rescue before removing any previous copy. Store the Classic edition in a separate directory or repository. The browser's best score and mute preference may reset after a move.

## Play

Click or press Space at the roof edge to jump. Release, then hold again in midair to launch the hook toward the illuminated beam. Keep holding to swing up. Release high, then repeat as you descend toward another tower. The six stages draw from randomized terrain patterns.

- **开始游戏** starts manual play with rescue enabled by default. **自动通关** starts a 4× automated run.
- **A** toggles AutoPilot. Turning it off restores normal speed. **S** toggles rescue independently. With rescue off a fall can end any run.
- **F** cycles 1×, 2× and 4×. **P** pauses or resumes, **M** toggles sound, **R** restarts.

## Optional media import

The offline edition has everything it needs. If you have a compatible set of media you may use, **素材备份** checks a local legacy `assets` directory for 169 images and 17 audio files. After validation, save the exported HTML separately. Files are processed locally. The two JavaScript files in this repository's `assets` directory implement the new art and music. Do not select that directory in the importer. See [NOTICE.md](NOTICE.md) before publishing.

## Development

With Node.js 20+ run `npm run build`, `npm run check` and `npm test`. No dependencies are required. Edit `src/` and `assets/`, then rebuild and commit the generated page too. The tests simulate 32 AutoPilot runs and 16 manual rescue runs, check normal falls, and exercise the offline package, music scheduling and media export using browser API stand-ins.
