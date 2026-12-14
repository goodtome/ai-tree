export const palettes = [
  "164c44 19755a 2c9961 60bb58 9bd951 d5ee75",
  "873c39 b84c32 dc652c f58932 ffb946 ffe283",
  "503777 7251a4 9466ce b28dec d8abff f7daff",
  "933e5c c25175 eb7794 ff9faf ffbfc6 ffe7db",
  "174768 216996 398bb4 59bed1 91dfde c3fff1",
  "77502d 9e7021 cb9821 efbb27 ffda4c fff49a",
];

export function paint(canvas: HTMLCanvasElement, kind = -1, level = 4) {
  const ctx = canvas.getContext("2d")!;
  let seed = kind + 48;
  const rand = (n: number) =>
    Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n);
  function box(x: number, y: number, w: number, h: number, c: string) {
    ctx.fillStyle = "#" + c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function oval(x: number, y: number, w: number, h: number, c: string) {
    for (let i = -h; i <= h; i++) {
      const a = Math.round(w * Math.sqrt(1 - (i * i) / (h * h)));
      box(x - a, y + i, 2 * a + 1, 1, c);
    }
  }
  function foliage(x: number, y: number, r: number, colors: string[]) {
    for (let i = 0; i < 4; i++) {
      const s = Math.max(2, r - i * 2);
      oval(x - i, y - i * 2, s, Math.ceil(s * 0.8), colors[i]);
      for (let j = 0; j < 22; j++) {
        const t = rand(628) / 100;
        oval(
          x - i + Math.cos(t) * s,
          y - i * 2 + Math.sin(t) * s * 0.78,
          1 + rand(3),
          1 + rand(2),
          colors[i],
        );
      }
    }
    for (let i = 0; i < r * 3; i++) {
      const dx = rand(r * 2) - r,
        dy = rand(r * 2) - r;
      if (dx * dx + dy * dy < r * r)
        box(
          x + dx,
          y + dy - 3,
          rand(3) + 1,
          rand(2) + 1,
          colors[Math.min(colors.length - 1, (dy < 0 ? 3 : 1) + rand(3))],
        );
    }
  }
  if (kind >= 0) {
    ctx.clearRect(0, 0, 100, 110);
    const p = palettes[kind % 6].split(" ");
    oval(50, 101, 33, 6, "41643866");
    if (level < 2) {
      oval(50, 96, 29, 9, "815134");
      oval(50, 92, 24, 7, "bb7940");
      oval(50, 85, 13, 12, "733e24");
      oval(49, 84, 10, 10, "f8be5a");
      box(47, level ? 35 : 56, 6, 30 + (level ? 21 : 0), "307443");
      for (const d of [-1, 1]) {
        const y = level ? 34 : 54;
        for (let j = 0; j < 28; j++) {
          const h = Math.round(10 * Math.sin((j / 28) * Math.PI));
          box(50 + j * d, y - j * 0.55 - h, 2, h * 2 + 2, "297943");
          box(50 + j * d, y - j * 0.55 - h, 2, h, "a4de41");
        }
      }
      return;
    }
    for (let i = 0; i < 52; i++) {
      const w = 5 + Math.floor(i / 24) + (i > 45 ? i - 45 : 0);
      box(50 - w, 50 + i, w * 2, 1, "593735");
      box(51 - w, 50 + i, w, 1, "98603b");
      box(53 - w, 50 + i, 2, 1, "ce8544");
      if (i < 24)
        for (const d of [-1, 1]) box(47 + d * (24 - i), 49 + i, 6, 6, "693831");
    }
    const shape = kind % 3;
    for (const [x, y, r] of [
      [30, 52, 16],
      [68, 52, 17],
      [48, 55, 18],
      [26, 40, 14],
      [72, 39, 14],
      [46, 37, 20],
      [63, 27, 15],
      [37, 26, 14],
      [50, 20, 15],
    ]) {
      foliage(
        50 + (x - 50) * [1, 0.75, 0.63][shape],
        y + (shape === 0 ? 6 : 0),
        r,
        p,
      );
    }
    for (let i = 0; i < 53; i++) {
      const x = 50 + rand(46) - 23,
        y = 30 + rand(31);
      oval(x, y, 2, 2, kind % 6 === 0 ? "ee6340" : p[5]);
      box(x - 1, y - 1, 2, 1, "fff8c2");
    }
    for (let i = 0; i < 24; i++)
      box(28 + rand(42), 98 + rand(6), 2, 2, i % 3 ? "669c32" : "fdf3a7");
    return;
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 106);
  sky.addColorStop(0, "#83d5f8");
  sky.addColorStop(1, "#fffbd3");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 600, 245);
  oval(450, 39, 23, 23, "fffaca55");
  oval(450, 39, 17, 17, "fff6ad");
  for (const [x, y] of [
    [10, 48],
    [93, 28],
    [180, 61],
    [317, 32],
    [398, 63],
    [552, 23],
  ]) {
    for (let i = 0; i < 10; i++)
      oval(x + rand(66) - 33, y, 8 + rand(16), 3 + rand(13), "fffef1");
    box(x - 48, y + 6, 94, 9, "cdeff5");
    box(x - 51, y + 4, 97, 3, "fffef1");
  }
  for (let i = 0; i < 4; i++)
    for (let x = 0; x < 600; x++) {
      const y =
        90 +
        i * 13 +
        Math.sin(x / 32 + i * 5) * 15 +
        Math.cos(x / 14 + i) * 5 +
        rand(i + 2);
      box(x, y, 1, 100, ["9cd4d2", "70bcb2", "579e86", "458064"][i]);
    }
  for (let i = 0; i < 90; i++)
    foliage(rand(600), 127 + rand(12), 9 + rand(9), [
      "34745b",
      "499357",
      "69b957",
      "98d454",
    ]);
  box(0, 139, 600, 106, "a8d956");
  for (let i = 0; i < 1700; i++)
    box(
      rand(600),
      140 + rand(106),
      2 + rand(7),
      1 + rand(2),
      ["bce45a", "95ce50", "c8e964", "8bc14b"][rand(4)],
    );
  for (let y = 0; y < 110; y++) {
    const x = 322 + Math.sin(y / 22) * 19 - y * 0.65;
    const w = 9 + y * 0.27 + rand(4);
    box(x - w, y + 138, w * 2, 1, "f5d48a");
    for (let j = 0; j < 4; j++)
      box(x - w + rand(w * 2), y + 138, 3, 1, j % 2 ? "e5ba72" : "ffe29e");
  }
  for (let x = 0; x < 600; x += 16) {
    if (x > 300 && x < 350) continue;
    box(x, 135, 16, 4, "ab693e");
    box(x, 135, 16, 2, "ffd08a");
    box(x, 130, 5, 15, "99573c");
    box(x, 129, 4, 14, "edaa62");
    box(x, 129, 4, 2, "ffe1a3");
  }
  // Cottage on the hill
  box(503, 97, 60, 43, "874635");
  box(505, 99, 56, 39, "ffdd98");
  box(546, 76, 9, 20, "ab543e");
  for (let i = 0; i < 29; i++) {
    box(517 - i * 0.8, 78 + i, 34 + i * 1.6, 2, "823e36");
    box(519 - i * 0.8, 78 + i, 30 + i * 1.6, 1, i % 6 ? "e96536" : "ff9952");
  }
  box(526, 115, 13, 25, "95482f");
  box(529, 118, 7, 9, "ffc55e");
  for (const x of [509, 544]) {
    box(x, 113, 13, 14, "844436");
    box(x + 2, 115, 9, 10, "ffb742");
    box(x + 6, 115, 1, 10, "9d5531");
    box(x + 2, 120, 9, 1, "9d5531");
  }
  for (let i = 0; i < 4; i++)
    oval(
      49,
      222,
      68 - i * 4,
      33 - i * 3,
      ["79af49", "f2ce84", "53aba2", "70d9e2"][i],
    );
  for (let i = 0; i < 47; i++)
    box(rand(92), 203 + rand(36), rand(10) + 3, 1, "bffff1");
  for (let i = 0; i < 180; i++) {
    const x = rand(600),
      y = 146 + rand(99);
    if ((x < 120 && y > 187) || (x > 220 && x < 355)) continue;
    box(x, y, 1, 4, "59963c");
    oval(x, y, 2, 1, ["fffbe2", "ff8a62", "ffe547"][rand(3)]);
    box(x, y - 1, 1, 1, "ffffff");
  }
  for (let i = 0; i < 48; i++) {
    const x = i < 16 ? rand(600) : i % 2 ? rand(32) : 600 - rand(31);
    foliage(x, i < 16 ? 251 : 119 + rand(133), 10 + rand(13), [
      "215c4b",
      "317e4b",
      "469e48",
      "80c448",
    ]);
  }
}
