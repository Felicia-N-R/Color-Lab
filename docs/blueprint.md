# Glow-up website: product and AI blueprint

Written 29 December 2026. Updated the same day with the [competitor benchmark](competitors.md). Already built from later steps: palette card, color check, photo try-on for lips and cheeks, the makeup placement map and the style quiz. Working title only: a product called GlowUp Face (glowupface.com) already sells AI colour analysis and skin scans, so choose a different name before buying a domain.

Assumption: this may become a commercial product, so every part of the core design uses models and data that allow commercial use. If it stays a student or portfolio project, the research-only datasets in section 6 become available too.

Items marked **[target]**, **[estimate]** or **[design choice]** are mine, not research findings.

---

## 1. What the research changed

| Finding | Effect on the design |
|---|---|
| AI is weak at seasonal colour from a photo. The published benchmark is 55.4% for 4 seasons and 31.8% for 12 [1][2]. The best public model I found reports 64% for 4 seasons, on a slightly different split [3]. | Never show one confident answer. Measure the face, show the top matches with percentages, then settle it with an interactive drape quiz. |
| Simple colour measurements do about as well as deep networks: 55.6% against 55.4% [4]. | Use explainable colour maths, not a black box. It is cheaper and runs in the browser. |
| Phones disagree about skin colour. Uncorrected photos were off by ΔE 7 to 8. Correction with a colour chart brought that to about 2, but one key skin-tone measure still agreed poorly between devices (ICC 0.455) [5]. | Guided capture, a white-paper reference and a repeat photo are core features. |
| YouTube and TikTok forbid downloading or scraping. Instagram and Pinterest forbid automated collection without permission. YouTube also forbids collecting faces without consent [6][7][8][9]. | The AI does not crawl social media. It learns from the four sources in section 5. |
| The FTC made one photo app delete the models it had built from users' faces without proper consent [10]. | Training on user photos is a separate opt-in, off by default. |
| Many popular face models are non-commercial: InsightFace's pretrained models, jonathandinu/face-parsing, SHMT, FLUX.1 Kontext dev. | Use MediaPipe (Apache 2.0) and SigLIP 2 (Apache 2.0). |
| MAC is being sued under Illinois biometric law over a makeup try-on tool. Reports say its motion to dismiss was denied in 2026 [11]. | The selfie stays on the device, and written consent comes before the camera opens. |

---

## 2. Features

### Version 1: the core loop

1. **Glow Scan.** Guided selfie with live checks for light, angle, blur and distance. Asks for a bare face, no filter, and a sheet of white paper beside the cheek.
2. **Colour season.** Undertone, depth, clarity and contrast, then the top 3 of 12 seasons with percentages and the reason for each.
3. **Drape Duel.** The user sees their own face beside two colours and picks the better one. About 8 rounds. Each answer updates the season.
4. **Palette card.** Best lip, blush, eye, hair, clothing and jewellery colours, plus colours to use sparingly. Shareable without a selfie.
5. **Style quiz.** Pick between looks to find a style blend, for example 60% soft girl and 40% clean girl. Also asks about time, skill, budget, and coverage or modesty preferences. *Built: 7 picks between looks on the user's own face, plus a three-step version of every look for short mornings. Budget and coverage wait for the product shelf, where they change something.*
6. **Skin check-in.** A short quiz (oily, dry, sensitive, allergies, ingredients to avoid) plus visible cues from the photo: redness, shine, blemishes, evenness.
7. **Product shelf.** Matching products, each with a "why this suits you" line, price, a cheaper alternative and ingredient warnings.

### Version 2: makeup that teaches

8. **Look library.** Tutorials broken into steps and drawn on the user's own face shape and eye shape.
9. **Inspo decoder.** Upload one makeup photo and get the technique, the colours, and a version adjusted to your season.
10. **Live try-on.** Lipstick, blush, eyeshadow and liner on camera.
11. **Shade finder.** Foundation and concealer matching across brands.
12. **My vanity.** Add products you own. Looks use those first, and duplicates are flagged before you buy.
13. **Glow diary.** Private progress photos in matched light, with routine reminders.

### Version 3

14. AI stylist chat, creator-made looks with revenue share, wardrobe matching, and photorealistic makeup preview.

### Deliberately left out

