/** The things standing on the vanity table. Decorative, so hidden from screen readers. */

export function Lipstick({ color, light = false }: { color: string; light?: boolean }) {
  return (
    <svg viewBox="0 0 60 180" aria-hidden="true">
      <path fill={color} d="M16 84V34C16 20 26 12 44 6V84Z" />
      <path fill="#000" opacity=".14" d="M34 84V10L44 6V84Z" />
      <path fill="#fff" opacity=".28" d="M20 80V38C20 32 22 28 26 25V80Z" />
      <rect x="11" y="80" width="38" height="30" rx="3" fill="#E9B872" />
      <path fill="#000" opacity=".14" d="M36 80H46Q49 80 49 83V107Q49 110 46 110H36Z" />
      <rect x="5" y="106" width="50" height="74" rx="5" fill={light ? "#FFF4EE" : "#4A0E22"} />
      <path fill="#000" opacity=".16" d="M38 106H50Q55 106 55 111V175Q55 180 50 180H38Z" />
      <rect x="12" y="112" width="6" height="60" rx="3" fill="#fff" opacity=".2" />
    </svg>
  );
}

export function PowderCompact({ blush, lips }: { blush: string; lips: string }) {
  return (
    <svg viewBox="0 0 240 200" aria-hidden="true">
      <ellipse cx="120" cy="82" rx="86" ry="80" fill="#4A0E22" />
      <ellipse cx="120" cy="82" rx="70" ry="64" fill="#E9EEF0" />
      <path stroke="#fff" strokeWidth="10" strokeLinecap="round" d="M74 104L130 26M92 122L160 28" />
      <path fill="#4A0E22" d="M14 156H226L216 182C210 196 202 200 190 200H50C38 200 30 196 24 182Z" />
      <ellipse cx="120" cy="156" rx="106" ry="22" fill="#6E1B36" />
      <ellipse cx="82" cy="155" rx="42" ry="12" fill={blush} />
      <ellipse cx="158" cy="155" rx="42" ry="12" fill={lips} />
      <path stroke="#fff" opacity=".5" strokeWidth="3" fill="none" strokeLinecap="round" d="M58 151Q80 142 104 149" />
    </svg>
  );
}

export function Perfume() {
  return (
    <svg viewBox="0 0 150 190" aria-hidden="true">
      <rect x="56" y="8" width="38" height="34" rx="6" fill="#4A0E22" />
      <rect x="62" y="40" width="26" height="16" fill="#E9B872" />
      <path fill="#FBE3E0" d="M36 56H114C132 56 144 70 144 88V158C144 176 132 190 114 190H36C18 190 6 176 6 158V88C6 70 18 56 36 56Z" />
      <path fill="#F08A80" d="M6 118H144V158C144 176 132 190 114 190H36C18 190 6 176 6 158Z" />
      <path fill="#000" opacity=".08" d="M112 56H114C132 56 144 70 144 88V158C144 176 132 190 114 190H112Z" />
      <rect x="36" y="96" width="78" height="54" rx="4" fill="#FFF8F0" />
      <path fill="#B3123E" d="M75 134C59 122 53 116 57 108C61 101 70 102 75 109C80 102 89 101 93 108C97 116 91 122 75 134Z" />
    </svg>
  );
}

export function Brush() {
  return (
    <svg viewBox="0 0 260 60" aria-hidden="true">
      <path fill="#F3B7C4" d="M258 30C234 52 200 58 166 48V12C200 2 234 8 258 30Z" />
      <path fill="#000" opacity=".1" d="M258 30C234 52 200 58 166 48V34C200 40 230 38 258 30Z" />
      <rect x="138" y="14" width="30" height="32" rx="3" fill="#E9B872" />
      <path fill="#4A0E22" d="M138 18V42L10 36Q0 30 10 24Z" />
    </svg>
  );
}
