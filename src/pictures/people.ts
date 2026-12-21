import {
  ink,
  pink,
  red,
  gold,
  green,
  mint,
  blue,
  sky,
  plum,
  brown,
  tan,
  white,
  draw,
  box,
  dot,
  oval,
  place,
  repeat,
  tire,
} from './tiles.ts'
import { emoji, circle } from './shapes.ts'

const smile = draw('M40 56Q50 65 60 56')
const face = dot(50, 44, 32, tan) + dot(38, 40, 3) + dot(62, 40, 3) + smile
const shoulders = draw('M9 95Q10 75 39 75H61Q90 75 91 95', mint)
const point = (x: number, y: number, angle = 0) =>
  place(draw('M5 40H52V21L95 50L52 79V60H5Z', red, 4), x, y, 37, angle)
const head = shoulders + box(40, 62, 20, 24, tan, 8) + face
const hand = draw(
  'M30 92V78L9 55Q4 41 15 44L28 54V24Q33 12 41 22V13Q46 3 54 13V23Q62 11 68 24V34Q77 23 82 34V65L70 80V92Z',
  tan,
)
const baby = dot(50, 29, 20, tan) + dot(42, 27, 2) + dot(58, 27, 2) + draw('M44 36Q50 42 56 36')
const rail = (i: number) => draw('M' + (21 + 12 * i) + ' 40v31')
const grin =
  draw('M8 34Q49 50 92 34Q82 87 50 86Q18 87 8 34Z', white) +
  draw('M16 59Q50 68 84 59M50 42V85M32 40L36 82M68 40L64 82')
const limb = (angle: number) =>
  place(
    draw('M16 14L32 51L79 76', 'none', 22) + draw('M16 14L32 51L79 76', 'none', 16, tan) + point(26, 80, -72),
    50,
    50,
    95,
    angle,
  )

