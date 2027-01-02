const colors = [
  {
    name: "Violet",
    hex: "#8B5CF6",
    usage: "Primary brand accent",
    tone: "violet",
  },
  {
    name: "Electric blue",
    hex: "#3B82F6",
    usage: "Secondary accent and gradients",
    tone: "blue",
  },
  {
    name: "Deep charcoal",
    hex: "#09090D",
    usage: "Main application background",
    tone: "background",
  },
  {
    name: "Surface",
    hex: "#191921",
    usage: "Navigation and elevated UI",
    tone: "surface",
  },
  {
    name: "Card surface",
    hex: "#141416",
    usage: "Cards and content panels",
    tone: "card",
  },
  {
    name: "Secondary text",
    hex: "#9292A1",
    usage: "Supporting labels and metadata",
    tone: "muted",
  },
  {
    name: "Primary text",
    hex: "#FFFFFF",
    usage: "Headings and primary content",
    tone: "white",
  },
  {
    name: "PR amber",
    hex: "#FF9F0A",
    usage: "Personal records and achievements",
    tone: "amber",
  },
];

const rules = [
  "Use violet (#8B5CF6) and electric blue (#3B82F6) as the primary brand accents.",
  "Eliminate lime-green as a general interface colour.",
  "Use the violet-to-blue gradient for primary actions and selected highlights.",
  "Keep the interface dark, clean, athletic and premium.",
  "Use charcoal surfaces with subtle white borders to establish visual depth.",
  "Maintain strong contrast and readable text throughout the application.",
  "Use consistent 8px spacing increments.",
  "Use 12–16px standard corner radii for cards and components.",
  "Reserve gradients for important actions and selected interface elements.",
  "Use consistent outline iconography with restrained accent colouring.",
  "Make active navigation states visually distinct without excessive colour.",
  "Keep personal records amber and achievement badges blue.",
];

const typography = [
  {
    name: "Display",
    size: "36–48px",
    weight: "700–800",
    sample: "Rep Almanac",
  },
  {
    name: "Page title",
    size: "28–32px",
    weight: "700",
    sample: "Your Progress",
  },
  {
    name: "Section heading",
    size: "18–22px",
    weight: "600",
    sample: "Training Overview",
  },
  {
    name: "Body",
    size: "14–16px",
    weight: "400–500",
    sample: "Build consistency with every workout.",
  },
  {
    name: "Caption",
    size: "12–13px",
    weight: "400–500",
    sample: "Updated just now",
  },
];

function Swatch({ name, hex, usage, tone }: (typeof colors)[number]) {
  return (
    <div className='swatch-item'>
      <div className={`swatch swatch-${tone}`} />
      <div className='swatch-meta'>
        <strong>{name}</strong>
        <code>{hex}</code>
        <span>{usage}</span>
      </div>
    </div>
  );
}

