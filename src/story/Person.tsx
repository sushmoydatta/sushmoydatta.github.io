/* The same person in both campus scenes: black hair swept to one side, glasses, pink shirt, jeans.
   Drawn facing left, standing on y = 330, with the head centred on x = 20. `stride` swings the legs. */
const SKIN = "#c98a63";
const SHADE = "#a96f4c";

export function Person({ stride = 0 }: { stride?: number }) {
  const leg = (hip: number, swing: number) => `M${hip} 232L${hip + swing * 12} 276L${hip + swing * 24} 318`;
  const a = Math.sin(stride);
  return (
    <g>
      <g strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={leg(34, -a)} stroke="#2c4368" strokeWidth="24" />
        <path d={leg(12, a)} stroke="#3a5684" strokeWidth="24" />
        <path d={`M${34 - a * 24} 325h-18M${12 + a * 24} 325h-18`} stroke="#2b1a3d" strokeWidth="13" />
      </g>
      <path d="M-6 128Q20 110 48 126Q58 180 52 240H-4Q-10 180-6 128Z" fill="#f3c6c6" />
      <path d="M30 118Q56 140 52 240H34Q40 170 30 118Z" fill="#e4a9ae" />
      <path d="M10 116L20 132L32 114" fill="none" stroke="#fbe0de" strokeWidth="6" strokeLinejoin="round" />
      <rect x="13" y="96" width="16" height="22" fill={SHADE} />
      <path d="M-1 76Q-3 56 20 55Q43 56 43 80Q43 108 20 108Q3 108-1 92L-7 90L-1 82Z" fill={SKIN} />
      <path d="M-4 70C-12 46 8 38 24 42C44 40 54 58 46 86C44 96 40 98 38 94C38 82 36 72 26 66C16 70 6 70-4 70Z" fill="#1c1420" />
      <path d="M-4 66C4 48 26 46 40 56" fill="none" stroke="#453552" strokeWidth="3" strokeLinecap="round" />
      <circle cx="31" cy="83" r="5" fill={SHADE} />
      <g fill="none" stroke="#1a1430" strokeWidth="2.400">
        <rect x="-3" y="74" width="15" height="11" rx="3" />
        <path d="M12 78L30 81" />
      </g>
    </g>
  );
}

/* Forearm, hand and lit phone, reaching out to the left. */
export function PhoneArm() {
  return (
    <g>
      <path d="M14 142L4 184L-20 164" stroke="#e4a9ae" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="-23" cy="161" r="8" fill={SKIN} />
      <g transform="rotate(-18 -28 148)">
        <rect x="-36" y="134" width="16" height="29" rx="3" fill="#1a1430" />
        <rect x="-33.500" y="137" width="11" height="23" rx="1" fill="#cfe8ff" />
      </g>
    </g>
  );
}
