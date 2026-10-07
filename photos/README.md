# Photos

Put the original photos for the site in this folder. Subfolders are fine
(and recommended), e.g.

```
photos/
  about/chirag.jpg
  wedding/first-dance.jpg
  wedding/vows.jpg
  interior/lobby.jpg
```

Then reference them from the content files in `src/content/` by their path
relative to this folder:

```js
import { local } from '../lib/photo-source.js';

local('wedding/first-dance.jpg', { alt: 'Couple’s first dance under string lights', caption: 'First Dance' })
```

## What happens at build time

`npm run dev` and `npm run build` automatically turn every photo here into:

- **AVIF and WebP** versions at 480, 800, 1200, 1600, 2048 and 2560 px wide
  (never larger than the original), served with `srcset` so each device
  downloads only the size it needs;
- one **JPEG** fallback (also used for social-media previews);
- a tiny **blurred preview** and dominant colour shown while the photo loads;
- **EXIF/GPS metadata stripped** and orientation corrected.

Results go to `public/photos/` (git-ignored) with a content hash in the
filename, so browsers can cache them forever. Only new or changed photos are
re-processed. You can also run the step on its own with `npm run photos`.

## Exporting photos

- JPEG (or PNG/WebP/TIFF), sRGB colour profile.
- Long edge **2560–4000 px** is plenty — larger files only slow the build.
- High quality (e.g. Lightroom quality 85–90). The pipeline does the web compression.
- Always write meaningful `alt` text: it is read aloud to blind visitors and
  helps the photos appear in Google Images.