- **Beauty scores, face ratings and face slimming.** In a 2024 experiment with 187 people, a slimming filter on their own image harmed body image more than watching someone else use it [12].
- **Skin lightening as a goal,** or any wording that treats a feature as a flaw.
- **Diagnosis.** The site says "visible redness", never "rosacea". Painful, spreading or severe concerns get a "see a dermatologist" message.
- **Under-18 accounts** at launch.

---

## 3. Architecture

```
 BROWSER (Next.js + TypeScript)                    selfie stays here
 ┌──────────────────────────────────────────────────────────────┐
 │ Camera → Quality gate → MediaPipe landmarks + segmentation   │
 │        → Colour engine → ~50 numbers (no image)              │
 │ Drape Duel · WebGL try-on · Look overlay                     │
 └───────────────┬──────────────────────────────────────────────┘
                 │ numbers, quiz answers, consent record
                 ▼
 API (Next.js server routes)
 ├─ Season service      probabilities + drape updates
 ├─ Recommender         filter → score → explain
 ├─ Look service        library search, inspo decoder
 └─ Stylist             Claude, may only use products we return
                 │
                 ▼
 Postgres + pgvector (Supabase): profiles, products, shades, looks
                 ▲
 OFFLINE JOBS (Python)
 product feeds → ingredient tagging → shade colours → embeddings
 consented feedback → training → evaluation → new model version
```

| Layer | Choice | Reason |
|---|---|---|
| Web app | Next.js, TypeScript, Tailwind | One codebase for pages and API |
| Face AI | `@mediapipe/tasks-vision` | Runs in the browser, no GPU bill, selfie not uploaded. MediaPipe tries to send usage metrics to Google, so the app blocks all outside connections |
| Try-on | WebGL2 | Real time on phones |
| Data and login | Supabase (Postgres, auth, storage, row-level security) | One service instead of four |
| Search | pgvector | Similar looks and products in the same database |
| Training | Python, scikit-learn, LightGBM, PyTorch | Fits the 4 GB RTX 3050 for the small models here |
| Language and vision AI | Claude API | Look decoding, explanations, chat |

No GPU server is needed until photorealistic try-on in version 3.

### Main tables

`users` · `consents` (purpose, text version, time, withdrawn) · `scans` (numbers and quality only) · `season_results` · `drape_answers` · `skin_profiles` · `style_profiles` · `products` · `shades` (L, a, b, finish) · `ingredients` · `looks` · `look_steps` · `feedback` · `model_versions`

---

## 4. The AI, model by model

It is eight small parts, not one big model. Each can be tested and replaced alone.

### 4.1 Capture quality gate

- **Model:** MediaPipe Face Landmarker. 478 3D points including 10 iris points, 52 expression values and a head-pose matrix. 3.76 MB, Apache 2.0.
- **Checks:** one face, head within about 10° of straight, neutral expression, sharp, no blown highlights, similar light on both cheeks, white paper found.
- **Method:** keep the sharpest 5 of 12 frames and take the median colour. Then ask for a second photo. If the two disagree too much, say so and retake.

### 4.2 Face regions

- **Model:** MediaPipe selfie multiclass segmenter, 256×256, Apache 2.0. Classes: background, hair, body skin, face skin, clothes, accessories.
- **Known weakness:** Google's model card shows overlap accuracy falling from 77.2 overall to 68.3 on the darkest skin group (Monk 9 to 10).
- **Fix:** take skin colour from landmark-defined patches on the cheeks, forehead and jaw. Use the segmentation only to find hair and remove the background, and ignore it whenever it disagrees with the landmarks about where the face is.
- **Two passes:** landmarks are found once on the whole photo and again on a close crop. On a small face the first pass alone read an eyelid as the iris.
- **Also measured:** face, eye, brow and lip proportions. These place makeup steps. They are never ranked.

### 4.3 Colour engine (maths, no training)

1. Convert sRGB to linear light.
2. Correct the light using the white paper.
3. Convert to CIELAB. Drop the shiniest and darkest pixels, then take the median.
4. Compute for skin, hair, iris and lips:

| Measure | Formula | Meaning |
|---|---|---|
| Depth | `L*` | light to deep |
| Hue angle | `atan2(b*, a*)` | pinker to more golden |
| Chroma | `sqrt(a*² + b*²)` | soft to clear |
| ITA | `atan((L* − 50) / b*) × 180/π` | standard skin-tone angle |
| Contrast | largest `L*` − smallest `L*` across skin, hair, iris | low to high contrast |

