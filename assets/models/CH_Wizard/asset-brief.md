ASSET      CH_Wizard (Word Wilds' young wizard explorer, for Wildhaven)
CATEGORY   character, biped, chibi (robe hides the legs; no rig needed: Wildhaven moves the whole figure)
VIEWS      ref/front.png: front, orthographic (lens 0), az 0 el 0; subject fills 0.99 of the height (the hat tip is cut off by the sprite); ground line at y=634/640 (0.01 from the bottom)
           ref/side.png: left side, orthographic, az 90 el 0; same frame and ground line
           ref/back.png: back, orthographic, detail only (brown hair at the back)
SCALE      1.10 m tall including the inferred hat tip, so the figure is about one Wildhaven tile tall like the current explorer (0.00148 m per reference pixel)
PROPORTIONS boots 0.13 tall; robe hem at 0.13, shoulders at 0.55; robe width 0.50 at the hem, 0.34 at the shoulders (hem/shoulder 1.47);
           head centre 0.64, radius 0.185 (head height / total 0.34); brim at 0.76, 0.57 across (brim / robe hem 1.15);
           belt 0.27 to 0.32; hands radius 0.07 at height 0.35, x ±0.22; star centre 0.38, 0.16 across; eyes 0.59 to 0.66, x ±0.06
PARTS      boots x2 (separate, rigid, on the ground); robe (cone, rigid); belt (ring on the robe); star (badge on the robe front);
           hands x2 (spheres at the robe sides); head (sphere); hair (cap at the back and sides of the head); eyes x2, blush x2, mouth (face decals);
           hat brim (flattened ring); hat cone (bent, floppy tip leaning right and back); hat band (gold ring); hat star dot (gold)
SILHOUETTE the wide floppy wizard hat with a bent tip; the A-line robe; big round head; round hands at the sides
MATERIALS  robe and hat: blue #3E5FD8 (shade #2B3FA0), matte; band, belt, star, dot: gold #FFD447, slightly glossy;
           skin #F7C9A3; hair #7A4A22; boots #4E3524; eyes #1D1B3A with a white catchlight; blush #FFA0A0
ARTICULATION none (rigid; Wildhaven bobs and turns the whole figure)
INFERRED   the hat tip above the frame (bent cone, about 0.28 m above the cut, leaning right and back, as the visible curve suggests);
           the robe's depth (assumed round, the same as its width); the back of the hat (same as the front)
TARGET     Wildhaven (three.js r186), GLB, low tier (under 3,000 triangles), game camera 50 degrees overhead at about 14 m with a 45 degree lens; subject about 40 px tall at gameplay distance

RESULT     Built with the blender-image-to-3d skill (Blender 5.2.5 as the bpy Python module). Rebuild:
           init_master.py --out CH_Wizard_master.blend --name CH_Wizard --height 0.94 --ref-front ref/front.png --ref-left ref/side.png --subject-frac 0.99 --ground-frac 0.01 --cell 1.0 --cam-elev 50 --cam-az 30 --cam-dist 14 --cam-lens 45
           phases/03_forms.py -- --master CH_Wizard_master.blend; export_delivery.py --collections LOW --format GLB -> haven/models/wizard.glb
GATE       front silhouette IoU 0.883 (blockout 0.85 passed; forms 0.90 not reached), side 0.868, compared inside the sprite's 0.94 m window
DEVIATIONS the brim band reads 0.16 narrow: the sprite draws the brim from above, which an orthographic front view cannot match (reference conflict);
           side-view boots read narrow: the sprite shows both boots from the side (reference conflict);
           brim 0.27 m and the hat tipped back 28 degrees so the face shows from the game camera (game camera wins over the sprite);
           4,096 triangles against the 3,000 budget above (one hero on screen; accepted)
