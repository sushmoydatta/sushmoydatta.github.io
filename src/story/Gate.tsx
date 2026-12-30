/* The main gate of IIUC, drawn from a photo: two curved wings that almost meet, each with a medallion.
   One half is drawn and mirrored around x = 0. The ground is y = 330. */
const WING = "M-250 40C-250-96-160-170-30-190V-146C-44-138-58-134-70-132C-130-112-160-60-160 40Z";

function Half() {
  return (
    <g>
      <path d={WING} fill="#f1dfae" />
      <path d="M-226 40C-226-82-146-150-34-170M-196 40C-196-58-140-118-62-140" fill="none" stroke="#d9bd7d" strokeWidth="9" />
      <rect x="-268" y="36" width="126" height="18" fill="#e5c98a" />
      <rect x="-256" y="54" width="100" height="276" fill="#f1dfae" />
      <rect x="-236" y="76" width="60" height="80" fill="#b4674c" />
      <path d="M-290 330V210Q-290 130-225 110Q-168 128-168 210V330Z" fill="#e5c98a" />
      <path d="M-270 330V220Q-268 166-225 146Q-188 166-188 220V330Z" fill="#c9a766" />
      <path d="M-190 330V180Q-138 196-136 260V330Z" fill="#f7e9c4" />
    </g>
  );
}

export function Gate() {
  return (
    <g>
      <g className="hills" fill="#b9777f">
        <path d="M-720 330Q-520 120-300 200Q-120 60 90 190Q300 110 620 330Z" opacity="0.55" />
      </g>
      {[-420, -360, 330, 400].map((x, i) => (
        <g key={x}>
          <rect x={x - 5} y={250} width="10" height="80" fill="#4a2a3f" />
          <circle cx={x} cy={232 - (i % 2) * 20} r={44 + (i % 3) * 8} fill="#3f6b52" />
        </g>
      ))}
      <Half />
      <g transform="scale(-1 1)">
        <Half />
      </g>
      {[-42, 42].map((x) => (
        <g key={x} transform={`translate(${x} -163)`}>
          <circle r="27" fill="#f7e9c4" />
          <circle r="21" fill="#d9a63f" />
          <text textAnchor="middle" y="6" fontSize="16" fontWeight="800" fill="#27305c">
            IIUC
          </text>
        </g>
      ))}
      <g textAnchor="middle" fill="#6b4a26" fontSize="11" fontWeight="750">
        <text x="-206" y="2">আন্তর্জাতিক</text>
        <text x="-206" y="16">ইসলামী বিশ্ববিদ্যালয়</text>
        <text x="206" y="2">INTERNATIONAL</text>
        <text x="206" y="16">ISLAMIC UNIVERSITY</text>
      </g>
    </g>
  );
}
