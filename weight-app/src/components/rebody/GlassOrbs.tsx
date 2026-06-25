/** 背景用のガラス風オーブ（CSSのみ） */
export function AmbientOrbs() {
  return (
    <div className="rb-ambient" aria-hidden>
      <span className="rb-orb rb-orb--1" />
      <span className="rb-orb rb-orb--2" />
      <span className="rb-orb rb-orb--3" />
      <span className="rb-orb rb-orb--4" />
    </div>
  );
}

/** カード内の小さなガラス泡デコ */
export function CardBubbles({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  return (
    <div className={`rb-bubbles rb-bubbles--${size}`} aria-hidden>
      <span className="rb-bubble rb-bubble--a" />
      <span className="rb-bubble rb-bubble--b" />
      <span className="rb-bubble rb-bubble--c" />
    </div>
  );
}

/** テック系グロー球（ホーム用） */
export function GlowSphere() {
  return (
    <div className="rb-sphere" aria-hidden>
      <div className="rb-sphere__core" />
      <div className="rb-sphere__ring rb-sphere__ring--1" />
      <div className="rb-sphere__ring rb-sphere__ring--2" />
    </div>
  );
}
