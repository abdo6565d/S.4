"use client";
/** Hand-made SVG/CSS animation per course (no external assets). */
export function RoboticsAnimation() {
  return (
    <svg viewBox="0 0 320 240" className="h-full w-full" role="img" aria-label="Robot arm animation">
      <circle cx="262" cy="52" r="30" fill="none" stroke="#ffb37a" strokeWidth="10" strokeDasharray="8 7" className="anim-spin-slow" style={{ transformOrigin: "262px 52px" }} />
      <circle cx="52" cy="196" r="22" fill="none" stroke="#7fb2e5" strokeWidth="8" strokeDasharray="6 6" className="anim-spin-slow" style={{ transformOrigin: "52px 196px" }} />
      <path d="M40 214 H292" stroke="#14406e" strokeWidth="5" strokeLinecap="round" className="anim-dash" />
      <g className="anim-swing" style={{ transformOrigin: "96px 196px" }}>
        <rect x="82" y="178" width="30" height="34" rx="7" fill="#082544" />
        <path d="M97 182 L168 92 L238 118" fill="none" stroke="#082544" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="168" cy="92" r="17" fill="#fff" stroke="#ff6a00" strokeWidth="7" />
        <circle cx="238" cy="118" r="14" fill="#fff" stroke="#ff6a00" strokeWidth="6" />
        <path d="M238 118 l26 30 M238 118 l-4 38" stroke="#082544" strokeWidth="10" strokeLinecap="round" />
      </g>
      <rect x="238" y="176" width="44" height="36" rx="8" fill="#ff6a00" className="anim-floaty" />
      <circle cx="252" cy="192" r="5" fill="#fff" /><circle cx="268" cy="192" r="5" fill="#fff" />
    </svg>
  );
}
export function GameAnimation() {
  return (
    <svg viewBox="0 0 320 240" className="h-full w-full" role="img" aria-label="Game animation">
      {[70, 140, 210].map((x, i) => (
        <g key={x} className="anim-coin" style={{ animationDelay: `${i * 0.35}s`, transformOrigin: `${x}px 62px` }}>
          <circle cx={x} cy="62" r="17" fill="#ffd23f" stroke="#f59e0b" strokeWidth="5" />
          <text x={x} y="69" textAnchor="middle" fontWeight="800" fill="#92400e">$</text>
        </g>
      ))}
      <g className="anim-bounce-sprite">
        <rect x="128" y="104" width="58" height="58" rx="14" fill="#7c3aed" />
        <circle cx="147" cy="128" r="6" fill="#fff" /><circle cx="168" cy="128" r="6" fill="#fff" />
        <path d="M146 146 q11 9 22 0" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
        <rect x="150" y="82" width="14" height="24" rx="6" fill="#f472b6" />
      </g>
      <rect x="34" y="196" width="252" height="16" rx="8" fill="#312e81" />
      <rect x="34" y="196" width="84" height="16" rx="8" fill="#22c55e" />
      <path d="M238 196 l16-34 16 34z" fill="#ef4444" />
    </svg>
  );
}
export function MobileAnimation() {
  return (
    <div className="flex h-full items-center justify-center" role="img" aria-label="Mobile app animation">
      <div className="anim-floaty w-32 rounded-[1.7rem] border-[6px] border-navy-900 bg-white p-3 shadow-card">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-navy-100" />
        <div className="mb-2 rounded-xl bg-sky-500 px-3 py-2 text-xs font-bold text-white">My App ✓</div>
        {["Habit done", "New level", "Great job!"].map((s, i) => (
          <div key={s} className="mb-2 flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-[11px] font-semibold text-navy-800"
               style={{ animation: `popIn .8s ${i * 0.55}s both infinite alternate` }}>
            <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />{s}
          </div>
        ))}
        <div className="mt-3 rounded-full bg-brand-500 py-2 text-center text-xs font-bold text-white">Tap!</div>
      </div>
    </div>
  );
}
export function WebAnimation() {
  const lines = ["<h1>Forge the Future</h1>", "const skills = ['HTML','CSS','JS'];", "app.build(project);", "deploy('mindivora'); ✓"];
  return (
    <div className="flex h-full items-center justify-center p-4" role="img" aria-label="Code browser animation">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-navy-900 shadow-card">
        <div className="flex items-center gap-2 bg-navy-800 px-4 py-2.5">
          <span className="h-3 w-3 rounded-full bg-red-400" /><span className="h-3 w-3 rounded-full bg-yellow-400" /><span className="h-3 w-3 rounded-full bg-green-400" />
          <span className="ms-2 rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-white/80">mindivora.site</span>
        </div>
        <div className="space-y-2.5 p-4 font-mono text-[13px] leading-relaxed text-emerald-300" dir="ltr">
          {lines.map((l, i) => (
            <div key={l} className="code-line" style={{ animationDelay: `${i * 0.85}s` }}>{l}{i === lines.length - 1 && <span className="caret">▌</span>}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
export function Design3DAnimation() {
  return (
    <div className="cube-scene flex h-full items-center justify-center" role="img" aria-label="3D cube animation">
      <div className="cube">
        {["3D", "CAD", "Print", "Design", "Forge", "★"].map((s) => <div key={s} className="cube-face">{s}</div>)}
      </div>
    </div>
  );
}
export function CourseAnimation({ kind }: { kind: string }) {
  switch (kind) {
    case "game": return <GameAnimation />;
    case "mobile": return <MobileAnimation />;
    case "web": return <WebAnimation />;
    case "design3d": return <Design3DAnimation />;
    default: return <RoboticsAnimation />;
  }
}
