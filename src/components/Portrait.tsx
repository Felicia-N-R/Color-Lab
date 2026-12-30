import { useId, type CSSProperties, type ReactNode } from "react";
import type { Look, Shades, StepId } from "@/lib/looks";
import { AVERAGE, NOSES, type FaceShape, type Hairstyle } from "@/lib/model";
import type { Coloring } from "@/lib/people";

type Props = {
  coloring: Coloring & { face?: FaceShape; nose?: number; style?: Hairstyle };
  drape: string;
  lips: string;
  blush: string;
  label: string;
  /** A makeup look to wear, in these shades. */
  look?: Look;
  shades?: Shades;
  /** Numbers the makeup areas in this order. */
  numbered?: StepId[];
  /** Bare-faced and holding a sheet of paper, to show how to take the photo. */
  posing?: boolean;
  className?: string;
};

/** The outline of a face with these proportions. */
function outline({ cheek, jaw, chin, bottom, curve }: FaceShape) {
  const right = [
    `C${200 - cheek * 0.61} 126 ${201 - cheek} 160 ${200 - cheek} 216`,
    `C${199 - cheek} 246 ${194 - jaw} 268 ${200 - jaw} 290`,
    `C${208 - jaw} ${bottom - 41} ${175 - chin} ${bottom - curve} ${200 - chin} ${bottom}`,
    `C${200 - chin * 0.42} ${bottom + 9} ${200 + chin * 0.42} ${bottom + 9} ${200 + chin} ${bottom}`,
    `C${225 + chin} ${bottom - curve} ${192 + jaw} ${bottom - 41} ${200 + jaw} 290`,
    `C${206 + jaw} 268 ${201 + cheek} 246 ${200 + cheek} 216`,
    `C${199 + cheek} 160 ${200 + cheek * 0.61} 126 200 126Z`,
  ];
  return `M200 126${right.join("")}`;
}

/** Circles for curls: where they sit and how big they are. */
const CURLS_BEHIND = [
  ...Array.from({ length: 17 }, (_, i) => {
    const angle = ((i - 8) * 17 * Math.PI) / 180;
    return [200 + Math.sin(angle) * 118, 212 - Math.cos(angle) * 112, 36] as const;
  }),
  ...[-1, 1].flatMap((side) => [
    [200 + side * 128, 300, 38] as const,
    [200 + side * 122, 348, 38] as const,
    [200 + side * 106, 392, 34] as const,
    [200 + side * 88, 330, 34] as const,
  ]),
];
const CURLS_IN_FRONT = Array.from({ length: 13 }, (_, i) => {
  const angle = ((i - 6) * 15.5 * Math.PI) / 180;
  return [200 + Math.sin(angle) * 101, 214 - Math.cos(angle) * 98, 21] as const;
});

