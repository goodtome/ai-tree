import { useId } from "react";
import { clientCount } from "./model.ts";

type Crown = number[][];
type Palette = [string, string, string, string];

const colors = [
  ["#ecf78b", "#89cd50", "#26976a", "#0d644e"],
  ["#effb79", "#a6d538", "#589935", "#275638"],
  ["#f8ddff", "#c6a1fa", "#9064ca", "#604396"],
  ["#fff1d8", "#ffadbb", "#e96c99", "#a83e74"],
  ["#c2ffe7", "#63dfdc", "#369fbb", "#215684"],
  ["#fffa9e", "#efdc40", "#d5a121", "#936321"],
  ["#c0f587", "#55bb72", "#178063", "#125443"],
  ["#ffcb60", "#fa7841", "#db3940", "#9e2640"],
  ["#f1d5ff", "#be8ae2", "#8151b3", "#512c87"],
  ["#fff4eb", "#ffcbca", "#f58789", "#c14b63"],
  ["#c1f8ee", "#68bfc3", "#388397", "#255478"],
  ["#fff9ad", "#ffdd5a", "#e89c23", "#ab6120"],
  ["#a7f2c4", "#4db89d", "#197568", "#104448"],
  ["#ffd881", "#ff8050", "#ed4850", "#b22b52"],
  ["#e8eef5", "#8fa4b8", "#4a6678", "#2a3f4d"],
  ["#d4f4ff", "#5eb5e8", "#2a7eb8", "#1a4d78"],
  ["#ffe8f0", "#ff9bb8", "#e84a7a", "#9c2954"],
  ["#e8fff4", "#6fd4a8", "#2d9b6e", "#1a5c42"],
  ["#f0eeff", "#9a8cf5", "#5c4ed4", "#362b8a"],
  ["#fff4e0", "#ffc857", "#e8922a", "#a85a18"],
  ["#e3fff8", "#4ec9b0", "#1d8f7a", "#0f5649"],
  ["#fff8e6", "#f5d76e", "#c9a227", "#7a6318"],
  ["#f5e8ff", "#b388ff", "#7c4dff", "#4527a0"],
  ["#fff0f5", "#ff8fab", "#e63956", "#9c1834"],
  ["#eaf8ff", "#64b5f6", "#1976d2", "#0d47a1"],
  ["#f3ffe8", "#aed581", "#689f38", "#33691e"],
  ["#fce4ec", "#f48fb1", "#c2185b", "#880e4f"],
];
// Crown clusters: centre, horizontal and vertical radii, tilt.
const crowns = [
  [
    [50, 49, 42, 28, 0],
    [30, 36, 24, 22, -25],
    [68, 35, 23, 22, 18],
    [49, 25, 25, 22, 0],
    [51, 51, 23, 18, 0],
  ],
  [
    [48, 40, 34, 37, 0],
    [29, 54, 19, 20, 0],
    [71, 48, 19, 23, 0],
    [51, 34, 27, 26, 0],
  ],
  [
    [52, 39, 44, 13, 0],
    [26, 31, 23, 14, -10],
    [71, 28, 25, 15, 12],
    [48, 20, 24, 14, 0],
  ],
  [
    [28, 53, 25, 14, 10],
    [69, 45, 29, 16, -11],
    [22, 33, 19, 13, 0],
    [47, 28, 25, 15, 0],
    [67, 17, 21, 11, 5],
    [44, 48, 18, 13, 0],
  ],
  [
    [25, 53, 21, 17, 0],
    [76, 49, 20, 15, 0],
    [35, 32, 22, 17, -25],
    [64, 26, 26, 18, 30],
    [47, 49, 21, 19, 0],
  ],
  [
    [48, 41, 30, 37, 0],
    [33, 56, 18, 20, 0],
    [66, 55, 17, 19, 0],
    [51, 32, 20, 25, 0],
  ],
  [
    [51, 54, 44, 23, 0],
    [27, 39, 24, 22, 0],
    [69, 36, 26, 23, 0],
    [44, 23, 27, 21, 0],
    [49, 54, 23, 18, -8],
  ],
  [
    [45, 48, 39, 24, -10],
    [72, 38, 23, 17, -24],
    [28, 30, 22, 17, 15],
    [52, 26, 24, 21, 0],
  ],
  [
    [27, 51, 13, 26, -27],
    [70, 52, 13, 25, 28],
    [47, 33, 16, 31, -5],
    [57, 54, 13, 19, 25],
  ],
  [
    [23, 58, 17, 12, 0],
    [76, 47, 19, 13, -15],
    [32, 33, 17, 15, 0],
    [57, 22, 22, 15, -16],
    [49, 48, 14, 12, 0],
  ],
  [
    [26, 58, 17, 11, -18],
    [71, 53, 20, 11, 14],
    [34, 38, 19, 13, -24],
    [68, 30, 17, 12, 22],
    [49, 17, 15, 14, 0],
  ],
  [
    [28, 47, 15, 32, -41],
    [70, 47, 16, 31, 41],
    [39, 34, 16, 30, -15],
    [59, 36, 16, 32, 15],
    [51, 55, 17, 21, 0],
  ],
  [],
  [
    [18, 54, 13, 9, -12],
    [39, 37, 15, 9, 10],
    [68, 22, 16, 10, 0],
    [83, 49, 14, 10, -20],
    [55, 56, 13, 9, 0],
  ],
  [
    [50, 48, 34, 32, 0],
    [30, 40, 20, 22, -18],
    [72, 38, 21, 20, 16],
    [50, 26, 22, 24, 0],
  ],
  [
    [46, 45, 33, 30, 0],
    [24, 38, 19, 21, -20],
    [74, 40, 22, 19, 18],
    [51, 28, 23, 23, 0],
  ],
  [
    [52, 42, 38, 16, -8],
    [30, 55, 17, 18, 12],
    [68, 33, 24, 17, -14],
    [48, 22, 26, 20, 0],
  ],
  [
    [50, 36, 40, 12, 0],
    [22, 28, 22, 13, -12],
    [73, 26, 24, 14, 10],
    [49, 18, 25, 15, 0],
  ],
  [
    [29, 52, 24, 15, 8],
    [70, 46, 28, 16, -10],
    [23, 34, 20, 14, 0],
    [48, 30, 26, 16, 0],
  ],
  [
    [27, 54, 22, 16, 0],
    [75, 50, 21, 15, 0],
    [36, 34, 23, 18, -22],
    [65, 28, 27, 19, 28],
  ],
  [
    [49, 41, 31, 36, 0],
    [32, 57, 19, 21, 0],
    [67, 54, 18, 20, 0],
    [52, 33, 21, 24, 0],
  ],
  [
    [50, 55, 43, 24, 0],
    [28, 40, 25, 23, 0],
    [70, 37, 27, 22, 0],
    [45, 24, 28, 22, 0],
  ],
  [
    [44, 49, 40, 25, -12],
    [73, 39, 24, 18, -22],
    [27, 31, 23, 18, 14],
    [53, 27, 25, 22, 0],
  ],
  [
    [26, 52, 14, 27, -26],
    [71, 51, 13, 26, 27],
    [48, 34, 16, 30, -6],
    [58, 55, 14, 20, 24],
  ],
  [
    [24, 59, 18, 13, 0],
    [77, 48, 20, 14, -14],
    [33, 35, 18, 16, 0],
    [56, 23, 23, 16, -15],
  ],
  [
    [29, 48, 16, 31, -38],
    [71, 48, 17, 30, 38],
    [40, 35, 16, 29, -14],
    [60, 37, 17, 31, 14],
  ],
  [
    [19, 55, 14, 10, -10],
    [40, 38, 16, 10, 12],
    [69, 23, 17, 11, 0],
    [84, 50, 15, 10, -18],
  ],
  [
    [51, 47, 35, 31, 0],
    [31, 41, 21, 21, -16],
    [73, 39, 22, 21, 15],
    [49, 27, 23, 23, 0],
  ],
];

