import {
  ink,
  pink,
  red,
  orange,
  gold,
  green,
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

const colors = [red, orange, gold, blue, green, plum]
const frame = box(9, 10, 82, 80, blue, 7) + box(17, 17, 66, 61, sky)
const hand = draw('M16 73L16 49Q18 40 27 44L34 52V21Q39 12 46 23V46L66 37L79 49V71L66 89H36Z', tan)
const card = (a: number, x: number, y: number) =>
  place(box(42, 10, 17, 79, white, 1) + box(47, 19, 7, 61, red), x, y, 65, a)
const grid = (c: string) =>
  box(11, 11, 78, 78, c, 2) +
  repeat(3, (i) => draw('M11 ' + (30 + 20 * i) + 'H89M' + (30 + 20 * i) + ' 11V89', 'none', 2))
const pencil = box(42, 21, 16, 67, gold) + draw('M42 22L50 4L58 22Z', tan)
const corner = draw('M15 30L30 15L37 38Z M16 55L38 51L22 70Z M61 21L80 9L86 36Z', tan)
const a = draw('M14 40L26 16L38 40M20 32H32M46 18L68 40M47 40L68 18', 'none', 4)
const b = draw('M15 56H39M27 56V81M50 56V80L71 80', 'none', 4)
const dotline = (i: number) =>
  dot(
    [10, 33, 50, 68, 90, 78, 72, 50, 28, 25][i],
    [36, 32, 9, 32, 36, 56, 82, 74, 82, 56][i],
    4,
    colors[i % 6],
  )
const machine = box(8, 6, 84, 88, red, 7) + box(16, 15, 68, 56, sky) + box(42, 78, 15, 8, ink)
const bar = draw('M25 15V74M11 31H32', 'none', 6, gray)
export const school = {
  treadmill: () =>
    bar + draw('M26 54H47M16 16H35', 'none', 7) + box(9, 69, 84, 14, gray, 7) + emoji('🏃', 55, 41, 55),
  bubblewand: () =>
    draw('M15 89L47 53', 'none', 8, pink) +
    circle(63, 34, 22, 'none', plum, 7) +
    dot(17, 36, 10, sky) +
    dot(33, 16, 6, sky),
  kaleidoscope: () =>
    place(
      box(12, 36, 66, 28, plum) + box(65, 32, 12, 36, orange) + oval(18, 50, 9, 14, blue),
      50,
      58,
      102,
      -29,
    ) + repeat(6, (i) => place(dot(50, 26, 7, colors[i]), 74, 25, 65, i * 60)),
  pinballmachine: () =>
    frame +
    draw('M23 58L44 69M76 58L56 69', 'none', 6, red) +
    dot(34, 34, 9, blue) +
    dot(66, 34, 9, gold) +
    dot(50, 49, 6, gray),
  clawmachine: () =>
    machine +
    emoji('🧸', 48, 53, 30) +
    draw('M48 17V30L31 42L35 55M48 30L65 42L60 55', 'none', 5) +
    dot(73, 82, 6, gold),
  chessknight: () =>
    draw('M24 75Q62 29 30 46L12 39L34 15L34 6Q83 7 75 75Z', tan) +
    box(16, 75, 69, 15, brown) +
    dot(39, 25, 4) +
    draw('M51 19Q71 24 66 51'),
  houseofcards: () =>
    card(21, 23, 69) +
    card(-21, 39, 69) +
    card(21, 61, 69) +
    card(-21, 77, 69) +
    card(90, 50, 46) +
    card(21, 42, 26) +
    card(-21, 58, 26),
  crossword: () =>
    grid(white) +
    box(11, 11, 19, 19, ink, 0) +
    box(50, 11, 20, 19, ink, 0) +
    box(30, 50, 20, 20, ink, 0) +
    box(70, 50, 19, 20, ink, 0) +
    box(50, 70, 20, 19, ink, 0) +
    draw('M38 34V46M33 34H44M56 45L61 34L65 45M15 53L26 66M26 53L15 66'),
  wordsearch: () =>
    box(6, 6, 88, 88, white) + a + b + place(a, 76, 52, 57, 90) + oval(26, 31, 17, 20, 'none', red),
  connectthedots: () => draw('M10 36L33 32L50 9L68 32L90 36L78 56L72 82') + repeat(10, dotline),
  tictactoe: () =>
    draw('M37 8V92M64 8V92M8 37H92M8 64H92', 'none', 4) +
    dot(50, 22, 9, sky) +
    dot(23, 77, 9, sky) +
    repeat(3, (i) => place(draw('M32 32L68 68M32 68L68 32', 'none', 7, red), 23 + 27 * i, 23 + 27 * i, 46)),
  hopscotch: () =>
    repeat(5, (i) => (i % 2 ? [39] : [27, 51]).map((x) => box(x, 6 + i * 18, 23, 17, colors[i])).join('')) +
    dot(67, 51, 6, gray),
  pickupsticks: () =>
    repeat(9, (i) => place(draw('M50 8V92', 'none', 4, colors[i % 6]), 42 + (i % 3) * 8, 50, 98, i * 38)),
  schoollocker: () =>
    box(23, 6, 54, 88, blue) +
    repeat(3, (i) => draw('M35 ' + (16 + i * 7) + 'h31')) +
    box(30, 45, 6, 27, white) +
    emoji('🔒', 42, 57, 23),
  holepunch: () =>
    draw('M17 38L76 10Q85 13 78 23L24 57V79H83V89H10V52Z', red) +
    box(49, 45, 13, 31, gray) +
    dot(20, 46, 5) +
    box(18, 67, 73, 7, white),
  threeringbinder: () =>
    box(6, 15, 88, 72, plum) +
    box(10, 21, 37, 61, white) +
    box(54, 21, 35, 61, white) +
    repeat(3, (i) => oval(50, 33 + i * 18, 10, 4, gray)),
  highlighter: () =>
    place(
      box(35, 25, 30, 65, gold, 7) + box(39, 20, 22, 12, ink) + draw('M42 21V12L56 6V21Z', gold),
      52,
      49,
      98,
      218,
    ) + draw('M13 82H72', 'none', 7, gold),
  pencilshavings: () =>
    place(pencil, 68, 49, 91, 29) + corner + draw('M14 30L30 15M16 55L22 70', 'none', 4, red),
  dryeraseboard: () =>
    box(7, 15, 86, 63, white) +
    box(20, 78, 61, 7, gray) +
    draw('M19 55Q48 13 54 46T79 28', 'none', 4, blue) +
    box(56, 69, 20, 8, red),
  protractor: () =>
    draw('M5 72A45 45 0 0 1 95 72Z', sky) +
    draw('M24 61A28 28 0 0 1 76 61Z', white) +
    repeat(9, (i) => place(draw('M50 5V14'), 50, 71, 94, i * 18 - 72)),
  drawingcompass: () =>
    draw('M50 22L19 88M50 22L80 78M32 55H67M50 7V21', 'none', 6, gray) +
    dot(50, 25, 11, blue) +
    place(pencil, 73, 66, 63, 157) +
    draw('M13 83H26'),
  fraction: () => dot(50, 50, 39, white) + draw('M50 11A39 39 0 0 1 89 50H50Z', gold) + draw('M11 50H50V89'),
  paperfan: () =>
    draw('M49 87L5 39Q49 -14 95 39Z', pink) +
    repeat(5, (i) => place(draw('M50 50V5'), 50, 86, 141, i * 18 - 36)) +
    dot(49, 87, 6, gold),
  paperfortuneteller: () =>
    draw('M10 12L50 31L88 10L70 51L90 89L50 68L11 90L30 50Z', sky) +
    draw('M10 12L50 50L88 10L50 31Z M11 90L50 50L90 89L50 68Z', pink) +
    draw('M30 50H70'),
  rubberbandball: () =>
    dot(50, 50, 36, gold) +
    repeat(6, (i) => place(oval(50, 50, 14, 38, 'none', colors[i]), 50, 50, 95, i * 41)),
  knittingneedles: () =>
    repeat(2, (i) =>
      place(draw('M50 87V12', 'none', 5, brown) + dot(50, 12, 6, tan), 50, 49, 111, i ? 38 : -38),
    ) + emoji('🧶', 49, 68, 47),
  snappingfingers: () =>
    hand + draw('M44 46L63 13Q74 10 71 23L57 45', 'none', 6, brown) + emoji('✨', 80, 28, 29),
  thumbwrestling: () =>
    place(hand, 30, 50, 73, 25) +
    place(hand, 71, 59, 73, -25) +
    draw('M18 17L39 21M83 17L65 22', 'none', 4, red),
  tapedispenser: () =>
    draw('M5 71V46A25 25 0 0 1 55 43L75 58L82 36H94V78H5Z', red) +
    dot(30, 46, 14, white) +
    draw('M29 22L89 32', 'none', 5, gray),
}
