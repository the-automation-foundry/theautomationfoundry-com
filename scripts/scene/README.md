# The homepage scene

The drawings behind the homepage: the valley in the hero (six planes), the river gap and the bridge that goes up
across it, and the landscape under the footer. `art/` holds the originals. `python3 scripts/scene/cut.py`
(Pillow, numpy, scipy) cuts them into the web layers in `public/scene/`.

Motion lives in `src/scripts/scene.ts` and `src/styles/home.css`. The bridge's parts and their timing are in
`src/data/bridge.json`. In the hero, planes 2 to 5 move as one piece, because each was drawn to cover the next:
sliding them apart shows hills through hills. Only the far ridges and the nearest trees drift.

The map behind the five options is not a drawing from a prompt. `topo.py` draws it from real elevation data for the Current
River near Eminence, Missouri, as two SVGs (day and night). It also needs `contourpy`.

## The style: tinted engraving

A 19th-century survey plate, hand-tinted. Everything on the page follows it except the footer, which is a soft
pencil drawing (`art/footer.webp`). `art/whole.webp` is the finished valley, and every other plate takes its line and color from it.
`art/foundry.webp` is the works from above, from an earlier version of the page. It is not used now.

The originals came from OpenAI's `gpt-image-2.6-sunburst` (image edits, high quality, transparent background).
Each plate has a `-night` twin repainted from the day one. The day outline cuts both, so they swap in place.

**[style]** STYLE: a 19th-century survey steel engraving, hand-tinted. Extremely fine parallel and contour hatching in blue-black ink builds every form, with thin flat transparent tints of pale slate blue, sage and olive green, straw, and sparing copper in the autumn trees. Quiet, hand-made, exact. No text, no people, no buildings, no border.

**Every plane** (reference: `whole`). The attached picture is a finished landscape. Repaint ONE depth plane of it on its own, isolated on a fully transparent background, matching the picture's engraving line, texture, color, scale and position in the canvas EXACTLY, as if this plane had been lifted out of it. Everything that is not part of this plane is fully transparent: no sky, no paper, no haze. Its silhouette has a crisp natural edge of leaves or land: no cream outline, no cut-paper border, no glow, no drop shadow. Where nearer planes covered it, continue the land naturally. Inside its silhouette it is completely opaque. THE PLANE:

**Plane 1, far ridges.** ONLY the farthest pale slate-blue ridgelines on the horizon, drawn with fine horizontal contour hatching and NO visible trees at all. Two or three soft overlapping blue-gray ridges run across the FULL canvas width, from the left edge to the right edge, tops 62 to 64 percent down from the top everywhere, including at both edges. All of it is blue-gray, none of it green. It continues solid blue-gray down to 85 percent. No green hills, no trees, no river, no cliff. [style]

**Plane 2, middle hills.** ONLY the green middle-distance wooded hills: one low band of rounded sage-green tree-covered hills across the FULL canvas width, from the left edge to the right edge, dipping lowest around 45 percent of the width. Tops 67 to 71 percent down from the top, never higher. It continues solid with treetops down to 90 percent. Do NOT include the blue-gray ridges behind it: above the green treetops everything is fully transparent. No blue ridges, no river, no fields, no cliff. [style]

**Plane 3, valley floor.** Only the valley floor: the calm river with its bend and pale gravel banks, and the straw-colored fields with small hedgerow trees on the left bank. It begins about 73 percent down from the top at a low line of small trees, spans the FULL canvas width, and is solid all the way to the bottom edge. The river keeps its exact shape and widens to fill the bottom. No hills, no cliff, no large foreground trees. [style]

**Plane 4, left hillside.** Only the large wooded hillside on the left. It enters at the left edge with its top 60 percent down from the top, and slopes down to the right to a low point at 46 percent of the canvas width, about 76 percent down. Solid to the left edge and down to about 88 percent. The right half of the canvas is completely transparent. No fields, no river. [style]

**Plane 5, right ridge and cliff.** Only the wooded ridge on the right with its long pale limestone cliff band. Its top is 53 percent down from the top at the right edge. It slopes down to the left to a low point at about 40 percent of the canvas width, 75 percent down. Solid to the right edge, with its foot at the river bank about 79 percent down, continuing wooded to 90 percent at the right edge. The left third is completely transparent. No river, no foreground trees. [style]

