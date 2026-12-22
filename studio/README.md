# Studio

The keyboard and the seven keys on my profile. Everything is modelled in code and rendered with Blender, except the bust, which is a scan from [Poly Haven](https://polyhaven.com/a/marble_bust_01) (CC0).

You need Blender 5.3 with an RTX card, Node 22 and ffmpeg.

```sh
npm install
node models.js      # the bust
node legends.js     # letters and logos as outlines

blender -b --factory-startup -P shoot.py -- keyboard frames/keyboard
blender -b --factory-startup -P shoot.py -- hushcurve frames/hushcurve   # and so on, one per app

node film.js frames # frames to films
node page.js        # words, tables and the README
```

- `projects.js` has the texts, links and contracts. Run `page.js` after changing it.
- `board.py` is the keyboard, `apps.py` the seven keys, `sets.py` what they stand on, `keys.py` caps, light and camera.
- `shoot.py -- maybee test --scale 1 --samples 32 --at 0,0.25,0.5` shoots a few moments instead of the whole loop.