function synthPalette(id: number): Palette {
  const h = (id * 41.73 + 11) % 360;
  const s = 48 + (id % 5) * 4;
  return [
    `hsl(${h} ${s}% 88%)`,
    `hsl(${h} ${s + 6}% 58%)`,
    `hsl(${h} ${s + 4}% 40%)`,
    `hsl(${h} ${s + 2}% 24%)`,
  ];
}

const paletteCache: Palette[] = colors.map((row) => row as Palette);
while (paletteCache.length < clientCount) {
  paletteCache.push(synthPalette(paletteCache.length));
}

function crownFor(id: number): Crown {
  const direct = crowns[id];
  if (direct?.length) return direct;
  let seed = id;
  while (!crowns[seed % crowns.length]?.length) seed++;
  const base = crowns[seed % crowns.length]!;
  const nudge = (id % 7) - 3;
  return base.map((layer, index) => [
    Math.min(88, Math.max(12, layer[0] + nudge + (index % 2))),
    layer[1],
    layer[2] + (id % 4),
    layer[3],
    layer[4] + ((id % 5) - 2) * 3,
  ]);
}

export function Picture({ id, level = 4 }: { id: number; level?: number }) {
  const uid = useId().replace(/:/g, "");
  const palette =
    paletteCache[id] ?? synthPalette(id);
  const [light, mid, deep, shadow] = palette;
  const layers = crownFor(id);
  const scale = [0, 0, 0.71, 0.86, 0.96, 1][level];
  const blossom =
    [3, 4, 5, 8, 9, 13, 16, 21, 23, 33, 38, 42].includes(id) ||
    (id >= 27 && id % 5 === 0);
  const fruit = id === 0 || id === 1;
  return (
    <svg className="plant" viewBox="0 0 100 110" aria-hidden="true">
      <defs>
        <linearGradient id={uid + "b"} x2=".33" y2="1">
          <stop stopColor={light} />
          <stop offset=".44" stopColor={mid} />
          <stop offset=".89" stopColor={deep} />
          <stop offset="1" stopColor={shadow} />
        </linearGradient>
        <linearGradient id={uid + "t"}>
          <stop stopColor="#ffce79" />
          <stop offset=".4" stopColor="#ae643e" />
          <stop offset="1" stopColor="#653746" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="103" rx="43" ry="6" fill="#041f21" opacity=".38" />
      <path
        fill="#573c35"
        d="M9 102Q14 91 31 93Q53 77 75 93Q86 93 92 102Q50 110 9 102"
      />
      <path
        fill="#85be53"
        d="M8 101Q18 89 33 91L28 85L41 90Q54 84 70 92L79 86L77 93Q87 93 93 101L72 99L63 102L40 98L28 101Z"
      />
      {level === 0 ? (
        <g transform="rotate(-32 50 80)">
          <ellipse cx="50" cy="80" rx="13" ry="18" fill={`url(#${uid}t)`} />
          <path
            d="M37 77Q34 61 49 61L52 54L55 61Q66 64 63 77Q51 70 37 77"
            fill={mid}
          />
          <path
            d="M41 80Q41 89 47 92"
            fill="none"
            stroke="#ffde98"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      ) : level === 1 ? (
        <g transform="translate(14 27) scale(.72)">
          <path
            d="M50 98Q54 70 45 52"
            stroke="#9ed85b"
            strokeWidth="5"
            fill="none"
          />
          <path
            d="M50 77Q44 40 8 42Q10 73 50 77M49 61Q45 18 91 17Q90 57 49 61"
            fill={`url(#${uid}b)`}
          />
          <path d="M17 49L49 76M49 61L81 26" stroke={light} strokeWidth="2" />
        </g>
      ) : (
        <g transform={`translate(50 98) scale(${scale}) translate(-50 -98)`}>
          {layers.map(([x, y], k) => (
            <path
              key={k}
              d={`M50 88 Q${48 + (k % 3)} ${y + 23} ${x} ${y}`}
              fill="none"
              stroke={id === 13 ? "#b34232" : "#7e4832"}
              strokeWidth={level === 5 ? 5 : 3.5}
            />
          ))}
          <path
            fill={`url(#${uid}t)`}
            d="M34 98Q47 94 46 75Q35 69 28 53Q37 64 47 66L49 27L54 71Q66 66 73 54Q71 67 54 79Q54 92 66 98L53 95L48 99L46 95Z"
          />
          {id === 12 &&
            [1, 0.82, 0.65, 0.47].map((s, k) => (
              <g key={k} transform={`translate(50 ${72 - k * 17}) scale(${s})`}>
                <path
                  d="M0 -22Q15 -3 39 7L26 9L30 13Q11 12 0 18Q-10 12 -31 13L-26 9L-39 7Q-18 0 0 -22"
                  fill={`url(#${uid}b)`}
                />
                <path d="M-29 5L0 -17L-9 1L-9 -4Z" fill={light} opacity=".48" />
              </g>
            ))}
          {id === 2 &&
            Array.from({ length: 15 }, (_, k) => (
              <g
                key={k}
                transform={`translate(${12 + 5.4 * k} 37) scale(1 ${0.6 + ((k * 7) % 9) / 13})`}
              >
                <path fill={`url(#${uid}b)`} d="M-5 0Q-5 21 0 38Q6 25 5 0" />
                {[8, 15, 22, 29].map((y) => (
                  <ellipse
                    key={y}
                    cy={y}
                    rx="2.8"
                    ry="4"
                    fill={light}
                    opacity=".5"
                  />
                ))}
              </g>
            ))}
          {layers.map(([x, y, rx, ry, angle], k) => (
            <g key={k} transform={`translate(${x} ${y}) rotate(${angle})`}>
              <ellipse rx={rx} ry={ry} fill={`url(#${uid}b)`} />
              <path
                d={`M${-rx * 0.83} ${-ry * 0.3} Q${-rx * 0.5} ${-ry * 1.17} ${rx * 0.45} ${-ry * 0.8} Q${-rx * 0.4} ${-ry * 0.83} ${-rx * 0.83} ${-ry * 0.3}`}
                fill={light}
                opacity=".65"
              />
              {Array.from({ length: level + 3 }, (_, j) => {
                const a = j * 2.4 + k,
                  r = 0.3 + j * 0.085;
                const dx = Math.cos(a) * rx * r,
                  dy = Math.sin(a) * ry * r;
                return (
                  <g
                    key={j}
                    transform={`translate(${dx} ${dy}) rotate(${j * 48})`}
                  >
                    {blossom && level >= 3 && j % 2 === 0 ? (
                      <>
                        {[0, 72, 144, 216, 288].map((t) => (
                          <ellipse
                            key={t}
                            transform={`rotate(${t})`}
                            cy="-2"
                            rx="1.65"
                            ry="2.25"
                            fill={light}
                          />
                        ))}
                        <circle r="1.4" fill="#ffbf43" />
                      </>
                    ) : id === 7 ? (
                      <path
                        d="M0 5L-6 0L-3 -1L-4 -5L-1 -3L0 -8L2 -3L5 -5L4 -1L7 0Z"
                        fill={j % 2 ? light : deep}
                      />
                    ) : id === 11 ? (
                      <path d="M0 5L-6 -2Q-5 -7 0 -4Q6 -7 6 -2Z" fill={light} />
                    ) : (
                      <ellipse rx="3.6" ry="1.6" fill={light} opacity=".66" />
                    )}
                  </g>
                );
              })}
            </g>
          ))}
          {fruit &&
            level >= 3 &&
            [
              [23, 45],
              [63, 23],
              [72, 58],
              [41, 30],
              [43, 61],
              [57, 46],
              [32, 18],
              [78, 38],
            ]
              .slice(0, level * 2 - 2)
              .map(([x, y], k) => (
                <g key={k} transform={`translate(${x} ${y})`}>
                  <ellipse
                    cy="1"
                    rx="5.5"
                    ry="5.8"
                    fill={id ? "#c66a0a" : "#4b8b25"}
                  />
                  <circle r="5.4" fill={id ? "#ffae1b" : "#c9f54e"} />
                  <ellipse cx="-1.7" cy="-2" rx="1.6" ry="1.1" fill="#ffed94" />
                  <path d="M0 -4Q1 -10 7 -8Q6 -4 0 -4" fill="#306d35" />
                </g>
              ))}
          {level === 5 && (
            <path
              d="M46 82Q42 94 24 97L45 95L49 100L55 95L72 97Q55 91 54 82Z"
              fill={`url(#${uid}t)`}
            />
          )}
        </g>
      )}
      <path
        fill="#c9e56c"
        d="M21 99L15 89L24 94L27 86L29 98M71 99L68 89L75 94L85 89L79 99"
      />
      <circle cx="18" cy="95" r="2" fill="#ffed92" />
      <circle cx="76" cy="91" r="1.8" fill="#fff6b5" />
    </svg>
  );
}