**Plane 6, nearest trees.** Only the closest foreground trees: the tall leafy group in the bottom left corner reaching up to 70 percent down from the top, the group in the bottom right corner with the copper-orange tree and slender olive trees reaching up to 68 percent down, and between them the low treetops along the bottom edge, no higher than 90 percent down in the middle. Anchored to the bottom, left and right edges, running solid off the bottom edge. Everything above the leaves is transparent. No river, no fields, no hills. [style]

**The gap** (references: a blurred copy of the earlier gap for layout, then two close crops of the hero planes for the hand). The FIRST picture is only a blurred LAYOUT GUIDE: a river gap between two limestone bluffs, seen straight on. Put every bluff edge (27 and 73 percent of the width), bluff top (45 percent down), ridgeline, bank and shoreline exactly where the guide has them, because the bridge lands on the two bluff tops. The sky is empty and transparent and nothing crosses the gap. The OTHER pictures are the header plate of the same book, and set the exact scale, line and color to match. TREE SCALE is the whole point: many small, varied, ordinary deciduous crowns, dense hillsides of tiny trees like the header, no umbrella pines, no large shrubs. ROCK: tall pale limestone in many thin horizontal beds with fine vertical cracks and small ledges with tufts of green, no caves, no bold stripes. Ridges in very fine contour hatching, water in fine calm ripples. Moss, sage and olive greens, some golden yellow, a scatter of small copper trees, slate-blue ridges, warm pale stone. [style]

**The road** (references: the gap with a plain tan band painted along both bluff tops, then the same with the bridge laid over). The band, 45.5 to 48 percent down, shows where a ROAD goes. Finish it in the same engraving hand, exactly in that band, level: a pale gravel carriage road that leaves the bluff edge straight and level, then bends gently back and disappears into a natural opening in the woods. Two faint wheel tracks, a thin grassy verge. The woods stand BEHIND the road, trunks visible just above its far edge. Under its near edge the cliff begins with a clean ledge of cap rock. Everything else stays exactly as it is. [style]

**The two banks** (references: the gap above, `whole`). The plate in use is a redraw of the gap, because the first one mirrored the left bank on the right. It asked to keep the framing, both bluff tops and edges, the ridges and the waterline, and to redraw the right bank as different ground: a lower, uneven treeline, a cliff with different fractures, one broken ledge and a talus slope. It also asked for ONE road on each bluff, nothing forking, dead level and straight up to the edge, its two ruts parallel and unbroken, with no curve or trees within 8 percent of the width of the edge.

The road has to meet the bridge deck, at y 521 of 1088. The roadside stones the model drew were painted out by hand, because at night they read as parked cars.

`cut.py` seats the piers on this plate's gravel bank, so new gap art needs its foot line (`fl`) and leafy corners (`_s`) set again.

**The bridge** (references: the earlier painted bridge, `whole`). The FIRST picture is an 1870s cast-iron arch bridge in straight-on side elevation. Redraw the same bridge with exactly the same outline, proportions, size and position: one shallow arch, circular tracery, level deck, fine railing, limestone abutment at each end. All lines level and true. The SECOND picture sets the HAND AND COLOR: a fine blue-black steel engraving with thin flat tints, slate blue-gray on the iron, bare pale limestone on the abutments, tiny copper touches on the rivets. Everything outside the bridge and every opening in the ironwork is fully transparent. No landscape, no shadow, no outline. [style]

**Night** (reference: the finished day plate). Repaint this same picture at night with exactly the same silhouette, composition, scale and position in the canvas, every shape where it is. HAND: the same fine steel engraving, parallel and contour hatching. LIGHT: a clear full-moon night. Deep slate and ink blue-greens (#1b2a31, #22333b, #2f4a58) in the shadows, pale silvery blue-gray where the moon, high on the right of center, catches treetops, water, iron and stone; autumn trees reduced to a dusky muted russet. Low contrast, quiet, readable as night, never black. No lamps, no stars, no moon. Opaque everywhere the original is opaque, fully transparent everywhere it is transparent. No outline, no glow, no shadow, no border, no text.

The earlier paper-cut and pencil-wash sets, with their prompts, are in this file's git history.
