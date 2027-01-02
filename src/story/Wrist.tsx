/* A forearm wearing a small patch antenna as a watch. The antenna's centre is 0,0. */
export function Wrist() {
  return (
    <g>
      {/* hand: thumb, fingers, palm */}
      <path d="M-205 70C-250 120-300 140-350 138" stroke="#8a4f35" strokeWidth="54" strokeLinecap="round" fill="none" />
      <g stroke="#9c5c3e" strokeWidth="47" strokeLinecap="round" fill="none">
        <path d="M-330-62C-400-66-440-46-470-14" />
        <path d="M-335-20C-410-20-452 4-478 36" />
        <path d="M-330 22C-398 26-436 46-460 74" />
        <path d="M-318 60C-370 66-400 82-420 104" />
      </g>
      <g stroke="#7f472f" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M-340-41C-380-41-405-34-428-18" />
        <path d="M-342 1C-384 4-410 12-434 30" />
        <path d="M-332 42C-368 46-390 54-408 66" />
      </g>
      <path d="M340-98C200-98 60-90-90-88C-160-88-220-104-300-92C-352-84-366-50-366-8C-366 50-346 92-290 98C-220 104-160 90-90 88C60 90 200 98 340 98Z" fill="#a9674a" />
      <path d="M340 98C200 98 60 90-90 88C-160 90-220 104-290 98C-318 95-338 82-350 62C-250 72-120 52-20 54C120 56 230 62 340 62Z" fill="#8a4f35" />
      {/* sleeve, to the elbow */}
      <path d="M326-118L480-114A114 114 0 0 1 480 114L326 118Q312 0 326-118Z" fill="#f3c6c6" />
      <path d="M326 118L480 114A114 114 0 0 0 560 80L322 58Q320 92 326 118Z" fill="#e4a9ae" />
      <rect x="304" y="-124" width="46" height="248" rx="16" fill="#fbe0de" />

      {/* a watch: strap, metal case, crown, and the patch antenna as its face */}
      <path d="M-52-103H52L60 0L52 103H-52L-60 0Z" fill="#2b1a3d" />
      <path d="M-52 103H52L55 60H-55Z" fill="#1d1029" />
      <rect x="62" y="-14" width="14" height="28" rx="5" fill="#8d8aa0" />
      <rect x="-68" y="-66" width="136" height="136" rx="30" fill="#6f6b84" />
      <rect x="-68" y="-72" width="136" height="136" rx="30" fill="#c9c6d8" />
      <rect x="-57" y="-61" width="114" height="114" rx="20" fill="#17493b" />
      <path d="M-4 8V46H4V8Z" fill="#f0a868" />
      <path d="M-36-40H36V24H11V8H4V24H-4V8H-11V24H-36Z" fill="#f0a868" />
      <path d="M-36-40H36V-33H-36Z" fill="#ffd0a0" />
      <path d="M-48-46Q-20-62 22-60" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />

      {/* pulse along the arm */}
      <path className="pulse" pathLength="100" d="M292 0H262L250-10L240 0H222L210-46L194 40L182 0H166L154-14L142 0H84" fill="none" stroke="#ffe7c4" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
    </g>
  );
}

export function WristWaves() {
  return (
    <g className="waves" fill="none" stroke="#2b1a3d" strokeWidth="5" strokeLinecap="round">
      {[0, 1, 2].map((i) => (
        <path key={i} style={{ animationDelay: `${i * 0.18}s` }} d={arc(105 + i * 38)} />
      ))}
    </g>
  );
}

const arc = (r: number) => {
  const a = (d: number) => [Math.cos((d * Math.PI) / 180) * r, Math.sin((d * Math.PI) / 180) * r].map((n) => n.toFixed(1)).join(" ");
  return `M${a(-104)}A${r} ${r} 0 0 1 ${a(-28)}`;
};
