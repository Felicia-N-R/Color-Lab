# Antislop checklist: Color Lab

Checked 29 December 2026, mode: during. Direction: [blueprint.md](blueprint.md), section 7.

Design Read: a guided, one-task tool for people who enjoy makeup, styled as a vintage vanity compact. ENERGY 2, RHYTHM 2, MOTION 1. The direction was set before building. This one-line version was written down afterwards.

## Hard gate

| Rule | Status | Evidence |
|---|---|---|
| R-02 em dashes | PASS | Searched `src` and `README.md`, none found |
| R-03 mobile | PASS | No sideways scroll at 320, 375, 768 or 1280 px on any step tested. Controls are at least 44 px high |
| R-17, R-18, R-36, R-38 claims | PASS | No statistics, testimonials or accuracy claims. Percentages are calculated for each person |
| R-23 assets | PASS | No logo or icon made. The name is plain text, and the browser icon is blank with a TODO |
| R-24 navigation | PASS | No navigation links |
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
| R-19 motion | PASS | Press feedback only |
| R-22 illustration | PASS | The one drawing shows how to hold the paper and tie hair back |

## Liveliness and craft

| Question | Answer |
|---|---|
| Focal point | The face in the mirror |
| Accent | Cherry, on the main button and the ribbon in the drawing |
| Motif | The open compact: mirror, hinge, tray |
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
| Delete photos and start over | Returns to the first screen |
| Try-on swatches | Tap puts a color on, tap again takes it off, "Take everything off" clears all |
| Makeup map | Both styles, all eyelid options, map and blended views |
| Find my style, Pick left, Pick right | Seven picks by mouse or keyboard, then the favorite and map update. Focus moves to the result |
| I like them the same, Stop the quiz | Seven ties name no style. Stopping returns focus to the quiz button |
| Short on time | Cuts the steps and the map to three |
| Palette card, Keep on this device | Downloads a card with no photo, saves and removes the season name |
| Season picker and color check | Opens any season, reads a tapped color, corrects shop light from a white label |
| Tester form | Asks for missing answers, previews the file, downloads and copies it |
| Results page | Opens many files, names a wrong one, leaves out copies, clears on request |

Tester pages (scoped check): text contrast unchanged from the main app, no sideways scroll at 320 px apart from the phone table inside its own scroll area, every field has a visible label, figures come only from opened files.

Not checked: a real webcam or a real phone. The camera was tested with a simulated feed, using drawn faces and one official NASA portrait.
