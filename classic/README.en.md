# Flying Ninja Cat · Classic

[中文](README.md) · Standalone offline edition v1.4.0

Extract the project and open **index.html** locally. The file contains the game, 169 embedded pictures and 17 MP3s. It works alone, with no server or media downloads. Start a run to hear the music. Use landscape orientation.

![Classic game with the cat swinging over a rooftop gap](docs/gameplay.png)

## Play

- Click the fish-shaped start button to use the current settings. The defaults are manual play, rescue enabled and normal speed.
- **原版手动** starts at normal speed with both assists off. **一键通关 4×** starts at four times normal speed with AutoPilot and rescue on.
- Click, tap or press Space to jump. Release, then hold again in midair to shoot the hook. Swing up, release high and repeat as necessary.
- **A** switches AutoPilot, **S** toggles rescue independently and **F** cycles speeds. Use **P** to pause, **M** to mute and **R** to restart.

## Backup and development

For personal backup, put the extracted files at the root of a private repository. Use a different repository or folder for the Moonlit edition. Download the ZIP, extract it to a fresh directory and test offline before removing your older copy. Scores and mute settings are local browser preferences.

The playable HTML includes the media as data URLs. The separate **assets.zip** archive contains the same 186 files for editing. Its top-level folder must be named **assets/**. See [NOTICE.md](NOTICE.md) before sharing.

After editing, run `python tools/build.py` with Python 3.9+ to rebuild the HTML and `python tools/build.py --check` to compare it with the sources. With Node.js 20+ run `npm run check` and `npm test` for the simulation and offline tests. No packages need to be installed.
