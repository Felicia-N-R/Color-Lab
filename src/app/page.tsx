import Link from "next/link";
import { PickColor } from "@/components/PickColor";
import { Portrait } from "@/components/Portrait";
import { SeasonPans } from "@/components/SeasonPans";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Vanity } from "@/components/Vanity";
import { hexToLab } from "@/lib/color";
import { LOOK_NAMES, lookNamed, lookSlug, shadesFor, stepsFor } from "@/lib/looks";
import { PEOPLE } from "@/lib/people";

const shown = lookNamed("Soft glam");
const model = PEOPLE["Deep Winter"];
const shades = shadesFor(shown, "Deep Winter", hexToLab(model.skin));
const steps = stepsFor(shown, shades, "Not sure").map((step) => step.id);

export default function Page() {
  return (
    <div className="page">
      <SiteHeader />
      <main id="main">
        <Vanity />

        <section aria-labelledby="palettes" className="wrap home-section">
          <div className="max-w-2xl">
            <h2 id="palettes">Twelve palettes, ready to open</h2>
            <p className="mt-3">
              Each season has its own clothes, lips, cheeks, eyes and jewelry. Look inside any of
              them now, no selfie needed.
            </p>
          </div>
          <div className="hand-mirror mt-8">
            <div className="mirror p-5 md:p-8">
              <SeasonPans />
            </div>
          </div>
        </section>

        <section aria-labelledby="makeup" className="home-band">
          <div className="wrap grid items-center gap-10 md:grid-cols-[24rem_1fr] md:gap-16">
            <div className="hand-mirror mx-auto w-full max-w-sm">
              <div className="mirror pt-6">
                <Portrait
                  coloring={model}
                  drape="#00694B"
                  lips={shades.lips.hex}
                  blush={shades.blush.hex}
                  look={shown}
                  shades={shades}
                  numbered={steps}
                  label="Drawing of a woman wearing soft glam makeup, with numbers where each product goes"
                />
              </div>
            </div>
            <div>
              <h2 id="makeup">See where your makeup goes</h2>
              <p className="mt-3 max-w-prose">
                After your scan, blush, contour, eyeshadow, liner and lips are mapped onto your own
                face, in your season&apos;s shades. You get the look that suits your coloring, and
                your favorite too.
              </p>
              <ul className="mt-6 flex flex-wrap gap-3">
                {LOOK_NAMES.map((name) => (
                  <li key={name}>
                    <Link href={`/looks#${lookSlug(name)}`} className="choice inline-flex items-center">
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section aria-labelledby="shopping" className="wrap home-section">
          <div className="max-w-2xl">
            <h2 id="shopping">Check a color before you buy</h2>
            <p className="mt-3">
              Pick any color and see how it sits with a season. To check a real item, use a photo or
              a shop screenshot on the <Link href="/check" className="underline">color check page</Link>.
            </p>
          </div>
          <div className="hand-mirror mt-8">
            <div className="mirror p-6 md:p-10">
              <PickColor />
            </div>
          </div>
        </section>

        <section aria-labelledby="privacy" className="wrap pb-20">
          <div className="tray items-start">
            <h2 id="privacy">Your photos stay with you</h2>
            <p className="max-w-prose">
              Everything is measured inside your browser. We don&apos;t upload or save your photos,
              there&apos;s no account, and closing the tab deletes them.
            </p>
            <Link href="/scan" className="button button-main">
              Find my season
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
