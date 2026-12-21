import {
  ink,
  pink,
  red,
  orange,
  gold,
  green,
  mint,
  blue,
  sky,
  plum,
  brown,
  tan,
  gray,
  white,
  draw,
  box,
  dot,
  oval,
  place,
  repeat,
} from './tiles.ts'
import { emoji, circle } from './shapes.ts'

const filling = repeat(5, (i) => dot(19 + i * 15, 50 + (i % 2) * 7, 9, i % 2 ? red : green))
const pan = draw('M8 33H92L84 72Q49 88 16 72Z', gray) + oval(50, 33, 42, 15, white)
const colors = [red, pink, plum, gold, mint]
const grid = repeat(4, (i) =>
  draw('M' + (31 + i * 13) + ' 19v62M20 ' + (31 + i * 13) + 'h63', 'none', 3, brown),
)
const pepper = draw('M41 12Q6 34 32 48L24 82H76L66 48Q94 32 58 12Z', brown)
const toast = draw('M28 12L85 31L74 84L11 66Z', tan)
const ridges = repeat(4, (i) => draw('M' + (27 + i * 14) + ' 46v21', 'none', 4, brown))
const dots = (x: number, y: number) => repeat(3, (i) => dot(x + 9 * i, y, 2))
const spoon = draw('M50 38V87', 'none', 8, gray) + oval(50, 25, 13, 17, sky)
const layers = repeat(3, (i) => box(13, 31 + i * 15, 74, 17, i % 2 ? gold : red, 5))
const handle = draw('M50 64V89', 'none', 10, brown)
export const cookery = {
  omelet: () =>
    oval(50, 53, 44, 27, white) +
    filling +
    draw('M11 46Q31 84 78 63L87 37Q42 19 11 46Z', gold) +
    draw('M25 44L35 38M65 39L74 44', 'none', 4, orange),
  waffleiron: () =>
    box(13, 7, 74, 87, gray, 8) +
    box(17, 10, 66, 39, ink, 8) +
    place(grid, 50, 28, 56) +
    box(17, 49, 66, 39, gold, 8) +
    place(grid, 50, 68, 54) +
    box(35, 84, 30, 10, ink),
  pretzelsticks: () =>
    repeat(4, (i) =>
      place(
        box(44, 9, 13, 80, brown, 7) + repeat(6, (j) => circle(50, 16 + 12 * j, 2, white)),
        22 + i * 18,
        50,
        95,
        14 - i * 10,
      ),
    ),
  pitapocket: () =>
    oval(50, 56, 34, 37, tan) +
    place(filling, 50, 39, 82) +
    draw('M15 41Q50 70 85 41Q83 91 50 94Q18 96 15 41Z', tan),
  granolabar: () =>
    place(
      toast +
        repeat(12, (i) =>
          dot(29 + (i % 4) * 12, 28 + Math.floor(i / 4) * 15 + (i % 4) * 3, 4, i % 3 ? brown : gold),
        ) +
        draw('M9 44L46 52L39 85L4 78Z', mint),
      50,
      50,
      92,
      -42,
    ),
  lunchtray: () =>
    box(6, 18, 88, 64, blue, 9) +
    box(11, 24, 34, 52, sky) +
    box(51, 24, 38, 24, sky) +
    box(51, 52, 38, 24, sky) +
    emoji('🥪', 28, 50, 28) +
    emoji('🍎', 69, 35, 20) +
    emoji('🍪', 69, 62, 20),
  subsandwich: () =>
    place(
      box(8, 49, 84, 24, tan, 11) +
        filling +
        box(7, 28, 86, 25, tan, 12) +
        draw('M22 30L29 41M43 29L50 42M64 29L71 42', 'none', 4, brown),
      50,
      51,
      101,
      -24,
    ),
  quesadilla: () =>
    draw('M12 45Q52 111 91 43Z', gold) +
    filling +
    draw('M9 41Q50 7 93 41Q52 69 9 41Z', tan) +
    draw('M51 53L27 30M51 54L73 30', 'none', 3, brown),
  rackofribs: () =>
    place(
      repeat(5, (i) => box(14 + i * 15, 11, 10, 72, tan, 5)) +
        box(9, 33, 82, 42, brown, 12) +
        ridges +
        draw('M19 38H76', 'none', 6, red),
      50,
      50,
      97,
      20,
    ),
  meatloaf: () =>
    oval(50, 66, 44, 18, white) +
    box(16, 30, 68, 39, brown, 8) +
    draw('M14 37Q16 15 54 23Q92 19 85 42L67 51L40 41Z', red) +
    box(58, 39, 26, 32, tan, 6) +
    dot(67, 52, 4, brown) +
    dot(74, 63, 4, green),
  lasagna: () =>
    layers +
    draw('M14 32Q27 13 84 24L88 31Q87 42 66 35Q50 52 48 36L28 40L16 35Z', gold) +
    draw('M14 51H86M14 67H86', 'none', 6, tan),
  ravioli: () =>
    repeat(3, (i) =>
      place(
        box(14, 14, 72, 72, tan, 8) + box(24, 24, 52, 52, gold, 13),
        [31, 67, 43][i],
        [30, 39, 69][i],
        50,
        i * 23,
      ),
    ),
  pizzacutter: () =>
    dot(36, 36, 26, gray) +
    draw('M36 36L58 58', 'none', 6) +
    draw('M46 69L70 45M55 55L85 85', 'none', 12, red) +
    dot(36, 36, 6, white),
  ricecooker: () =>
    box(13, 29, 74, 53, white, 19) +
    oval(50, 32, 37, 15, gray) +
    box(32, 11, 36, 12, ink) +
    box(36, 56, 28, 15, gray) +
    dot(50, 63, 4, green) +
    emoji('🍚', 79, 76, 31),
  springroll: () =>
    repeat(2, (i) =>
      place(
        box(21, 13, 54, 78, tan, 12) +
          draw('M22 30L75 68M22 14L76 56', 'none', 4, brown) +
          oval(48, 17, 26, 10, green) +
          dot(54, 17, 5, orange),
        i ? 67 : 33,
        i ? 61 : 38,
        80,
        51,
      ),
    ),
  layercake: () =>
    layers +
    box(13, 51, 74, 7, white) +
    box(13, 71, 74, 7, white) +
    oval(50, 31, 37, 13, pink) +
    emoji('🍒', 51, 18, 26),
  cakepops: () =>
    repeat(3, (i) =>
      place(
        draw('M50 42V91', 'none', 5, brown) +
          dot(50, 33, 19, colors[i + 1]) +
          draw('M35 29L44 35L55 26L64 33', 'none', 4, white),
        [28, 50, 72][i],
        [57, 42, 57][i],
        88,
        (i - 1) * 21,
      ),
    ),
  jellymold: () =>
    oval(50, 71, 43, 13, white) +
    repeat(5, (i) =>
      box(16 + i * 13, 23 - Math.min(i, 4 - i) * 5, 16, 50 + Math.min(i, 4 - i) * 6, pink, 9),
    ) +
    oval(50, 22, 27, 8, red),
  coffeegrinder: () =>
    box(21, 47, 58, 42, brown) +
    box(29, 59, 42, 23, tan) +
    dot(50, 70, 4) +
    draw('M22 46Q50 13 78 46Z', gold) +
    draw('M50 40V18H83', 'none', 5) +
    dot(82, 15, 7, brown) +
    emoji('☕', 17, 28, 24),
  juicer: () =>
    oval(50, 67, 42, 20, gold) +
    draw('M27 65Q49 -2 73 65Q50 83 27 65Z', gray) +
    draw('M42 64L50 18L57 64', 'none', 4, white) +
    emoji('🍊', 75, 26, 36),
  peppergrinder: () =>
    pepper + box(34, 8, 32, 9, gray) + box(26, 40, 48, 10, tan) + box(22, 78, 57, 11, tan) + dots(43, 26),
  saltshaker: () =>
    draw('M32 27L18 85Q51 98 81 85L67 27Z', sky) +
    box(27, 10, 46, 21, gray, 6) +
    dots(41, 19) +
    draw('M30 51L68 43L76 82Q53 90 24 83Z', white) +
    dots(42, 72),
  measuringspoons: () =>
    repeat(3, (i) => place(spoon, [30, 50, 71][i], 50, 88, 33 * (i - 1))) + dot(50, 82, 9, gray),
  cakepan: () => pan + oval(50, 35, 28, 7, gray),
  cheesegrater: () =>
    draw('M34 24V10H65V24', 'none', 6) +
    draw('M29 22H70L87 86H12Z', gray) +
    repeat(12, (i) => dot(32 + (i % 3) * 17, 33 + 14 * Math.floor(i / 3), 4)),
  potatopeeler: () => handle + draw('M24 15V44L50 65L75 44V15', 'none', 6) + box(25, 19, 50, 13, gray),
  saladtongs: () => place(spoon, 38, 53, 92, -17) + place(spoon, 62, 53, 92, 17) + dot(50, 84, 7, green),
  potlid: () =>
    draw('M8 68Q49 8 92 68Z', gray) +
    box(4, 64, 92, 11, sky) +
    box(35, 27, 30, 13, ink, 7) +
    draw('M28 58L42 49', 'none', 4, white),
}
