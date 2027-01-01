import type { CSSProperties } from "react";

const colors = [
  { name: "Primary lime", hex: "#A4FF00", usage: "Progress, success, primary actions", tone: "lime" },
  { name: "Active lime", hex: "#8CE800", usage: "Active states and gradient finish", tone: "lime-dark" },
  { name: "Challenge blue", hex: "#5E5CE6", usage: "Challenges and goal-related accents", tone: "blue" },
  { name: "PR amber", hex: "#FF9F0A", usage: "Personal records and achievements", tone: "amber" },
  { name: "Card surface", hex: "#141416", usage: "Cards and elevated UI", tone: "surface" },
  { name: "Page background", hex: "#0B0B0D", usage: "Main application background", tone: "background" },
  { name: "Secondary text", hex: "#8E8E93", usage: "Supporting labels and metadata", tone: "muted" },
  { name: "Primary text", hex: "#FFFFFF", usage: "Headings and primary content", tone: "white" },
];

const rules = [
  "Use lime (#A4FF00) sparingly for progress, success and key actions.",
  "Keep the interface dark, clean and minimal. Avoid large areas of bright colour.",
  "Use subtle borders and layered surfaces to create depth without visual clutter.",
  "Maintain strong contrast and readable text sizes throughout the app.",
  "Use consistent 8px spacing increments and 12px standard corner radii.",
  "Use gradients for standout CTAs and selected hero treatments, not every component.",
  "Keep interaction states clear: default, hover, pressed, focus and disabled.",
  "Use one consistent outline icon style with restrained accent colouring.",
];

const typography = [
  { name: "Display", size: "36–48px", weight: "700–800", sample: "Train Smarter." },
  { name: "Page title", size: "28–32px", weight: "700", sample: "Your Progress" },
  { name: "Section heading", size: "18–22px", weight: "600", sample: "Training Overview" },
  { name: "Body", size: "14–16px", weight: "400–500", sample: "Build consistency with every workout." },
  { name: "Caption", size: "12–13px", weight: "400–500", sample: "Updated just now" },
];

function Swatch({ name, hex, usage, tone }: (typeof colors)[number]) {
  return (
    <div className="swatch-item">
      <div className={`swatch swatch-${tone}`} />
      <div className="swatch-meta">
        <strong>{name}</strong>
        <code>{hex}</code>
        <span>{usage}</span>
      </div>
    </div>
  );
}