Undertone is read as how golden the skin and hair are **for their depth**, with equal weight. Textbooks use skin hue angle, and so did the first version, but against 4,008 expert labels hue was barely better than chance (0.54, where 0.50 is a coin flip). Skin and hair saturation did clearly better (0.63 and 0.68), and just as well for people with black hair. Contrast between skin and hair stands in for clarity.

Skin is compared with photographed skin, not instrument readings. Skin measured with an instrument has a chroma near 19, but cameras boost it to about 32. This means a phone with very vivid color could make people look warmer than they are, which needs testing on real phones.

### 4.4 Season model

**Step 1, three scores.** Warmth, depth and clarity, each from −1 to 1, each with an uncertainty.

**Step 2, soft matching.** Each season is a point in that space. Closer means more likely:

`P(season) ∝ exp(−distance² / 2σ²)`

Starting points for a colour consultant to correct **[design choice]**:

| Season | Warmth | Depth | Clarity |
|---|---|---|---|
| Light Spring | 0.5 | −0.9 | 0.3 |
| Warm Spring | 0.9 | −0.3 | 0.5 |
| Bright Spring | 0.4 | −0.1 | 0.9 |
| Light Summer | −0.5 | −0.9 | −0.2 |
| Cool Summer | −0.9 | −0.3 | −0.3 |
| Soft Summer | −0.4 | 0.0 | −0.9 |
| Soft Autumn | 0.4 | 0.0 | −0.9 |
| Warm Autumn | 0.9 | 0.3 | −0.3 |
| Deep Autumn | 0.5 | 0.9 | −0.1 |
| Deep Winter | −0.5 | 0.9 | 0.2 |
| Cool Winter | −0.9 | 0.4 | 0.5 |
| Bright Winter | −0.4 | 0.2 | 0.9 |

**Step 3, Drape Duel.** Each answer updates the odds with Bayes' rule. The next pair is the one expected to remove the most doubt.

Expected agreement with a color expert:

| Drape rounds | Exact season (of 12) | In top 3 | Main season (of 4) |
|---|---|---|---|
| 0 | 22% | 53% | 46% |
| 4 | 34–42% | 69–80% | 63–74% |
| 8 | 40–53% | 77–90% | 70–84% |
| 12 | 45–60% | 82–94% | 75–89% |

The starting row is real: it is how often the photo step matched color experts on 4,920 faces. The later rows add simulated drape picks. The low figure assumes users pick the "right" drape about 70% of the time, the high figure about 82%. Each repeat of the same kind of question counts for 25% less. Whether people can judge drapes on a phone screen is still untested, so that is the first thing to check with real users.

**Version 2 of this model:** once there are about 1,500 consented people, each labelled by 3 consultants **[estimate]**, train LightGBM on the same measurements to predict the three scores. Keep the explanations.

### 4.5 Style model

The quiz starts with all seven looks equally likely. Each pick updates the odds with Bayes' rule, and the next pair is the one expected to clear up the most doubt. Looks are compared by how much eyeshadow, liner, contour, blush, lip color and shine they use, so no extra training data is needed.

**Simulated only:** with fully consistent picks it finds all seven styles. With picks that wobble, the right style came first 87% of the time and in the top two 98% of the time. One mis-tap still left it in the top three in 48 of 49 cases. Real people have not tried it yet.

### 4.6 Skin cues