const Curls = ({ at }: { at: readonly (readonly [number, number, number])[] }) => (
  <g>
    {at.map(([x, y, r], i) => (
      <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={r} fill="var(--hair)" />
    ))}
    {at.map(([x, y, r], i) => (
      <path
        key={i}
        fill="none"
        stroke="var(--shine)"
        strokeWidth="2.4"
        strokeLinecap="round"
        transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(i * 67) % 360})`}
        d={`M${-r * 0.55} ${r * 0.2}A${r * 0.6} ${r * 0.6} 0 1 1 ${r * 0.45} ${r * 0.4}`}
      />
    ))}
  </g>
);

const FLIP = "matrix(-1 0 0 1 400 0)";

/** Draws something on her right side and again on her left. */
const both = (key: string, shape: ReactNode) => (
  <g key={key}>
    <g>{shape}</g>
    <g transform={FLIP}>{shape}</g>
  </g>
);

const LINER = {
  thin: "M131 249C143 233 168 231 185 255C169 240 148 240 134 253Z",
  wing: "M118 239C125 246 130 247 133 245C144 231 168 230 185 255C169 240 148 240 135 254C128 253 121 247 118 239Z",
  puppy: "M121 257C127 255 130 250 133 246C144 232 168 230 185 255C169 240 148 240 137 254C132 260 126 261 121 257Z",
  siren: "M106 234C120 244 128 246 133 245C144 231 168 230 189 257C170 240 148 240 134 254C124 252 113 244 106 234Z",
};

const BLUSH = {
  high: <ellipse cx="136" cy="280" rx="27" ry="11" transform="rotate(-24 136 280)" />,
  apples: <ellipse cx="148" cy="296" rx="21" ry="15" />,
  nose: <ellipse cx="146" cy="290" rx="26" ry="13" />,
  "under-eye": <ellipse cx="150" cy="281" rx="27" ry="11" />,
  temple: <ellipse cx="128" cy="274" rx="31" ry="10" transform="rotate(-38 128 274)" />,
};

const HIGHLIGHT = {
  cheekbone: both("cheekbone", <path d="M122 268C132 268 142 264 152 270C142 276 130 278 122 268Z" />),
  nose: <path key="nose" d="M197 254h6l2 42h-10Z" />,
  lip: <ellipse key="lip" cx="200" cy="319" rx="7" ry="3" />,
  "inner-eye": both("inner-eye", <circle cx="187" cy="256" r="4.5" />),
  brow: both("brow", <path d="M130 229C140 222 150 220 160 220C150 225 140 228 130 229Z" />),
};

/** Where each step's number sits. */
const SPOTS: Record<StepId, [number, number]> = {
  contour: [108, 318],
  blush: [104, 284],
  highlight: [200, 276],
  shadow: [160, 226],
  liner: [104, 238],
  lips: [200, 340],
};

/** A drawn woman in a drape, wearing real shades from the palettes. */
export function Portrait({ coloring, drape, lips, blush, label, look, shades, numbered, posing, className = "portrait" }: Props) {
  const vars = {
    "--skin": coloring.skin,
    "--shade": coloring.shade,
    "--hair": coloring.hair,
    "--shine": coloring.shine,
    "--brow": coloring.brow ?? coloring.hair,
    "--iris": coloring.iris,
    "--drape": drape,
    "--lips": lips,
    "--blush": blush,
  } as CSSProperties;
  const finish = look?.lips.finish ?? "gloss";
  const face = useId();
  const shape = coloring.face ?? AVERAGE;
  const nose = coloring.nose ?? NOSES.Medium;
  const style = coloring.style ?? "Long";
  const outlined = outline(shape);
  /** How far this chin sits from the average one. */
  const drop = shape.bottom - AVERAGE.bottom;

  return (
    <svg
      viewBox={posing ? "0 0 400 940" : "0 0 400 500"}
      preserveAspectRatio={posing ? "xMidYMin slice" : undefined}
      role="img"
      aria-label={label}
      style={vars}
      className={className}
    >
      {/* Hair behind the face */}
      {style === "Long" && (
        <path
          fill="var(--hair)"
          d="M200 82C126 78 76 124 72 200C70 250 64 290 54 330C44 372 50 412 30 448C56 454 76 446 88 432C84 456 74 472 60 484C98 490 128 472 140 440L148 408H252L260 440C272 472 302 490 340 484C326 472 316 456 312 432C324 446 344 454 370 448C350 412 356 372 346 330C336 290 330 250 328 200C324 124 274 78 200 82Z"
        />
      )}
      {style === "Shoulder" && (
        <path
          fill="var(--hair)"
          d="M200 82C126 78 76 124 72 200C70 250 66 286 58 318C52 346 54 366 44 386C70 396 96 394 118 384C160 372 240 372 282 384C304 394 330 396 356 386C346 366 348 346 342 318C334 286 330 250 328 200C324 124 274 78 200 82Z"
        />
      )}
      {style === "Short" && (
        <path fill="var(--hair)" d="M200 78C128 74 82 122 82 196C82 230 88 254 98 268C112 262 288 262 302 268C312 254 318 230 318 196C318 122 272 74 200 78Z" />
      )}
      {style === "Curly" && <Curls at={CURLS_BEHIND} />}
      {/* Neck and shoulders */}
      {style !== "Covered" && (
        <>
          <path fill="var(--skin)" d="M170 330H230V376C234 394 254 402 282 410L200 470L118 410C146 402 166 394 170 376Z" />
          <path fill="var(--shade)" transform={`translate(0 ${drop})`} d="M170 344C182 372 218 372 230 344V366C216 392 184 392 170 366Z" />
          <path fill="none" stroke="var(--shade)" strokeWidth="3" strokeLinecap="round" d="M150 410C164 408 176 412 186 420M250 410C236 408 224 412 214 420" />
        </>
      )}
      {/* Drape, with folds */}
      <path fill="var(--drape)" d="M-10 510V458C26 428 84 416 124 402C142 452 258 452 276 402C316 416 374 428 410 458V950H-10Z" />
      <path fill="#000" opacity=".16" d="M124 402C142 452 258 452 276 402L288 406C264 468 136 468 112 406Z" />
      {!posing && (
        <>
          <path fill="#000" opacity=".16" d="M70 424C88 450 92 480 88 510H62C72 482 76 452 58 428ZM330 424C312 450 308 480 312 510H338C328 482 324 452 342 428Z" />
          <path fill="#fff" opacity=".18" d="M98 412C116 444 122 478 120 510H108C108 478 102 446 86 418ZM302 412C284 444 278 478 280 510H292C292 478 298 446 314 418Z" />
        </>
      )}

      {/* Face */}
      {style === "Short" &&
        both(
          "ear",
          <>
            <ellipse cx={202 - shape.cheek} cy="262" rx="12" ry="21" fill="var(--skin)" />
            <path fill="none" stroke="var(--shade)" strokeWidth="2.5" strokeLinecap="round" d={`M${198 - shape.cheek} 250C${193 - shape.cheek} 256 ${196 - shape.cheek} 266 ${199 - shape.cheek} 272`} />
          </>,
        )}
      <clipPath id={face}>
        <path d={outlined} />
      </clipPath>
      <path fill="var(--skin)" d={outlined} />
      <g clipPath={`url(#${face})`}>
      <path fill="var(--shade)" opacity=".38" d="M111 216C110 246 113 268 119 290C127 322 151 346 176 363C190 372 210 372 224 363C212 366 190 364 178 352C150 332 130 300 126 262C124 244 116 226 111 216Z" />

      {look && shades && (
        <g fill={shades.contour.hex}>
          {look.contour.cheeks > 0 && (
            <g opacity={0.35 + look.contour.cheeks}>
              {both("hollow", <path d="M114 286C130 298 148 304 166 303C152 314 128 308 114 286Z" />)}
            </g>
          )}
          {look.contour.jaw > 0 && (
            <g opacity={0.3 + look.contour.jaw}>
              {both("jaw", <path d="M128 318C140 338 158 352 178 362C160 360 138 344 128 318Z" />)}
            </g>
          )}
          {look.contour.nose > 0 && (
            <g opacity={0.25 + look.contour.nose}>{both("side", <path d={`M189 244H193L${205 - nose} 296H${199 - nose}Z`} />)}</g>
          )}
        </g>
      )}
      <g fill="var(--blush)" opacity={look ? 0.28 + look.blush.strength : posing ? 0.18 : 0.5}>
        {both("blush", BLUSH[look?.blush.place ?? "high"])}
        {look?.blush.place === "nose" && <path d="M172 284C190 276 210 276 228 284C210 292 190 292 172 284Z" />}
      </g>
      {look && shades && (
        <g fill={shades.highlight.hex} opacity={0.35 + look.highlight.strength}>
          {look.highlight.places.map((place) => HIGHLIGHT[place])}
        </g>
      )}

      </g>

      {/* Nose */}
      <path fill="#fff" opacity=".2" d="M197 262H203L204 296H196Z" />
      <path fill="none" stroke="var(--shade)" strokeWidth="3.5" strokeLinecap="round" d={`M${201 - nose} 297C${198 - nose} 301 ${199 - nose} 306 ${204 - nose} 307C${206 - nose * 0.5} 308 195 306 200 310C205 306 ${194 + nose * 0.5} 308 ${196 + nose} 307C${201 + nose} 306 ${202 + nose} 301 ${199 + nose} 297`} />

      {/* Eyes */}
      {both(
        "eye",
        <>
          {look && shades ? (
            <>
              <path fill={shades.crease.hex} opacity={look.eyes.crease} d="M128 240C138 218 172 216 187 244C170 230 146 230 128 240Z" />
              <path fill={shades.lid.hex} opacity={0.25 + look.eyes.lid} d="M133 247C142 229 170 227 185 252C168 238 147 238 133 247Z" />
              <path fill={shades.outer.hex} opacity={look.eyes.outer} d="M120 238C128 228 138 226 146 230C140 238 134 246 132 252C126 250 121 245 120 238Z" />
              {look.eyes.under !== "none" && (
                <path
                  fill={look.eyes.under === "shimmer" ? shades.lid.hex : shades.crease.hex}
                  opacity={look.eyes.under === "shimmer" ? 0.7 : 0.4}
                  d="M136 257C148 267 170 267 183 257C172 274 148 274 136 257Z"
                />
              )}
            </>
          ) : (
            <path fill="var(--shade)" opacity=".5" d="M133 247C142 227 170 225 186 252C168 237 147 237 133 247Z" />
          )}
          <path fill="none" stroke="var(--shade)" strokeWidth="2.5" strokeLinecap="round" d="M138 233C150 223 170 224 181 237" />
          <path fill="#fff" d="M134 253C143 237 168 234 183 255C170 266 146 266 134 253Z" />
          <circle cx="160" cy="250" r="11.5" fill="var(--iris)" />
          <circle cx="160" cy="250" r="5.5" fill="#120B09" />
          <path fill="#1D1210" d={LINER[look ? (look.liner ?? "thin") : posing ? "thin" : "wing"]} />
          <path fill="none" stroke="#1D1210" strokeWidth="2.4" strokeLinecap="round" d="M132 247L124 240M138 240L132 232M147 235L143 226M157 232L156 223M168 234L169 226" />
          <path fill="var(--brow)" d="M124 222C136 207 160 204 186 214C187 219 185 221 181 221C160 214 142 215 127 227Z" />
        </>,
      )}
      <g fill="#fff">
        <circle cx="164.5" cy="245.5" r="3.8" />
        <circle cx="244.5" cy="245.5" r="3.8" />
        <circle cx="156" cy="255" r="1.8" />
        <circle cx="236" cy="255" r="1.8" />
      </g>

      {/* Lips */}
      <g transform={`translate(0 ${drop * 0.5})`}>
        <path
          fill="var(--lips)"
          opacity={finish === "gradient" ? 0.5 : 1}
          d="M170 333C181 326 191 319 200 325C209 319 219 326 230 333C222 351 212 357 200 357C188 357 178 351 170 333Z"
        />
        {finish === "gradient" && <path fill="var(--lips)" d="M182 333C190 329 195 326 200 329C205 326 210 329 218 333C212 345 207 348 200 348C193 348 188 345 182 333Z" />}
        <path fill="#000" opacity=".09" d="M170 333C181 326 191 319 200 325C209 319 219 326 230 333C219 336 209 335 200 338C191 335 181 336 170 333Z" />
        <path fill="none" stroke="#000" opacity=".3" strokeWidth="1.8" strokeLinecap="round" d="M172 333C181 336 191 335 200 338C209 335 219 336 228 333" />
        {finish === "lined" && (
          <path fill="none" stroke="#000" opacity=".35" strokeWidth="2.2" strokeLinejoin="round" d="M170 333C181 326 191 319 200 325C209 319 219 326 230 333C222 351 212 357 200 357C188 357 178 351 170 333Z" />
        )}
        {finish !== "full" && <path fill="none" stroke="#fff" opacity=".6" strokeWidth="3.5" strokeLinecap="round" d="M190 346.5C196 349 204 349 210 346.5" />}
      </g>
      <circle cx="238" cy="322" r="1.9" fill="#2A1712" opacity=".75" />

      {/* Hair in front */}
      {(style === "Long" || style === "Shoulder") &&
        both(
          "front",
          <>
            <path
              fill="var(--hair)"
              d={
                style === "Long"
                  ? "M106 186C90 240 92 286 78 330C68 366 76 402 56 442C84 446 108 430 114 402C120 376 106 350 110 318C114 288 108 262 114 232Z"
                  : "M106 186C92 236 94 280 82 316C74 344 80 366 66 388C92 392 112 380 116 356C120 338 108 328 110 306C114 282 108 258 114 232Z"
              }
            />
            <path fill="var(--hair)" d="M202 100C158 96 114 126 102 178C96 206 100 234 86 266C108 268 122 252 128 230C136 204 152 186 170 166C188 148 198 128 202 100Z" />
            <path fill="var(--shine)" d="M194 112C160 122 130 148 118 184C112 206 112 230 100 254C114 248 122 234 127 216C136 190 154 172 172 152C184 138 191 126 194 112Z" />
            <g fill="none" stroke="var(--shine)" strokeWidth="3" strokeLinecap="round">
              <path d={style === "Long" ? "M94 288C84 330 94 366 78 408" : "M96 288C88 320 94 344 84 370"} />
              <path d={style === "Long" ? "M72 316C62 356 70 392 54 428" : "M74 306C66 332 72 352 62 374"} strokeWidth="2.2" />
              {style === "Long" && <path d="M104 300C98 344 112 372 102 410" strokeWidth="2.2" />}
            </g>
          </>,
        )}
      {style === "Short" && (
        <g>
          <path
            fill="var(--hair)"
            d="M238 100C176 86 104 122 92 196C88 224 92 250 104 272C106 240 118 214 148 198C190 178 226 168 250 138C266 160 280 184 290 212C296 232 296 252 296 272C308 250 312 224 308 196C298 134 268 106 238 100Z"
          />
          <g fill="none" stroke="var(--shine)" strokeWidth="3.5" strokeLinecap="round">
            <path d="M232 116C184 120 134 150 112 204" />
            <path d="M242 128C206 146 160 156 128 190" />
            <path d="M262 128C280 150 294 178 300 208" />
          </g>
        </g>
      )}
      {style === "Curly" && <Curls at={CURLS_IN_FRONT} />}
      {style === "Covered" ? (
        <g>
          <path
            fill="var(--drape)"
            fillRule="evenodd"
            d={`M200 80C122 76 78 128 76 210C74 272 92 324 78 392C104 452 296 452 322 392C308 324 326 272 324 210C322 128 278 76 200 80ZM200 142C152 142 117 174 116 222C115 272 132 ${328 + drop} 170 ${360 + drop}C188 ${374 + drop} 212 ${374 + drop} 230 ${360 + drop}C268 ${328 + drop} 285 272 284 222C283 174 248 142 200 142Z`}
          />
          <g fill="none" stroke="#000" opacity=".2" strokeWidth="4" strokeLinecap="round">
            <path d="M200 142C152 142 117 174 116 222C115 260 124 296 142 326" />
            <path d="M200 142C248 142 283 174 284 222C285 260 276 296 258 326" />
            <path d="M150 366C180 404 236 410 288 384" />
            <path d="M112 372C156 424 232 432 306 404" />
            <path d="M132 112C108 134 96 168 94 204" />
          </g>
        </g>
      ) : (
        both("hoop", <circle cx={style === "Short" ? 196 - shape.cheek : 106} cy="306" r="12" fill="none" stroke="#DDA24E" strokeWidth="4" />)
      )}

      {posing && (
        <g transform="translate(-8 0)">
          <rect x="290" y="178" width="104" height="140" rx="2" fill="#fff" stroke="#C9C2BE" strokeWidth="2" />
          <path fill="#000" opacity=".14" d="M320 950V520C312 470 316 420 326 380L392 378C404 430 412 480 414 530V950Z" />
          <path fill="var(--drape)" d="M326 950V520C318 470 320 424 330 384L390 382C402 430 412 480 414 530V950Z" />
          <path fill="var(--skin)" d="M334 392C326 360 328 330 336 306C338 294 352 294 352 306L354 328C354 316 368 316 369 328L370 338C371 328 383 329 384 339C388 358 388 376 384 392Z" />
          <path fill="none" stroke="var(--shade)" strokeWidth="2.5" strokeLinecap="round" d="M353 326V350M370 336V354" />
          <ellipse cx="343" cy="304" rx="5" ry="8" fill="var(--color-cherry)" />
        </g>
      )}

      {numbered?.map((step, i) => (
        <g key={step}>
          <circle cx={SPOTS[step][0]} cy={SPOTS[step][1] + (step === "lips" ? drop * 0.5 : 0)} r="12" fill="var(--color-ink)" stroke="#fff" strokeWidth="2" />
          <text x={SPOTS[step][0]} y={SPOTS[step][1] + 5 + (step === "lips" ? drop * 0.5 : 0)} textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