export default function DesignSystemPage() {
  return (
    <main className="design-page">
      <style>{`
        :root { color-scheme: dark; }
        * { box-sizing: border-box; }
        .design-page { min-height: 100vh; background: #0B0B0D; color: #fff; padding: 48px clamp(20px, 5vw, 76px) 72px; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
        .ds-wrap { max-width: 1440px; margin: 0 auto; }
        .ds-header { display:flex; align-items:flex-end; justify-content:space-between; gap:24px; padding-bottom:34px; border-bottom:1px solid rgba(255,255,255,.10); margin-bottom:30px; }
        .brand { display:flex; align-items:center; gap:18px; }
        .brand-mark { font-size:42px; line-height:1; font-weight:900; letter-spacing:-5px; font-style:italic; }
        .brand-name { font-size:clamp(25px,3vw,42px); font-weight:800; letter-spacing:-1.8px; }
        .brand-divider { width:1px; height:48px; background:rgba(255,255,255,.22); margin:0 8px; }
        .eyebrow { color:#8E8E93; font-size:11px; text-transform:uppercase; letter-spacing:2px; font-weight:700; margin:0 0 8px; }
        .ds-title { font-size:clamp(25px,3vw,38px); letter-spacing:-1.2px; margin:0; }
        .tagline { color:#B8B8BE; font-size:14px; text-align:right; font-weight:600; line-height:1.5; }
        .tagline span { color:#A4FF00; }
        .section { margin-top:28px; }
        .section-head { display:flex; align-items:end; justify-content:space-between; gap:16px; margin-bottom:14px; }
        .section-head h2 { font-size:18px; margin:0; letter-spacing:-.3px; }
        .section-head p { color:#8E8E93; font-size:13px; margin:5px 0 0; }
        .grid { display:grid; gap:14px; }
        .grid-colours { grid-template-columns:repeat(4,minmax(0,1fr)); }
        .grid-two { grid-template-columns:repeat(2,minmax(0,1fr)); }
        .grid-three { grid-template-columns:repeat(3,minmax(0,1fr)); }
        .panel { background:linear-gradient(145deg,#19191D,#121214); border:1px solid rgba(255,255,255,.09); border-radius:16px; padding:20px; min-width:0; }
        .swatch-item { display:flex; gap:12px; align-items:center; min-width:0; }
        .swatch { width:54px; height:54px; flex:0 0 54px; border-radius:13px; border:1px solid rgba(255,255,255,.13); }
        .swatch-lime { background:#A4FF00; } .swatch-lime-dark { background:#8CE800; } .swatch-blue { background:#5E5CE6; } .swatch-amber { background:#FF9F0A; } .swatch-surface { background:#141416; } .swatch-background { background:#0B0B0D; } .swatch-muted { background:#8E8E93; } .swatch-white { background:#fff; }
        .swatch-meta { display:flex; flex-direction:column; gap:3px; min-width:0; }
        .swatch-meta strong { font-size:13px; } .swatch-meta code { color:#B8B8BE; font-size:12px; } .swatch-meta span { color:#8E8E93; font-size:11px; line-height:1.35; }
        .gradient { height:78px; border-radius:13px; background:linear-gradient(105deg,#B8FF2C 0%,#A4FF00 55%,#8CE800 100%); margin-bottom:12px; }
        .gradient-label { display:flex; justify-content:space-between; gap:12px; color:#B8B8BE; font-size:12px; }
        .gradient-label strong { color:#fff; font-size:14px; }
        .type-row { display:flex; justify-content:space-between; align-items:baseline; gap:16px; padding:12px 0; border-bottom:1px solid rgba(255,255,255,.07); }
        .type-row:last-child { border:0; padding-bottom:0; }
        .type-row small { color:#8E8E93; white-space:nowrap; }
        .type-display { font-size:32px; font-weight:800; letter-spacing:-1.3px; }
        .type-page { font-size:25px; font-weight:700; letter-spacing:-.8px; }
        .type-section { font-size:19px; font-weight:600; }
        .type-body { font-size:15px; color:#D1D1D6; }
        .type-caption { font-size:12px; color:#8E8E93; }
        .button-row { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin:16px 0; }
        .demo-button { border:0; border-radius:999px; padding:12px 19px; font-weight:700; font-size:13px; background:linear-gradient(105deg,#B8FF2C,#A4FF00 55%,#8CE800); color:#10110A; }
        .demo-secondary { border:1px solid rgba(255,255,255,.18); border-radius:999px; padding:11px 18px; color:#fff; background:#252529; font-weight:600; font-size:13px; }
        .demo-text { color:#fff; background:transparent; border:0; font-weight:600; font-size:13px; padding:10px; }
        .state { border-radius:999px; padding:10px 15px; font-size:12px; font-weight:700; color:#10110A; background:#A4FF00; }
        .state-hover { background:#8CE800; } .state-disabled { background:#303036; color:#77777F; }
        .sample-card { background:#141416; border:1px solid rgba(255,255,255,.10); border-radius:14px; padding:16px; }
        .sample-card-top { display:flex; align-items:center; gap:12px; }
        .sample-icon { width:38px; height:38px; border-radius:11px; display:grid; place-items:center; background:#202024; color:#fff; font-size:18px; }
        .sample-card h3 { font-size:14px; margin:0 0 4px; } .sample-card p { margin:0; color:#8E8E93; font-size:12px; }
        .sample-stats { display:flex; gap:18px; border-top:1px solid rgba(255,255,255,.08); padding-top:12px; margin-top:14px; color:#D1D1D6; font-size:12px; }
        .badge-row { display:flex; flex-wrap:wrap; gap:12px; }
        .badge { display:flex; align-items:center; gap:8px; padding:9px 12px; border-radius:12px; background:#202024; font-size:12px; font-weight:700; }
        .shield { width:24px; height:28px; clip-path:polygon(50% 0,95% 18%,88% 72%,50% 100%,12% 72%,5% 18%); display:grid; place-items:center; color:#fff; font-size:14px; }
        .founder { background:linear-gradient(145deg,#397BFF,#2452D7); } .team { background:linear-gradient(145deg,#53C7FF,#1684D7); } .verified { background:linear-gradient(145deg,#9A55FF,#5E5CE6); }
        .pr { color:#191300; background:#FF9F0A; } .challenge { color:#fff; background:#5E5CE6; }
        .icon-grid { display:grid; grid-template-columns:repeat(5,1fr); gap:12px; }
        .icon-cell { display:grid; place-items:center; gap:7px; color:#D1D1D6; font-size:11px; }
        .icon-cell b { font-size:22px; font-weight:500; color:#fff; }
        .surface-demo { display:flex; gap:10px; align-items:end; }
        .surface-box { flex:1; height:62px; border-radius:10px; border:1px solid rgba(255,255,255,.1); padding:8px; font-size:11px; color:#B8B8BE; }
        .surface-page { background:#0B0B0D; } .surface-card { background:#141416; } .surface-raised { background:#1C1C20; }
        .rule-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px 22px; margin:0; padding:0; list-style:none; }
        .rule-list li { display:flex; gap:10px; color:#D1D1D6; font-size:13px; line-height:1.5; }
        .rule-list li:before { content:"✓"; color:#A4FF00; font-weight:900; }
        .note { color:#8E8E93; font-size:12px; line-height:1.5; margin:14px 0 0; }
        .footer { display:flex; justify-content:space-between; align-items:center; gap:20px; border-top:1px solid rgba(255,255,255,.1); margin-top:32px; padding-top:20px; color:#8E8E93; font-size:12px; }
        .footer strong { color:#A4FF00; letter-spacing:.2px; }
        @media (max-width:1000px) { .grid-colours { grid-template-columns:repeat(2,minmax(0,1fr)); } .grid-three { grid-template-columns:1fr 1fr; } }
        @media (max-width:680px) { .design-page { padding:28px 16px 44px; } .ds-header { align-items:flex-start; flex-direction:column; } .tagline { text-align:left; } .grid-two,.grid-three,.grid-colours { grid-template-columns:1fr; } .rule-list { grid-template-columns:1fr; } .swatch-item { align-items:flex-start; } .footer { align-items:flex-start; flex-direction:column; } }
      `}</style>

      <div className="ds-wrap">
        <header className="ds-header">
          <div>
            <p className="eyebrow">SyntraFit / Product standards</p>
            <div className="brand">
              <div className="brand-mark" aria-label="SyntraFit mark">Sf</div>
              <div className="brand-divider" />
              <div className="brand-name">SyntraFit</div>
            </div>
            <h1 className="ds-title">Design System</h1>
          </div>
          <div className="tagline">TRAIN SMARTER.<br /><span>LIVE STRONGER.</span></div>
        </header>

        <section className="section">
          <div className="section-head"><div><h2>01 / Brand colours</h2><p>Core palette. Lime is an accent, not a background colour.</p></div></div>
          <div className="panel grid grid-colours">{colors.map((color) => <Swatch key={color.name} {...color} />)}</div>
        </section>

        <section className="section grid grid-two">
          <div className="panel">
            <div className="section-head"><div><h2>02 / Brand gradient</h2><p>Reserved for primary calls to action and selected highlights.</p></div></div>
            <div className="gradient" />
            <div className="gradient-label"><strong>Train Smarter</strong><span>#B8FF2C → #A4FF00 → #8CE800</span></div>
          </div>
          <div className="panel">
            <div className="section-head"><div><h2>03 / Typography</h2><p>Use the system sans-serif stack or Inter.</p></div></div>
            {typography.map((item, i) => <div className="type-row" key={item.name}><span className={["type-display","type-page","type-section","type-body","type-caption"][i]}>{item.sample}</span><small>{item.name} · {item.size} · {item.weight}</small></div>)}
          </div>
        </section>

        <section className="section grid grid-two">
          <div className="panel">
            <div className="section-head"><div><h2>04 / Buttons & states</h2><p>Clear hierarchy and restrained emphasis.</p></div></div>
            <div className="button-row"><button className="demo-button">Primary action</button><button className="demo-secondary">Secondary</button><button className="demo-text">Text link ↗</button></div>
            <div className="button-row"><span className="state">Default</span><span className="state state-hover">Pressed / active</span><span className="state state-disabled">Disabled</span></div>
            <p className="note">Use the lime gradient for the most important action in a view. Secondary actions should remain neutral.</p>
          </div>
          <div className="panel">
            <div className="section-head"><div><h2>05 / Cards & surfaces</h2><p>Layered charcoal surfaces with subtle separation.</p></div></div>
            <div className="sample-card">
              <div className="sample-card-top"><div className="sample-icon">↗</div><div><h3>Workout complete</h3><p>45 min · Full body</p></div></div>
              <div className="sample-stats"><span>● 248 cal</span><span>◷ 45 min</span><span>★ PR</span></div>
            </div>
            <p className="note">Default card: #141416, a subtle white/10 border, and a 12–16px radius.</p>
          </div>
        </section>

        <section className="section grid grid-two">
          <div className="panel">
            <div className="section-head"><div><h2>06 / Badges & status</h2><p>Achievement colours should have meaning.</p></div></div>
            <div className="badge-row">
              <div className="badge"><span className="shield founder">✓</span>Founder</div>
              <div className="badge"><span className="shield team">✓</span>Team</div>
              <div className="badge"><span className="shield verified">✓</span>Verified</div>
              <div className="badge pr">★ Personal record</div>
              <div className="badge challenge">◆ Challenge</div>
            </div>
            <p className="note">Founder, Team and Verified share the same shield-and-check artwork; distinguish them by label and tooltip.</p>
          </div>
          <div className="panel">
            <div className="section-head"><div><h2>07 / Iconography</h2><p>Consistent, minimal outline icons.</p></div></div>
            <div className="icon-grid">{[["⌂","Home"],["♧","Workout"],["▥","Progress"],["☆","Records"],["♙","Profile"],["⚙","Settings"],["♧","Alerts"],["⌕","Search"],["♧","Community"],["＋","Add"]].map(([symbol,label]) => <div className="icon-cell" key={label}><b>{symbol}</b><span>{label}</span></div>)}</div>
            <p className="note">Use one icon family consistently. Avoid mixing filled, 3D and outline styles.</p>
          </div>
        </section>

        <section className="section grid grid-two">
          <div className="panel">
            <div className="section-head"><div><h2>08 / Backgrounds</h2><p>Keep the interface dark and uncluttered.</p></div></div>
            <div className="surface-demo"><div className="surface-box surface-page">Page<br />#0B0B0D</div><div className="surface-box surface-card">Card<br />#141416</div><div className="surface-box surface-raised">Raised<br />#1C1C20</div></div>
          </div>
          <div className="panel">
            <div className="section-head"><div><h2>09 / Layout tokens</h2><p>Consistency creates a calmer interface.</p></div></div>
            <div className="grid grid-three">
              <div><div style={{width:48,height:48,borderRadius:12,border:"1px solid rgba(255,255,255,.35)",background:"#202024"}} /><p className="note">Radius<br /><strong>12px</strong></p></div>
              <div><div style={{display:"flex",gap:8,alignItems:"center",height:48}}><i style={{width:8,height:8,background:"#A4FF00",display:"block"}}/><i style={{width:8,height:8,background:"#A4FF00",display:"block"}}/><i style={{width:8,height:8,background:"#A4FF00",display:"block"}}/></div><p className="note">Spacing grid<br /><strong>8px</strong></p></div>
              <div><div style={{height:48,display:"flex",alignItems:"center",color:"#8E8E93",fontSize:24}}>1px ─────</div><p className="note">Dividers<br /><strong>White / 6–10%</strong></p></div>
            </div>
          </div>
        </section>

        <section className="section panel">
          <div className="section-head"><div><h2>10 / Non-negotiable styling rules</h2><p>Apply these standards to every new and existing feature.</p></div></div>
          <ul className="rule-list">{rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
        </section>

        <footer className="footer"><span>SyntraFit · Internal design reference</span><strong>TRAIN SMARTER. LIVE STRONGER.</strong><span>Design system v1.0</span></footer>
      </div>
    </main>
  );
}