export function Woodland() {
  return (
    <svg
      className="woodland"
      viewBox="0 0 1440 650"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rays" x2="0" y2="1">
          <stop stopColor="#fff8b2" stopOpacity=".19" />
          <stop offset="1" stopColor="#fffed5" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="floor">
          <stop stopColor="#9cd66f" stopOpacity=".6" />
          <stop offset="1" stopColor="#60b77e" stopOpacity="0" />
        </radialGradient>
        <g id="pine">
          <path d="M0 0L-25 68L-13 63L-41 121L-23 112L-55 174L-32 165L-71 231L-9 213L-8 267H8L9 213L71 231L32 165L55 174L23 112L41 121L13 63L25 68Z" />
        </g>
        <g id="side">
          <path d="M0 0H180L125 141L132 228L278 98L217 185L134 271L105 548L0 615Z" />
          {Array.from({ length: 9 }, (_, i) => (
            <circle
              key={i}
              cx={i * 41}
              cy={34 - i * 12 + Math.sin(i * 2) * 22}
              r={109 - i * 6}
            />
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <circle
              key={i}
              cx={i * 34}
              cy={493 + i * 17 + Math.cos(i * 2) * 21}
              r={95 - i * 3}
            />
          ))}
        </g>
      </defs>
      {[0, 1, 2].map((k) => (
        <g
          key={k}
          fill={["#427e65", "#235e51", "#12483e"][k]}
          opacity={0.36 + k * 0.2}
        >
          {Array.from({ length: 22 }, (_, i) => {
            const x = i * 74 - k * 25,
              h =
                1.7 -
                Math.sin(i * 0.15) * 1.09 +
                Math.sin(i * 4 + k * 5) * 0.34;
            return (
              <use
                key={i}
                href="#pine"
                transform={`translate(${x} ${472 + k * 31}) scale(${h * 0.83} ${h}) translate(0 -235)`}
              />
            );
          })}
        </g>
      ))}
      <path d="M0 415Q280 500 650 455T1440 408V650H0" fill="#124939" />
      <ellipse cx="720" cy="457" rx="643" ry="100" fill="url(#floor)" />
      <path d="M0 484Q320 503 625 527T1440 468V650H0" fill="#0b3a31" />
      <path d="M0 500Q415 633 846 556T1440 532V650H0" fill="#082f29" />
      <path
        fill="url(#rays)"
        d="M600 0H730L430 530H90ZM785 0H820L672 530H548ZM970 0H1030L998 530H805Z"
      />
      <use href="#side" fill="#062d27" />
      <use
        href="#side"
        fill="#062d27"
        transform="translate(1440) scale(-1 1)"
      />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(1440) scale(-1 1)" : ""}>
          {Array.from({ length: 32 }, (_, k) => (
            <ellipse
              key={k}
              rx="49"
              ry="16"
              fill={["#14503b", "#176049", "#0d493c"][k % 3]}
              transform={`translate(${k * 12} ${508 + Math.sin(k * 5) * 36 + k * 4.6}) rotate(${k % 2 ? 43 : -51})`}
            />
          ))}
        </g>
      ))}
      {Array.from({ length: 59 }, (_, k) => (
        <circle
          className="mote"
          key={k}
          cx={80 + ((k * 193) % 1280)}
          cy={116 + ((k * 67) % 407)}
          r={1 + (k % 3) * 0.7}
          style={{ animationDelay: `-${k * 0.71}s` }}
        />
      ))}
    </svg>
  );
}
