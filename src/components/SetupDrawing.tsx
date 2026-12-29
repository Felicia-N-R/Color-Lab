/** Shows how to sit: hair tied back, eyes open, paper beside one cheek. */
export function SetupDrawing({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 360 480"
      width="360"
      height="480"
      preserveAspectRatio="xMidYMid slice"
      className={compact ? "block h-60 w-full min-[52rem]:h-full" : "block h-full w-full"}
      role="img"
      aria-label="Drawing: a face looking straight ahead, hair tied back with a ribbon, with a sheet of white paper held beside one cheek."
    >
      <g stroke="#2b2b2b" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M-20 500c8-84 62-104 128-116 18-4 26-12 26-30v-36h72v36c0 18 8 26 26 30 66 12 120 32 128 116Z" fill="#c4c4c4" />
        <path d="M134 334c20 22 52 22 72 0v20c-18 18-54 18-72 0Z" fill="#a9a9a9" stroke="none" />

        <circle cx="170" cy="82" r="40" fill="#6b6b6b" />
        <path d="M92 226c-14-84 22-136 78-136s92 52 78 136Z" fill="#6b6b6b" />
        <path d="M100 208c0-56 24-88 70-88s70 32 70 88c0 70-28 134-70 134s-70-64-70-134Z" fill="#f2f2f2" />
        <path d="M100 206c4-44 30-70 70-70s66 26 70 70c2-62-22-98-70-98s-72 36-70 98Z" fill="#6b6b6b" />
        <path d="M99 214c-12-6-16 6-12 20 3 12 10 20 17 18M241 214c12-6 16 6 12 20-3 12-10 20-17 18" fill="#f2f2f2" />

        <path d="M170 112c-18-22-46-26-50-12-3 14 26 22 50 12Zm0 0c18-22 46-26 50-12 3 14-26 22-50 12Z" fill="#b3123e" />
        <path d="M164 114c-6 12-14 20-24 24M176 114c6 12 14 20 24 24" fill="none" stroke="#b3123e" strokeWidth="7" />
        <circle cx="170" cy="112" r="7" fill="#b3123e" />

        <g fill="none">
          <path d="M122 190q16-10 30-2M188 188q14-8 30 2" />
          <path d="M122 214q15-13 30 0q-15 9-30 0ZM188 214q15-13 30 0q-15 9-30 0Z" fill="#fff" />
          <path d="M170 224v26q-7 7-12 3" />
        </g>
        <circle cx="137" cy="212" r="5.5" fill="#2b2b2b" />
        <circle cx="203" cy="212" r="5.5" fill="#2b2b2b" />
        <path d="M150 290q10-7 20-1q10-6 20 1q-20 17-40 0Z" fill="#b9b9b9" />

        <rect x="262" y="176" width="78" height="104" fill="#fff" />
        <path d="M292 392c-4-44-2-74 4-104c2-14 22-14 24 0c6 34 20 70 40 96l10 116h-70Z" fill="#c4c4c4" />
        <path d="M294 300c-6-14-6-34 2-42c6-5 11 0 11 7v13c9-6 19-2 20 8c1 8-2 13-5 18Z" fill="#f2f2f2" />
      </g>
    </svg>
  );
}
