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

A 19th-century survey plate, hand-tinted. Everything on the page follows it except the footer (`art/footer.webp`)
and the river gap behind the bridge (`art/gap.webp`), which are soft pencil drawings. `art/whole.webp` is the finished valley, and every other plate takes its line and color from it.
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

**The gap** (references: the earlier gap, blurred until only its layout is left, and the lower half of `footer`). The FIRST picture is only a blurred LAYOUT GUIDE: a river gap between two limestone bluffs, seen straight on, with wooded bluff tops, low ridges behind and a calm river below. Put every bluff edge, bluff top, ridgeline, bank and shoreline exactly where the guide has them, at the same scale, because a bridge drawn separately must land on the two bluff tops. The sky is fully empty and transparent and nothing crosses the gap. The SECOND picture is the HAND to draw in, and the most important reference: a soft, realistic graphite and colored-pencil field drawing. Draw this scene as the same artist, on the same day, in the same sketchbook: loose visible pencil strokes, soft shading, woods as soft masses of scribbled foliage with bare twigs and branches showing, ordinary Ozark oaks, hickories and cedars with irregular natural crowns, weathered limestone bluffs with broken ledges, cracks and shadow, a few natural hollows, brush at their feet. COLOR, as in the second picture: warm gray graphite, straw and taupe, faint slate blue on the far ridges and water, dusty rust in only a few trees. Observed from life, never stylized: no umbrella-shaped or bonsai pines, no repeated leaf shapes, no round cartoon bushes, no vertical stripes on the rock, no matching arches, no smooth pillow hills, no symmetry between the two sides beyond the layout. Crisp natural edges, completely opaque inside the silhouette, no cream halo, no shadow, no border, no text, no people, no buildings, no bridge. The result was then scaled up 7.5 percent so the cliffs stop where the bridge needs them. Its night twin uses the prompt below with "the same soft, realistic pencil drawing, loose fine strokes and gentle shading" as the hand.

**The bridge** (references: the earlier painted bridge, `whole`). The FIRST picture is an 1870s cast-iron arch bridge in straight-on side elevation. Redraw the same bridge with exactly the same outline, proportions, size and position: one shallow arch, circular tracery, level deck, fine railing, limestone abutment at each end. All lines level and true. The SECOND picture sets the HAND AND COLOR: a fine blue-black steel engraving with thin flat tints, slate blue-gray on the iron, bare pale limestone on the abutments, tiny copper touches on the rivets. Everything outside the bridge and every opening in the ironwork is fully transparent. No landscape, no shadow, no outline. [style]

**Night** (reference: the finished day plate). Repaint this same picture at night with exactly the same silhouette, composition, scale and position in the canvas, every shape where it is. HAND: the same fine steel engraving, parallel and contour hatching. LIGHT: a clear full-moon night. Deep slate and ink blue-greens (#1b2a31, #22333b, #2f4a58) in the shadows, pale silvery blue-gray where the moon, high on the right of center, catches treetops, water, iron and stone; autumn trees reduced to a dusky muted russet. Low contrast, quiet, readable as night, never black. No lamps, no stars, no moon. Opaque everywhere the original is opaque, fully transparent everywhere it is transparent. No outline, no glow, no shadow, no border, no text.

The earlier paper-cut and pencil-wash sets, with their prompts, are in this file's git history.