export const people = {
  mustache: () => draw('M50 41C19 17 21 66 5 46C10 79 41 76 50 60C59 76 90 79 95 46C79 66 81 17 50 41Z', ink),
  braids: () =>
    repeat(5, (i) => oval(15 - i, 48 + i * 10, 8, 7, brown) + oval(85 + i, 48 + i * 10, 8, 7, brown)) +
    face +
    draw('M16 44Q11 9 50 9T84 44Q62 39 50 21Q42 37 16 44Z', brown),
  ponytail: () =>
    draw('M57 26Q87 -9 87 24T96 66Q69 70 72 44L61 36Z', brown) +
    dot(66, 26, 8, red) +
    place(face, 40, 58, 106) +
    draw('M6 47Q9 19 38 18Q78 15 73 68Q51 61 43 36Q22 52 6 47Z', brown),
  eyebrow: () =>
    draw('M12 64Q50 27 88 64Q50 96 12 64Z', white) +
    dot(50, 62, 13, green) +
    dot(50, 62, 7) +
    draw('M15 41Q40 21 83 38', 'none', 8, brown) +
    point(50, 14, 90),
  eyelashes: () =>
    draw('M12 37Q49 86 88 37M17 44L7 56M32 55L26 72M50 62V81M68 55L75 72M82 44L94 56', 'none', 5),
  eyeball: () => dot(50, 50, 39, white) + dot(56, 47, 24, blue) + dot(56, 47, 14) + circle(61, 41, 6, white),
  teeth: () => grin + draw('M8 34Q35 17 50 26Q65 17 92 34Q50 49 8 34Z', red),
  chin: () => head + point(78, 79, 198),
  neck: () => shoulders + box(38, 46, 24, 35, tan, 10) + place(face, 50, 37, 80) + point(20, 68),
  shoulder: () => head + point(15, 63, 72),
  elbow: () => limb(5),
  knee: () => limb(175) + draw('M72 87H95Q96 76 78 74Z', blue),
  toes: () =>
    draw('M14 90Q4 27 43 28Q100 30 74 90', tan) +
    repeat(5, (i) => dot([18, 40, 58, 73, 85][i], [30, 22, 23, 29, 39][i], 11 - i * 1.4, tan)) +
    point(37, 53, -90),
  bellybutton: () =>
    draw('M21 10Q31 36 17 62L20 87H80L83 62Q69 37 79 10', tan) +
    draw('M20 76H80V94H20Z', blue) +
    dot(50, 53, 5, brown) +
    point(77, 53, 180),
  belly: () =>
    draw('M35 8V30C90 29 92 83 54 84H22V8Z', tan) +
    draw('M18 8H51L47 30H18ZM17 78H66V95H17Z', blue) +
    dot(72, 60, 3) +
    point(79, 30, 135),
  back: () =>
    shoulders + draw('M12 94V66Q50 45 88 66V94M50 60V89', mint) + dot(50, 32, 24, brown) + point(23, 75),
  pinkyfinger: () => place(hand, 43, 53, 89) + point(84, 18, 130),
  earring: () => emoji('👂', 44, 42, 79) + dot(38, 70, 7, gold) + draw('M38 74L49 85L38 97L27 85Z', plum),
  freckles: () =>
    face +
    repeat(
      3,
      (i) => circle(27 + i * 6, 48 + (i % 2) * 4, 2, brown) + circle(61 + i * 6, 48 + (i % 2) * 4, 2, brown),
    ),
  skeleton: () =>
    emoji('💀', 50, 20, 36) +
    draw('M50 34V68L36 94M50 68L64 94M17 67L28 41H72L83 67M35 48H65M36 55H64M41 62H59', 'none', 5),
  ribs: () =>
    draw('M50 12V83', 'none', 6) +
    repeat(5, (i) =>
      draw('M50 ' + (18 + 13 * i) + 'q-44 -9 -30 13M50 ' + (18 + 13 * i) + 'q44 -9 30 13', 'none', 5),
    ),
  hairbrush: () =>
    place(
      box(44, 45, 12, 50, pink, 6) +
        box(28, 7, 44, 57, pink, 18) +
        repeat(12, (i) => dot(40 + (i % 3) * 10, 20 + Math.floor(i / 3) * 10, 3)),
      50,
      50,
      98,
      31,
    ),
  handprint: () =>
    oval(49, 63, 27, 26, blue, blue) +
    repeat(4, (i) => oval(27 + i * 14, [29, 21, 24, 32][i], 5, 16, blue, blue)) +
    place(oval(50, 50, 6, 17, blue, blue), 83, 57, 100, 34),
  bib: () =>
    draw('M17 39L9 87H91L83 39Z', blue) +
    draw('M26 41Q12 91 50 91Q88 91 74 41Z', pink) +
    baby +
    emoji('⭐', 50, 68, 26),
  diaper: () =>
    draw('M9 24H91Q89 59 65 77H35Q11 59 9 24Z', white) +
    draw('M11 33H89M10 44Q36 43 36 76M90 44Q64 43 64 76') +
    box(9, 28, 20, 12, blue) +
    box(71, 28, 20, 12, blue) +
    emoji('♥️', 50, 52, 22),
  pacifier: () =>
    oval(50, 30, 15, 23, tan) +
    oval(50, 50, 39, 19, mint) +
    dot(50, 70, 21, pink) +
    dot(50, 70, 12, white) +
    dot(50, 49, 10, plum),
  rattle: () =>
    place(
      box(43, 45, 14, 47, blue, 7) +
        dot(50, 80, 14, gold) +
        dot(50, 80, 7, white) +
        dot(50, 31, 26, pink) +
        draw('M26 23H74V39H26Z', mint) +
        dot(50, 31, 4),
      50,
      50,
      100,
      35,
    ),
  stroller: () =>
    draw('M10 41A33 33 0 0 1 43 8V41Z', pink) +
    draw('M8 41H81L74 63Q50 83 17 65Z', mint) +
    draw('M79 46L87 25H96M28 69V80M65 69V80') +
    tire(28, 83) +
    tire(65, 83),
  crib: () =>
    box(11, 34, 78, 43, tan) +
    box(17, 40, 66, 28, sky) +
    repeat(6, rail) +
    box(6, 24, 10, 64, brown) +
    box(84, 24, 10, 64, brown) +
    emoji('🌙', 51, 17, 24),
  highchair: () =>
    box(24, 7, 42, 57, gold, 12) +
    baby +
    box(30, 47, 58, 10, mint) +
    draw('M34 62L20 93M63 62L80 93M31 77H70', 'none', 6),
  piratehat: () =>
    draw('M4 42Q20 55 29 37Q50 7 71 37Q80 55 96 42L84 73H16Z', ink) +
    draw('M16 70H84', 'none', 5, gold) +
    emoji('💀', 50, 48, 28),
  superherocape: () =>
    draw('M14 42L48 22Q93 34 93 79Q65 68 30 90Z', red) +
    dot(33, 21, 15, tan) +
    draw('M32 41V64L17 88M32 64L44 87M15 51L32 40L65 19', 'none', 7) +
    emoji('⚡', 66, 58, 30),
  clownnose: () => emoji('🤡', 49, 48, 82) + dot(49, 52, 12, red) + point(80, 68, 210),
  bunnyears: () =>
    oval(30, 44, 16, 38, white) +
    oval(70, 44, 16, 38, white) +
    oval(30, 44, 8, 28, pink, pink) +
    oval(70, 44, 8, 28, pink, pink) +
    draw('M9 94Q50 45 91 94', 'none', 7),
  dimples: () =>
    place(face, 50, 57, 121) +
    draw('M29 65Q23 60 29 56M71 65Q77 60 71 56', 'none', 4, brown) +
    point(14, 82, 309) +
    point(86, 82, 226),
  crossedarms: () =>
    place(face, 50, 27, 65) +
    draw('M10 90L16 57Q50 42 84 57L90 90Z', blue) +
    draw('M29 56L20 78L72 58M70 56L79 78L25 58', 'none', 11, tan) +
    draw('M23 64L55 79M57 72L70 65'),
  toenails: () =>
    draw('M29 92L13 55Q10 35 36 34L79 48Q78 68 61 91Z', tan) +
    repeat(
      5,
      (i) =>
        oval([22, 42, 57, 70, 82][i], 28 + 5 * i, 12 - i, 15 - i, tan) +
        box([15, 37, 53, 66, 79][i], 19 + 5 * i, 13 - i * 1.5, 11 - i, pink, 4),
    ),
  handlebarmustache: () =>
    draw(
      'M50 45C35 21 1 72 12 31C15 24 22 25 20 35C28 16 3 19 4 37C4 77 37 73 50 54C63 73 96 77 96 37C97 19 72 16 80 35C78 25 85 24 88 31C99 72 65 21 50 45Z',
      ink,
    ),
}
