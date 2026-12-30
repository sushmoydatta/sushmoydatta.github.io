/* A forearm wearing a small patch antenna. The antenna's centre is 0,0. */
export function Wrist() {
  return (
    <g transform="rotate(24)">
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
      {/* sleeve */}
      <path d="M326-132L1100-160V160L326 132Q312 0 326-132Z" fill="#1f6b73" />
      <path d="M326 132L1100 160V70L320 62Q320 100 326 132Z" fill="#185660" />
      <rect x="304" y="-138" width="46" height="276" rx="16" fill="#2a828a" />

      {/* strap and antenna */}
      <path d="M-64-103H64L70 0L64 103H-64L-70 0Z" fill="#2b1a3d" />
      <path d="M-64 103H64L67 60H-67Z" fill="#1d1029" />
      <rect x="-76" y="-66" width="152" height="132" rx="8" fill="#17493b" />
      <rect x="-76" y="-70" width="152" height="130" rx="8" fill="#2f7a5c" />
      <path d="M-5 6V60H5V6Z" fill="#f0a868" />
      <path d="M-50-52H50V30H14V8H5V30H-5V8H-14V30H-50Z" fill="#f0a868" />
      <path d="M-50-52H50V-44H-50Z" fill="#ffd0a0" />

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
