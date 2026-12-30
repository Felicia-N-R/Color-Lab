# Antislop checklist: Color Lab

Checked 29 December 2026, mode: during. Direction: [blueprint.md](blueprint.md), section 7.

Design Read: a playful color and makeup site for people who enjoy beauty, set at a vintage vanity table. ENERGY 3, RHYTHM 2, MOTION 2. The owner chose this direction from three drawn options on 30 December 2026.

## Hard gate

| Rule | Status | Evidence |
|---|---|---|
| R-02 em dashes | PASS | Searched `src` and `README.md`, none found |
| R-03 mobile | PASS | No sideways scroll at 320, 375, 768 or 1280 px on any step tested. Controls are at least 44 px high |
| R-17, R-18, R-36, R-38 claims | PASS | No statistics, testimonials or accuracy claims. Percentages are calculated for each person |
| R-23 assets | PASS | No logo or icon made. The name is plain text, and the browser icon is blank with a TODO |
| R-24 navigation | PASS | Navbar and footer: palettes, makeup looks, color check and the scan. All exist. The links hide while photos are taken or drapes are judged |
| R-25 contrast | PASS | Text pairs are 6.8:1 or better. Drape card border is 3.78:1 (needs 3:1) |
| R-26 controls | PASS | See the click-through below |
| R-27 states | PASS | Loading, blocked camera, no camera, no face, two faces, broken file, black-and-white photo, no paper, side light, photos disagree |
| R-28 FAQ, R-34 themes | N/A | Neither exists |
| R-32 keyboard | PASS | Drapes picked with Tab and Enter. Paper marker moved with arrow keys. Focus ring visible |
| R-33 no patch scripts | PASS | None in the project |
| R-35 run and clicked | PASS | Development and production builds |
| R-37 direction | PASS | Blueprint section 7 |
| R-39 semantics | PASS | Native buttons and inputs, labels, one `h1` per step, landmarks, reduced motion respected |
| R-40 performance | PASS | Media has fixed sizes and there are no third-party scripts. Speed was not measured |

## Purpose gate

| Rule | Status | Reason |
|---|---|---|
| R-01, R-10, R-12, R-13 | PASS | No gradients, glass, shadows or glow |
| R-04, R-08, R-09 | PASS | No icons, arrows or badges |
| R-06 type | PASS | Yeseva One recalls vintage lipstick ads. Alegreya Sans is calligraphic but plain to read |
| R-07 background | PASS | Plain color |
| R-14 cards | PASS | Swatches take the shape of the product: ribbons, lipstick bullets, blush pans, eyeshadow squares |
| R-19 motion | PASS | The table is set once on arrival, colors fade when a ribbon is picked, the menu drops in. All under half a second, one easing curve, no loops, and nothing travels under reduced motion |
| R-22 illustration | PASS | The drawn woman wears real shades from the palettes, models all seven looks and shows how to hold the paper |

## Liveliness and craft

| Question | Answer |
|---|---|
| Focal point | The face in the mirror, on the home page and in the scan |
| Accent | Cherry, on the main button and the ribbon in the drawing |
| Motif | A vanity table under a scalloped awning, with the open compact inside: mirror, hinge, tray. It carries on below the result as framed hand mirrors and a pink tray, and it holds the palette page |
| Corners and spacing | 4 px bars, 8 color chips, 12 controls, 24 mirrors and trays, and a shell is 24 plus its padding. Spacing sits on a 4 px grid |
| Text weight | Bold is only for buttons, the top result and a picked color |
| Why gray screens? | Pink surroundings shift how skin looks, so every screen that measures or compares colors is neutral |
| Why one theme? | Dark surroundings would also change how colors are judged |
| Palette | Cream, powder pink and black cherry, plus cherry as the accent |

## Click-through

| Control | Result |
|---|---|
| Open my camera or Use photos without consent | Shows "Tick the box above to continue." |
| Hair options | Covered shows the eyebrow note and drapes like a headscarf |
| Open my camera, blocked | Explains how to allow it. "Try the camera again" asks again |
| Take photo | Disabled with no face. Works once the checks pass |
| Photo picker | Opens photos, rejects a broken file and a photo with no face |
| Tap the paper | Rejects clothing, accepts paper |
| Read this photo, There's no paper, Carry on with one photo | Each moves on, with the right warning on the result |
| Drape picks, I can't tell | Move to the next round |
| Do 4 more rounds | Runs to round 12, then the button goes away |
| Delete photos and start over | Asks for a second press, then returns to the first screen |
| Navbar and phone menu | Every link works by mouse and keyboard. Escape closes the menu and returns focus. A scan in progress survives moving between pages |
| Ribbons on the home page | Change the woman, her drape, lips, blush and the lipstick on the table |
| Makeup looks | Seven looks, any season's shades, numbers on or off, and any mix of six skins, six hair colors, five eye colors, five hairstyles (one is a headscarf), five face shapes and three noses. After a scan it matches the person until they choose by hand. Each look has its own address |
| Pick a color by hand | Gives a verdict for any color and season |
| Try-on swatches | Tap puts a color on, tap again takes it off, "Take everything off" clears all |
| Makeup map | Both styles, all eyelid options, map and blended views |
| Find my style, Pick left, Pick right | Seven picks by mouse or keyboard, then the favorite and map update. Focus moves to the result |
| I like them the same, Stop the quiz | Seven ties name no style. Stopping returns focus to the quiz button |
| Short on time | Cuts the steps and the map to three |
| Palette card, Keep on this device | Downloads a card with no photo, saves and removes the season name |
| Section links on the result | Each lands on its section, with room above the heading |
| Season pans and picker, color check | Opens any season and moves focus to its heading, reads a tapped color, corrects shop light from a white label |
| Tester form | Asks for missing answers, previews the file, downloads and copies it |
| Results page | Opens many files, names a wrong one, leaves out copies, clears on request |

Tester pages (scoped check): text contrast unchanged from the main app, no sideways scroll at 320 px apart from the phone table inside its own scroll area, every field has a visible label, figures come only from opened files.

Not checked: a real webcam or a real phone. The camera was tested with a simulated feed, using drawn faces and one official NASA portrait.
