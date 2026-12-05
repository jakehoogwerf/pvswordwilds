ASSET      CR_Letterpup (Word Wilds' spelling pup, a buddy in Wildhaven)
CATEGORY   creature, chibi quadruped sitting up; no rig: Wildhaven swings the tail and ears about pivots in code
VIEWS      ref/front.png: the game's own creature art (creatureSVG, 200-unit viewBox) at 600 px, front, orthographic; drawn shadow removed for the gate
SCALE      0.953 m per 200 viewBox units, the scale Wildhaven's puffy card uses, so makeCreature's size works unchanged; 0.65 m tall
PARTS      body, belly, feet x2, tail; book (with spine and a B), paws x2; collar, tag (with an A); head, muzzle, nose, mouth, tongue,
           eyes (rim, white, pupil, shine) x2, blush x2, brow tuft; paper ears x2 with ruled lines (red mark on the right)
MATERIALS  fur #F7C873, cream #FFF3D6, tuft #C77A2B, book #4FA8E8 / #2E7DB8, collar #E63946, tag #FFD447 / #7A4A00,
           paper #FFF8E8 / #9EC0FF, ink #1D1B3A, blush #FFA0A0, tongue #FF8FA3
INFERRED   depth of the body and head (round), the back of the ears, the tail's depth (behind the body)
TARGET     Wildhaven (three.js r186), GLB, 4,220 triangles; pivots in haven/world.js BUDDY_PIVOTS (glTF coordinates)

RESULT     haven/models/letterpup.glb, 38 meshes, 14 materials (MAT_Letterpup_*); build: phases/03_forms.py
GATE       front silhouette IoU 0.773, aspect diff -0.023. The art's thick outline makes the reference about 5% wider on every band;
           the collar band stays -0.22 because the drawn collar's round end caps hang lower than a real collar
DEVIATIONS no outline (matches the wizard); shiny pups are hue-turned 150 degrees in code, like the sprite's shiny filter;
           the B and A use Blender's built-in font, not the game's display font