- **Version 1:** quiz answers lead. The photo adds redness (`a*` above the person's own baseline), shine, small high-redness spots, and evenness.
- Cues are compared with the same person's earlier photos, not with other people.
- **Version 2:** a small spot detector trained on licensed or consented photos. The well-known acne set ACNE04 is reported as academic-only, and FFHQ-Wrinkle is non-commercial.

### 4.7 Look decoder: how it learns makeup

Input is one permitted photo or a few frames from a permitted tutorial.

1. MediaPipe finds eyes, lips, cheeks and brows.
2. The colour engine measures the real pixel colours. The language model never guesses colours.
3. Claude names the technique and returns fixed JSON:

```json
{
  "style": ["soft girl"],
  "base": { "finish": "dewy", "coverage": "light" },
  "eyes": { "liner": "puppy", "shadow_zones": ["lid", "aegyo-sal"], "lashes": "wispy" },
  "blush": { "placement": "high cheek and nose", "intensity": 0.6 },
  "lips": { "technique": "gradient", "finish": "gloss" },
  "steps": [{ "order": 1, "zone": "lid", "action": "...", "tool": "..." }],
  "difficulty": 2,
  "confidence": 0.8
}
```

4. SigLIP 2 (Apache 2.0) turns the image into a vector for "find similar looks".
5. A makeup artist approves it before it enters the shared library.

To adapt a look, keep technique and placement, then move each colour to the nearest one in the user's palette.

### 4.8 Recommender

**Filter first:** allergies, ingredients the user avoids, budget, country, stock.

**Then score [design choice]:**

`0.35 colour + 0.20 skin + 0.20 style + 0.10 price + 0.10 reviews + 0.05 novelty`

- Foundation colour uses CIEDE2000 distance to the measured skin. Lip, cheek and eye colour use distance to the palette.
- Commission never enters the score, and affiliate links are labelled.
- After roughly 10,000 feedback events **[estimate]**, learn the weights with a LightGBM ranking model.

### 4.9 Claude's role

| Job | Model | Cost per use **[estimate]** |
|---|---|---|
| Decode a look from a photo | `claude-opus-5-6` | about $0.04 |
| Write a personal report | `claude-opus-5-6` | about $0.05 |
| Tag ingredients and product text in bulk | `claude-haiku-5-5`, batch | well under $0.01 |

- Prices per million tokens: Opus 5.6 is $4 in and $20 out. Haiku 5.5 is $0.10 and $0.50, with batch at half price. Sonnet 5.6 at $2 and $10 would halve the first two rows if it passes your quality test.
- Opus 5.6 requires 30-day data retention, so the stylist gets **numbers and quiz answers, never the selfie**. Inspo photos do go to Claude, and the upload screen must say so.
- The stylist may only name products returned by the `search_products` tool. The server rejects any other product ID.
- Anthropic's policy requires chatbots to disclose that they are AI. It forbids inferring race from biometric data, and requires qualified human review of medical recommendations. Cosmetic and wellness advice is treated differently from diagnosis or treatment.

---

## 5. How the AI learns

| Source | What it teaches | Condition |
|---|---|---|
| Own and creator library | Techniques, steps, trends | Written licence from each creator, with credit or pay |
| Inspo the user uploads | That user's taste | Analysed once, not kept, not used for training |
| YouTube | Trends and links | Official API search and the embedded player only. No downloads. Refresh or delete stored API data within 30 days |
| User feedback | Which seasons, shades and looks worked | Training use is a separate opt-in |

**Loop:** collect consented feedback → monthly retraining → test against the current model → release only if better overall and not worse for any skin-tone group → keep the old version for rollback. When someone withdraws consent, their data leaves the next training set.

---

## 6. Data

**Usable in a commercial product**

| Data | Use | Note |
|---|---|---|
| The Pudding foundation shades | Starter shade list | MIT licence. 625 rows (2018) and about 6,800 rows (2021). Old, and taken from website swatches, so remeasure |
| [12-season palettes](https://github.com/huxy0822-max/12-season-color-analysis-palettes) | Cross-check for the palettes | MIT licence. Made by a color analysis website, not a named expert |
| Open Beauty Facts | Ingredients | Open Database Licence, with attribution and share-alike duties. Crowd-sourced |
| Retailer affiliate feeds | Price, stock, images | Sephora via Rakuten, Ulta via Impact, Amazon via its Creators API |
| Monk Skin Tone scale | Fairness testing | 10 tones. Reported as CC BY 4.0 |

**Research only**

| Data | Restriction |
|---|---|
| Deep Armocromia (4,920 faces) | Scientific use only. Mostly celebrity photos with lighter skin. Used here only to check the season model and to choose which signals matter, through measurements [Lumina](https://github.com/nypoclary/armocromia-classical-ml) published under MIT. No photos or trained model from it are in the app. Ask the authors before launching commercially |
| MST-E (1,515 images) | Must not be used to train models |
| FFHQ-Wrinkle | CC BY-NC-SA 4.0 |
| ACNE04 | Reported as academic use only |

---

## 7. Theme

**Idea: the site is a vanity table.** *Built.* A scalloped awning holds the navbar. The home page is a mirror on a cherry table, with ribbons that show women from five seasons in their own colors. Results open like a compact mirror. Drapes are ribbons.

| Page | What it is for |
|---|---|
| `/` | What the site does, the 12 palettes, the makeup map and a color to try |
| `/scan` | Selfies, drapes and the result |
| `/palette` | Every season's colors |
| `/looks` | The seven looks, worn by a drawn model |
| `/check` | Whether an item or a color suits a season |

The drawn women are examples. Skin color alone does not decide a season, and the page says so.

The model on `/looks` can be changed to look like anyone. After a scan it takes the person's own colors, face shape and nose width, measured against the average face that ships with MediaPipe's mesh (`src/lib/model.ts`). Only those numbers are shared between pages, in memory, and deleting the photos clears them. Hair length stays a manual choice, because selfies often cut it off. Shapes are never ranked, and none is called ideal.

| Token | Colour | Use |
|---|---|---|
| Buttercream | `#FFF4EE` | page background |
| Powder pink | `#F9C9D4` | cards and pans |
| Cherry | `#B3123E` | buttons and links |
| Black cherry | `#4A0E22` | text |
| Drape grey | `#D9D9D9` | scan and drape screens only |

Contrast checked: text on cream 14.1:1, text on pink 10.4:1, white on cherry 6.8:1.

**Important:** the scan, drape and try-on screens must be neutral grey, not pink. A pink surround makes skin look greener and would bias every answer. The girly styling frames the experience and stops at the edge of the mirror.

**Photo edges:** the cut-out follows the real hair line and takes the old background's color out of it, because a tinted rim right beside the face would bias every color choice. Against a busy background it falls back to the face outline, so a plain wall still gives the cleanest edge.

**Voice:** a kind friend at the mirror. "This brings out your eyes", never "this hides your flaws".

---

## 8. Privacy and safety

- Consent screen before the camera: what is measured, why, how long it is kept, how to delete it.
- Four separate choices: scan, save progress photos, use my data for training, marketing.
- Saved photos are opt-in, encrypted, and deletable in one tap.
- No face recognition and no face matching between users.
- Laws to review with a lawyer before launch: Illinois BIPA, Washington My Health My Data Act, GDPR Article 9, and Indonesia's Personal Data Protection Law, which lists health, biometric and children's data as specific personal data.
- Processing on the device lowers the risk. It does not remove it, because face geometry is still being measured.

---

## 9. How to know it works

| Test | Pass mark **[target]** |
|---|---|
| Same person, two photos, same main season | 85% |
| Consultant's season is in our top 3 after drapes | 85% |
| Colour error against a colour chart | ΔE below 3 |
| Gap between best and worst skin-tone group | below 5 points |
| Users who call the result "me" | 75% |
| Products named that are not in the catalogue | 0 |

**Results so far (29 December 2026).** Seven official NASA portraits in varied skin tones, each relit by software as lamp, shade and dim light with a virtual sheet of paper:

| | With paper | Without paper |
|---|---|---|
| Average skin error (ΔE) | 0.4 | 11.8 |
| Worst skin error (ΔE) | 0.8 | 20.9 |

**Agreement with color experts, photos only.** Scored against the expert labels in Deep Armocromia, using the measurements Lumina published:

| Main season (of 4) | Agreement |
|---|---|
| Guessing | 25% |
| First version, all faces | 32% |
| Current version, 4,008 faces used while redesigning | 45% |
| **Current version, 912 held-out faces** | **51%** |
| Best published models, same 912 faces | 55–56% |

On the held-out faces, the darkest-skinned fifth scored 55% and the lightest fifth 50%. The labels are for celebrity photos with makeup, mostly of lighter-skinned people, and experts themselves disagree.

No face in the relighting test did worse because of its skin tone. This was simulated, perfectly even light, so a real room will be harder. There was no expert season to compare with, so it says nothing about whether the season is right.

Recruit evenly across all 10 Monk tones. An average alone can hide a failure on deep skin.

---

## 10. Build order

1. **Colour lab.** Camera, quality gate, colour engine, season scores, Drape Duel. No login, no server. Test on 20 to 30 people of varied skin tones.
2. **Palette and style.** Palette card, style quiz, full theme, accounts, consent.
3. **Shelf.** About 300 hand-checked products, recommender, Claude explanations.
4. **Looks.** 50 licensed looks, step overlays, inspo decoder.
5. **Try-on, diary and learning loop.**

Step 1 comes first because everything else depends on it. If people cannot get a stable season, products and looks built on top will feel random.

Testing step 1 with real people: see [testing.md](testing.md).

---

## 11. Not confirmed

- The Lumina and Deep Armocromia papers were read through their repositories, a thesis and model cards, not the paid papers.
- TikTok's and Pinterest's terms do not mention AI training by outsiders directly. The scraping bans are what block it.
- Shopee's affiliate API could not be checked.
- The Stable-Makeup code is Apache 2.0, but the licences of its base model and training images were not checked. Check them before using it for version 3.
- The MAC case details come from secondary legal sites, not court records.

## Sources

1. [Teaching Machines to See Seasonal Color, Leiden thesis, 2026](https://theses.liacs.nl/pdf/2025-2026-DinhNNatascha.pdf)
2. [Deep Armocromia dataset](https://github.com/lorenzo-stacchio/Deep-Armocromia)
3. [Armocromia 4-season EfficientNetV2-S model card](https://huggingface.co/menes000/armocromia-4-season-effnetv2s)
4. [Lumina code and results](https://github.com/nypoclary/armocromia-classical-ml)
5. [Color-Clinical Decoupling, 965 people, preprint](https://arxiv.org/html/2512.21988v2)
6. [YouTube Terms](https://www.youtube.com/t/terms) and [YouTube API developer policies](https://developers.google.com/youtube/terms/developer-policies)
7. [TikTok Terms](https://www.tiktok.com/legal/page/us/terms-of-service/en)
8. [Meta automated data collection terms](https://developers.facebook.com/documentation/development/terms-and-policies/automated-data-collection)
9. [Pinterest Terms](https://policy.pinterest.com/en/terms-of-service)
10. [Everalbum and the FTC, Harvard JOLT Digest](https://jolt.law.harvard.edu/digest/everalbum-inc-in-first-facial-recognition-misuse-settlement-ftc-requires-destruction-of-algorithms-trained-on-deceptively-obtained-photos)
11. [MAC try-on lawsuit coverage](https://www.globalcosmeticsnews.com/mac-cosmetics-faces-biometric-privacy-lawsuit-over-virtual-try-on-technology/)
12. [Slimming filter study, BPS summary](https://bps.org.uk/research-digest/beauty-filtered-selfies-are-more-damaging-filtered-photos-others)

Models and data: [MediaPipe Face Landmarker](https://huggingface.co/litert-community/MediaPipe-FaceLandmarker) · [segmenter model card](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20Multiclass%20Segmentation.pdf) · [SigLIP 2](https://huggingface.co/google/siglip2-base-patch16-224) · [InsightFace](https://github.com/deepinsight/insightface) · [face-parsing](https://huggingface.co/jonathandinu/face-parsing) · [SHMT](https://github.com/Snowfallingplum/SHMT) · [Stable-Makeup](https://github.com/Xiaojiu-z/Stable-Makeup) · [FLUX.1 Kontext dev](https://huggingface.co/black-forest-labs/FLUX.1-Kontext-dev) · [ACNE04 mirror](https://huggingface.co/datasets/ManuelHettich/acne04) · [FFHQ-Wrinkle](https://github.com/labhai/ffhq-wrinkle-dataset) · [MST-E](https://research.google/blog/consensus-and-subjectivity-of-skin-tone-annotation-for-ml-fairness/) · [Pudding shades](https://github.com/the-pudding/data) · [Open Beauty Facts](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/) · [Sephora affiliates](https://www.sephora.com/beauty/affiliates) · [Amazon Creators API](https://affiliate-program.amazon.com/creatorsapi/docs/)

Claude: [models and prices](https://platform.claude.com/docs/en/models/overview) · [data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention) · [usage policy](https://www.anthropic.com/legal/aup)

Laws: [Washington My Health My Data](https://atg.wa.gov/protecting-washingtonians-personal-health-data-and-privacy) · [GDPR recital 51](https://gdpr-info.eu/recitals/no-51/) · [Indonesia PDP Law summary](https://www.nortonrosefulbright.com/en/insights/publications/2022/10/highlights-of-indonesias-personal-data-protection-law)
