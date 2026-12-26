// Original layered landscape. Fixed coordinates keep the illustration stable between renders.
function noise(i: number) {
  return Math.abs(Math.sin(i * 345.876) * 937.12) % 1;
}
function ridge(points: number[], seed: number) {
  return Array.from({ length: 401 }, (_, i) => {
    const t = (i / 400) * (points.length - 1),
      j = Math.floor(t);
    return [
      i * 2,
      points[j] +
        ((points[j + 1] || points[j]) - points[j]) * (t - j) +
        Math.sin(i * 0.17 + seed) * 3 +
        Math.sin(i * 0.47 + seed) * 1.6 +
        noise(i + seed) * 3,
    ];
  });
}
export default function Landscape() {
  const layers = [
    [
      "#91b3ae",
      [320, 306, 257, 270, 235, 269, 289, 274, 304, 282, 256, 276, 243],
    ],
    [
      "#66969a",
      [260, 285, 294, 324, 333, 299, 321, 303, 331, 306, 300, 269, 259],
    ],
    [
      "#407880",
      [293, 335, 340, 365, 351, 380, 360, 349, 329, 319, 295, 310, 286],
    ],
    [
      "#205361",
      [326, 360, 388, 405, 416, 397, 393, 381, 355, 366, 345, 329, 320],
    ],
    [
      "#103849",
      [374, 392, 413, 433, 445, 446, 436, 418, 412, 398, 384, 364, 351],
    ],
  ] as const;
  return (
    <svg
      className="land"
      viewBox="0 0 800 650"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#112f42" />
          <stop offset=".24" stopColor="#4e8189" />
          <stop offset=".49" stopColor="#f9d49b" />
          <stop offset="1" stopColor="#fcdfa5" />
        </linearGradient>
        <linearGradient id="water" x2=".2" y2="1">
          <stop stopColor="#87b7ae" />
          <stop offset="1" stopColor="#154453" />
        </linearGradient>
        <path
          id="pine"
          d="M0 0 L-3 14 -1 13 -6 23 -3 22 -8 32 -4 31 -10 42 -6 41 -13 54 -8 52 -14 63 -9 61 -17 76 -1 73 -1 82 1 82 1 73 16 75 10 63 14 65 8 51 12 54 6 41 10 43 4 30 8 32 3 21 6 23 1 12 3 14Z"
        />
        <filter id="texture">
          <feTurbulence
            baseFrequency=".64"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <rect width="800" height="650" fill="url(#sky)" />
      <circle cx="520" cy="245" r="65" fill="#ffdb97" />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          transform={
            "translate(" + (300 + i * 32) + " " + [191, 175, 194][i] + ")"
          }
          stroke="#183f50"
          strokeWidth="2"
          fill="none"
          d="M-10 -4 Q-3 -4 0 1 Q5 -5 12 -6"
        />
      ))}
      {layers.map(([color, points], j) => {
        const line = ridge([...points], j);
        return (
          <g key={j} fill={color}>
            <polygon points={"0,455 " + line.join(" ") + " 800,455"} />
            {j > 1 &&
              line.map(([x, y], i) => (
                <use
                  key={i}
                  href="#pine"
                  transform={
                    "translate(" +
                    x +
                    " " +
                    (y + 4) +
                    ") scale(" +
                    (0.04 + noise(i * j) * 0.012 * j * j) +
                    ") translate(0 -80)"
                  }
                />
              ))}
          </g>
        );
      })}
      <rect y="453" width="800" height="200" fill="url(#water)" />
      {Array.from({ length: 135 }, (_, i) => (
        <rect
          key={i}
          x={i % 3 === 0 ? 455 + noise(i) * 90 : noise(i) * 800}
          y={454 + noise(i + 66) * 155}
          width={10 + noise(i + 33) * 85}
          height={noise(i + 7) * 2}
          opacity={i % 3 ? 0.27 : 0.5}
          fill={i % 3 ? "#c5dfcc" : "#f3ce8e"}
        />
      ))}
      {[false, true].map((flip, j) => (
        <g
          key={j}
          fill={flip ? "#102f40" : "#0b2637"}
          transform={flip ? "translate(800 32) scale(-1 1)" : ""}
        >
          <path d="M0 423 Q170 529 445 603 L800 640 V690 H0Z" />
          {Array.from({ length: 75 }, (_, i) => {
            const x = noise(i + 18 * j) * 427;
            return (
              <use
                key={i}
                href="#pine"
                transform={
                  "translate(" +
                  x +
                  " " +
                  (455 + x * 0.4) +
                  ") scale(" +
                  (1 - x / 440) * (0.3 + noise(i + 28) * 2.5) +
                  ") translate(0 -79)"
                }
              />
            );
          })}
        </g>
      ))}
      <rect width="800" height="650" filter="url(#texture)" opacity=".085" />
    </svg>
  );
}