export default function DesignSystemPage() {
  return (
    <main className='design-page'>
      <style>{`
        :root { color-scheme: dark; }
        * { box-sizing: border-box; }

        .design-page {
          min-height: 100vh;
          background: #09090D;
          color: #fff;
          padding: 48px clamp(20px, 5vw, 76px) 72px;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .ds-wrap { max-width: 1440px; margin: 0 auto; }

        .ds-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 24px;
          padding-bottom: 34px;
          border-bottom: 1px solid rgba(255,255,255,.10);
          margin-bottom: 30px;
        }

        .brand { display: flex; align-items: center; gap: 16px; }

        .brand-mark {
          font-size: 42px;
          line-height: 1;
          font-weight: 900;
          letter-spacing: -4px;
          font-style: italic;
          background: linear-gradient(135deg,#A78BFA,#8B5CF6 50%,#3B82F6);
          background-clip: text;
          -webkit-background-clip: text;
          color: transparent;
        }

        .brand-name {
          font-size: clamp(25px,3vw,42px);
          font-weight: 800;
          letter-spacing: -1.8px;
        }

        .brand-divider {
          width: 1px;
          height: 44px;
          background: rgba(255,255,255,.18);
          margin: 0 5px;
        }

        .eyebrow {
          color: #9292A1;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 2px;
          font-weight: 700;
          margin: 0 0 10px;
        }

        .ds-title {
          font-size: clamp(25px,3vw,38px);
          letter-spacing: -1.2px;
          margin: 16px 0 0;
        }

        .tagline {
          color: #9292A1;
          font-size: 13px;
          text-align: right;
          font-weight: 700;
          line-height: 1.7;
          letter-spacing: 1.5px;
          text-transform: uppercase;
        }

        .tagline span {
          background: linear-gradient(90deg,#A78BFA,#3B82F6);
          background-clip: text;
          -webkit-background-clip: text;
          color: transparent;
        }

        .section { margin-top: 28px; }

        .section-head {
          display: flex;
          align-items: end;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 14px;
        }

        .section-head h2 {
          font-size: 18px;
          margin: 0;
          letter-spacing: -.3px;
        }

        .section-head p {
          color: #9292A1;
          font-size: 13px;
          margin: 5px 0 0;
        }

        .grid { display: grid; gap: 14px; }
        .grid-colours { grid-template-columns: repeat(4,minmax(0,1fr)); }
        .grid-two { grid-template-columns: repeat(2,minmax(0,1fr)); }
        .grid-three { grid-template-columns: repeat(3,minmax(0,1fr)); }

        .panel {
          background: linear-gradient(145deg,#191921,#121217);
          border: 1px solid rgba(255,255,255,.09);
          border-radius: 16px;
          padding: 20px;
          min-width: 0;
        }

        .swatch-item {
          display: flex;
          gap: 12px;
          align-items: center;
          min-width: 0;
        }

        .swatch {
          width: 54px;
          height: 54px;
          flex: 0 0 54px;
          border-radius: 13px;
          border: 1px solid rgba(255,255,255,.13);
        }

        .swatch-violet { background: #8B5CF6; }
        .swatch-blue { background: #3B82F6; }
        .swatch-background { background: #09090D; }
        .swatch-surface { background: #191921; }
        .swatch-card { background: #141416; }
        .swatch-muted { background: #9292A1; }
        .swatch-white { background: #fff; }
        .swatch-amber { background: #FF9F0A; }

        .swatch-meta {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
        }

        .swatch-meta strong { font-size: 13px; }
        .swatch-meta code { color: #B8B8C5; font-size: 12px; }
        .swatch-meta span { color: #9292A1; font-size: 11px; line-height: 1.35; }

        .gradient {
          height: 78px;
          border-radius: 13px;
          background: linear-gradient(110deg,#A78BFA 0%,#8B5CF6 48%,#3B82F6 100%);
          margin-bottom: 12px;
        }

        .gradient-label {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          color: #9292A1;
          font-size: 12px;
        }

        .gradient-label strong { color: #fff; font-size: 14px; }

        .type-row {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 16px;
          padding: 12px 0;
          border-bottom: 1px solid rgba(255,255,255,.07);
        }

        .type-row:last-child { border: 0; padding-bottom: 0; }
        .type-row small { color: #9292A1; white-space: nowrap; }
        .type-display { font-size: 32px; font-weight: 800; letter-spacing: -1.3px; }
        .type-page { font-size: 25px; font-weight: 700; letter-spacing: -.8px; }
        .type-section { font-size: 19px; font-weight: 600; }
        .type-body { font-size: 15px; color: #D1D1D6; }
        .type-caption { font-size: 12px; color: #9292A1; }

        .button-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px;
          margin: 16px 0;
        }

        .demo-button {
          border: 1px solid rgba(167,139,250,.35);
          border-radius: 999px;
          padding: 12px 19px;
          font-weight: 700;
          font-size: 13px;
          background: linear-gradient(110deg,#8B5CF6,#3B82F6);
          color: #fff;
        }

        .demo-secondary {
          border: 1px solid rgba(255,255,255,.14);
          border-radius: 999px;
          padding: 11px 18px;
          color: #fff;
          background: #25252E;
          font-weight: 600;
          font-size: 13px;
        }

        .demo-text {
          color: #B8A2FF;
          background: transparent;
          border: 0;
          font-weight: 600;
          font-size: 13px;
          padding: 10px;
        }

        .state {
          border-radius: 999px;
          padding: 10px 15px;
          font-size: 12px;
          font-weight: 700;
          color: #fff;
          background: #8B5CF6;
        }

        .state-hover { background: #3B82F6; }
        .state-disabled { background: #303038; color: #777783; }

        .sample-card {
          background: #141416;
          border: 1px solid rgba(255,255,255,.10);
          border-radius: 16px;
          padding: 16px;
        }

        .sample-card-top { display: flex; align-items: center; gap: 12px; }

        .sample-icon {
          width: 38px;
          height: 38px;
          border-radius: 11px;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg,#8B5CF6,#3B82F6);
          color: #fff;
          font-size: 18px;
        }

        .sample-card h3 { font-size: 14px; margin: 0 0 4px; }
        .sample-card p { margin: 0; color: #9292A1; font-size: 12px; }

        .sample-stats {
          display: flex;
          gap: 18px;
          border-top: 1px solid rgba(255,255,255,.08);
          padding-top: 12px;
          margin-top: 14px;
          color: #D1D1D6;
          font-size: 12px;
        }

        .badge-row { display: flex; flex-wrap: wrap; gap: 12px; }

        .badge {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 9px 12px;
          border-radius: 12px;
          background: #202028;
          font-size: 12px;
          font-weight: 700;
        }

        .shield {
          width: 24px;
          height: 28px;
          clip-path: polygon(50% 0,95% 18%,88% 72%,50% 100%,12% 72%,5% 18%);
          display: grid;
          place-items: center;
          color: #fff;
          font-size: 14px;
          background: linear-gradient(145deg,#397BFF,#2452D7);
        }

        .pr { color: #191300; background: #FF9F0A; }
        .challenge { color: #fff; background: #5E5CE6; }

        .icon-grid {
          display: grid;
          grid-template-columns: repeat(5,1fr);
          gap: 12px;
        }

        .icon-cell {
          display: grid;
          place-items: center;
          gap: 7px;
          color: #9292A1;
          font-size: 11px;
        }

        .icon-cell b {
          font-size: 22px;
          font-weight: 500;
          color: #fff;
        }

        .surface-demo { display: flex; gap: 10px; align-items: end; }

        .surface-box {
          flex: 1;
          height: 62px;
          border-radius: 10px;
          border: 1px solid rgba(255,255,255,.1);
          padding: 8px;
          font-size: 11px;
          color: #B8B8C5;
        }

        .surface-page { background: #09090D; }
        .surface-card { background: #141416; }
        .surface-raised { background: #191921; }

        .mobile-nav-demo {
          display: flex;
          align-items: center;
          justify-content: space-around;
          gap: 4px;
          padding: 12px 6px;
          border-radius: 24px;
          background: rgba(9,9,13,.96);
          border: 1px solid rgba(255,255,255,.10);
          box-shadow: 0 12px 40px rgba(0,0,0,.4);
        }

        .mobile-nav-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          color: #9292A1;
          font-size: 10px;
          font-weight: 500;
        }

        .mobile-nav-icon {
          width: 36px;
          height: 36px;
          display: grid;
          place-items: center;
          border-radius: 14px;
          background: #191921;
        }

        .mobile-nav-active { color: #fff; }

        .mobile-nav-active .mobile-nav-icon {
          background: linear-gradient(135deg,rgba(139,92,246,.24),rgba(59,130,246,.18));
          color: #fff;
        }

        .mobile-nav-generate .mobile-nav-icon {
          background: linear-gradient(135deg,#8B5CF6,#3B82F6);
          color: #fff;
          box-shadow: 0 4px 16px rgba(139,92,246,.3);
        }

        .rule-list {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 12px 22px;
          margin: 0;
          padding: 0;
          list-style: none;
        }

        .rule-list li {
          display: flex;
          gap: 10px;
          color: #D1D1D6;
          font-size: 13px;
          line-height: 1.5;
        }

        .rule-list li:before {
          content: "✓";
          color: #8B5CF6;
          font-weight: 900;
        }

        .note { color: #9292A1; font-size: 12px; line-height: 1.5; margin: 14px 0 0; }

        .footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          border-top: 1px solid rgba(255,255,255,.1);
          margin-top: 32px;
          padding-top: 20px;
          color: #9292A1;
          font-size: 12px;
        }

        .footer strong {
          background: linear-gradient(90deg,#A78BFA,#3B82F6);
          background-clip: text;
          -webkit-background-clip: text;
          color: transparent;
          letter-spacing: .2px;
        }

        @media (max-width:1000px) {
          .grid-colours { grid-template-columns: repeat(2,minmax(0,1fr)); }
          .grid-three { grid-template-columns: 1fr 1fr; }
        }

        @media (max-width:680px) {
          .design-page { padding: 28px 16px 44px; }
          .ds-header { align-items: flex-start; flex-direction: column; }
          .tagline { text-align: left; }
          .grid-two,.grid-three,.grid-colours { grid-template-columns: 1fr; }
          .rule-list { grid-template-columns: 1fr; }
          .swatch-item { align-items: flex-start; }
          .footer { align-items: flex-start; flex-direction: column; }
          .type-row { align-items: flex-start; flex-direction: column; gap: 5px; }
        }
      `}</style>

      <div className='ds-wrap'>
        <header className='ds-header'>
          <div>
            <p className='eyebrow'>Rep Almanac / Product standards</p>
            <div className='brand'>
              <div
                className='brand-mark'
                aria-label='Rep Almanac mark'
              >
                RA
              </div>
              <div className='brand-divider' />
              <div className='brand-name'>Rep Almanac</div>
            </div>
            <h1 className='ds-title'>Design System</h1>
          </div>
          <div className='tagline'>
            PREMIUM ATHLETIC.
            <br />
            <span>BUILT FOR PROGRESS.</span>
          </div>
        </header>

        <section className='section'>
          <div className='section-head'>
            <div>
              <h2>01 / Brand colours</h2>
              <p>Premium dark palette with violet and electric blue accents.</p>
            </div>
          </div>
          <div className='panel grid grid-colours'>
            {colors.map((color) => (
              <Swatch
                key={color.name}
                {...color}
              />
            ))}
          </div>
        </section>

        <section className='section grid grid-two'>
          <div className='panel'>
            <div className='section-head'>
              <div>
                <h2>02 / Brand gradient</h2>
                <p>Reserved for primary actions and selected highlights.</p>
              </div>
            </div>
            <div className='gradient' />
            <div className='gradient-label'>
              <strong>Rep Almanac</strong>
              <span>#A78BFA → #8B5CF6 → #3B82F6</span>
            </div>
          </div>

          <div className='panel'>
            <div className='section-head'>
              <div>
                <h2>03 / Typography</h2>
                <p>Use the system sans-serif stack or Inter.</p>
              </div>
            </div>
            {typography.map((item, i) => (
              <div
                className='type-row'
                key={item.name}
              >
                <span
                  className={
                    [
                      "type-display",
                      "type-page",
                      "type-section",
                      "type-body",
                      "type-caption",
                    ][i]
                  }
                >
                  {item.sample}
                </span>
                <small>
                  {item.name} · {item.size} · {item.weight}
                </small>
              </div>
            ))}
          </div>
        </section>

        <section className='section grid grid-two'>
          <div className='panel'>
            <div className='section-head'>
              <div>
                <h2>04 / Buttons & states</h2>
                <p>Clear hierarchy and restrained emphasis.</p>
              </div>
            </div>
            <div className='button-row'>
              <button className='demo-button'>Primary action</button>
              <button className='demo-secondary'>Secondary</button>
              <button className='demo-text'>Text link ↗</button>
            </div>
            <div className='button-row'>
              <span className='state'>Default</span>
              <span className='state state-hover'>Active</span>
              <span className='state state-disabled'>Disabled</span>
            </div>
            <p className='note'>
              Use violet-to-blue gradients for primary actions. Secondary
              actions remain neutral. Keep disabled states muted and clearly
              distinguishable.
            </p>
          </div>

          <div className='panel'>
            <div className='section-head'>
              <div>
                <h2>05 / Cards & surfaces</h2>
                <p>Layered charcoal surfaces with subtle separation.</p>
              </div>
            </div>
            <div className='sample-card'>
              <div className='sample-card-top'>
                <div className='sample-icon'>↗</div>
                <div>
                  <h3>Workout complete</h3>
                  <p>45 min · Full body</p>
                </div>
              </div>
              <div className='sample-stats'>
                <span>● 248 cal</span>
                <span>◷ 45 min</span>
                <span>★ PR</span>
              </div>
            </div>
            <p className='note'>
              Default card: #141416, subtle white/10 border and 12–16px radius.
            </p>
          </div>
        </section>

        <section className='section grid grid-two'>
          <div className='panel'>
            <div className='section-head'>
              <div>
                <h2>06 / Badges & status</h2>
                <p>Achievement colours should have meaning.</p>
              </div>
            </div>
            <div className='badge-row'>
              <div className='badge'>
                <span className='shield'>✓</span>Founder
              </div>
              <div className='badge'>
                <span className='shield'>✓</span>Team
              </div>
              <div className='badge'>
                <span className='shield'>✓</span>Verified
              </div>
              <div className='badge pr'>★ Personal record</div>
              <div className='badge challenge'>◆ Challenge</div>
            </div>
            <p className='note'>
              Founder, Team and Verified share the same blue shield and white
              checkmark. Distinguish them by label and tooltip. PRs use amber.
            </p>
          </div>

          <div className='panel'>
            <div className='section-head'>
              <div>
                <h2>07 / Iconography</h2>
                <p>Consistent, minimal outline icons.</p>
              </div>
            </div>
            <div className='icon-grid'>
              {[
                ["⌂", "Home"],
                ["♧", "Workout"],
                ["▥", "Progress"],
                ["☆", "Records"],
                ["♙", "Profile"],
                ["⚙", "Settings"],
                ["♧", "Alerts"],
                ["⌕", "Search"],
                ["♧", "Community"],
                ["＋", "Add"],
              ].map(([symbol, label]) => (
                <div
                  className='icon-cell'
                  key={label}
                >
                  <b>{symbol}</b>
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <p className='note'>
              Use one icon family consistently. Prefer clean outline icons over
              filled or decorative styles.
            </p>
          </div>
        </section>

        <section className='section grid grid-two'>
          <div className='panel'>
            <div className='section-head'>
              <div>
                <h2>08 / Backgrounds</h2>
                <p>Keep the interface dark and uncluttered.</p>
              </div>
            </div>
            <div className='surface-demo'>
              <div className='surface-box surface-page'>
                Page
                <br />
                #09090D
              </div>
              <div className='surface-box surface-card'>
                Card
                <br />
                #141416
              </div>
              <div className='surface-box surface-raised'>
                Raised
                <br />
                #191921
              </div>
            </div>
          </div>

          <div className='panel'>
            <div className='section-head'>
              <div>
                <h2>09 / Layout tokens</h2>
                <p>Consistency creates a calmer interface.</p>
              </div>
            </div>
            <div className='grid grid-three'>
              <div>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    border: "1px solid rgba(255,255,255,.35)",
                    background: "#191921",
                  }}
                />
                <p className='note'>
                  Radius
                  <br />
                  <strong>12–16px</strong>
                </p>
              </div>
              <div>
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    height: 48,
                  }}
                >
                  <i
                    style={{
                      width: 8,
                      height: 8,
                      background: "#8B5CF6",
                      display: "block",
                    }}
                  />
                  <i
                    style={{
                      width: 8,
                      height: 8,
                      background: "#8B5CF6",
                      display: "block",
                    }}
                  />
                  <i
                    style={{
                      width: 8,
                      height: 8,
                      background: "#8B5CF6",
                      display: "block",
                    }}
                  />
                </div>
                <p className='note'>
                  Spacing grid
                  <br />
                  <strong>8px</strong>
                </p>
              </div>
              <div>
                <div
                  style={{
                    height: 48,
                    display: "flex",
                    alignItems: "center",
                    color: "#9292A1",
                    fontSize: 24,
                  }}
                >
                  1px ─────
                </div>
                <p className='note'>
                  Dividers
                  <br />
                  <strong>White / 6–10%</strong>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className='section panel'>
          <div className='section-head'>
            <div>
              <h2>10 / Mobile navigation</h2>
              <p>Premium glass navigation with restrained active states.</p>
            </div>
          </div>

          <div className='mobile-nav-demo'>
            <div className='mobile-nav-item mobile-nav-active'>
              <div className='mobile-nav-icon'>⌂</div>
              <span>Home</span>
            </div>
            <div className='mobile-nav-item'>
              <div className='mobile-nav-icon'>◉</div>
              <span>Feed</span>
            </div>
            <div className='mobile-nav-item'>
              <div className='mobile-nav-icon'>♧</div>
              <span>Workouts</span>
            </div>
            <div className='mobile-nav-item mobile-nav-generate'>
              <div className='mobile-nav-icon'>ϟ</div>
              <span>Generate</span>
            </div>
            <div className='mobile-nav-item'>
              <div className='mobile-nav-icon'>▤</div>
              <span>Exercises</span>
            </div>
          </div>

          <p className='note'>
            Background: #09090D at 95% opacity with backdrop blur. Use a subtle
            white/10 border, 24px container radius, neutral inactive icons and
            violet/blue active treatments. Generate receives the primary
            gradient treatment.
          </p>
        </section>

        <section className='section panel'>
          <div className='section-head'>
            <div>
              <h2>11 / Non-negotiable styling rules</h2>
              <p>Apply these standards to every new and existing feature.</p>
            </div>
          </div>
          <ul className='rule-list'>
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>

        <footer className='footer'>
          <span>Rep Almanac · Internal design reference</span>
          <strong>PREMIUM ATHLETIC</strong>
          <span>Design system v2.0</span>
        </footer>
      </div>
    </main>
  );
}
