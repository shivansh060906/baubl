/**
 * Star-shaped snow drifting behind the landing content. Each flake's size, speed, sway, opacity
 * and start point come from its index, so server and client render identical markup.
 * Hidden entirely under reduced motion.
 */

const COUNT = 28;

export function StarSnow() {
  const flakes = Array.from({ length: COUNT }, (_, i) => {
    const r1 = ((i * 37) % 100) / 100;
    const r2 = ((i * 61 + 13) % 100) / 100;
    const r3 = ((i * 29 + 7) % 100) / 100;
    return {
      key: i,
      x: `${Math.round(r1 * 96)}%`,
      size: `${Math.round(6 + r2 * 12)}px`,
      opacity: (0.14 + r3 * 0.3).toFixed(2),
      duration: `${Math.round(18 + r2 * 16)}s`,
      delay: `${-Math.round(r3 * 30)}s`,
      sway: `${Math.round(3 + r1 * 3)}s`,
    };
  });

  return (
    <div className="star-snow" aria-hidden>
      {flakes.map((f) => (
        <span
          key={f.key}
          className="flake"
          style={
            {
              "--x": f.x,
              "--s": f.size,
              "--o": f.opacity,
              "--d": f.duration,
              "--delay": f.delay,
              "--sw": f.sway,
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 24 24" aria-hidden>
            <path
              fill="currentColor"
              d="M12 1.8l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.2l-6.2 3.5 1.6-7L2 9l7.1-.6z"
            />
          </svg>
        </span>
      ))}
    </div>
  );
}
