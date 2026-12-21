import {
  ink,
  pink,
  red,
  orange,
  gold,
  green,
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
  water,
} from './tiles.ts'
import { emoji, circle } from './shapes.ts'

const stalk = draw('M48 90V37M48 84Q19 86 18 54Q41 54 48 84M48 74Q58 41 82 49Q79 70 48 74', green)
const ray = (i: number) => place(oval(50, 24, 9, 21, pink), 50, 50, 90, 45 * i)
const log = draw('M12 22L81 27L89 80L16 78Z', brown) + oval(83, 53, 12, 27, tan)
const branch = draw('M19 84L81 14', 'none', 5, brown)
const cone = draw('M22 83L39 27H62L84 83Z', brown)
const needle = (i: number) => draw('M' + (22 + i * 6) + ' 76L' + (8 + i * 7) + ' 24', 'none', 4, green)
const leaf = draw('M50 89Q-6 50 50 8Q106 48 50 89Z', green) + draw('M50 89V23M50 52L32 35M50 67L71 44')
const rock = (x: number, y: number, s: number, c = gray) =>
  place(draw('M8 72L22 27L64 15L89 40L95 78L36 88Z', c), x, y, s)
const tree = draw('M29 90Q42 57 31 16H68Q60 48 73 90Z', brown)
const rings = repeat(4, (i) => oval(50, 50, 40 - i * 10, 36 - i * 9, i % 2 ? tan : '#ffe8ac', brown))
export const nature = {
  windsock: () =>
    draw('M19 89V13M19 19L38 10V46L19 19') +
    draw('M38 10L91 43L85 56L38 46Z', red) +
    draw('M54 20V49L67 52V28Z', white),
  snowpile: () =>
    draw('M5 78Q3 50 26 51Q43 5 73 46Q94 43 95 78Z', sky) +
    draw('M5 70Q11 46 35 57Q52 38 67 67Q87 56 95 73', white) +
    emoji('❄️', 24, 23, 28),
  icicle: () =>
    draw('M10 8H90V28L80 77L69 28L53 93L39 29L24 64L10 24Z', sky) +
    draw('M48 26L53 66M22 28V43M77 31L80 48', 'none', 3, white),
  crater: () =>
    draw('M4 76L22 56L32 29H72L84 60L96 76Z', gray) +
    oval(52, 33, 24, 11, ink) +
    oval(51, 36, 18, 6, '#7e7995') +
    dot(29, 64, 6, tan),
  mars: () =>
    dot(50, 50, 39, '#ed6a41') +
    draw('M17 34Q40 12 45 33T80 41Q55 52 40 41Z M41 65Q65 50 72 70Q67 81 41 75Z', brown, 1, brown) +
    oval(50, 16, 15, 5, white),
  saturn: () =>
    dot(50, 50, 31, tan) +
    draw('M30 27Q45 35 75 31M22 45Q46 54 78 42', 'none', 5, orange) +
    draw('M19 50C-27 99 128 37 80 26C155 30 -39 114 19 50Z', gold),
  bigdipper: () =>
    box(3, 12, 94, 76, '#322961', 12) +
    draw('M11 30L28 25L43 32L55 48L86 39L82 63L63 67L55 48', 'none', 2, sky) +
    [11, 28, 43, 55, 86, 82, 63].map((x, i) => circle(x, [30, 25, 32, 48, 39, 63, 67][i], 4, gold)).join(''),
  seed: () =>
    draw('M76 12Q14 32 20 66C29 100 97 93 76 12Z', tan) + draw('M31 65Q27 48 59 34', 'none', 5, brown),
  flowerpetals: () => repeat(8, ray) + dot(50, 50, 11, gold),
  sunflowerseed: () =>
    draw('M49 6Q15 45 32 80Q51 106 72 78Q87 46 49 6Z', ink) +
    draw('M44 29Q30 74 43 83M54 22Q77 63 59 84', 'none', 5, white),
  cattail: () =>
    draw('M36 91V51M65 89V40', 'none', 4, green) +
    box(27, 14, 18, 42, brown, 9) +
    box(57, 6, 16, 35, brown, 8) +
    draw('M44 91L15 50Q35 55 52 88Q65 52 91 45L60 91Z', green),
  fern: () =>
    draw('M53 94V13', 'none', 4, green) +
    repeat(5, (i) =>
      place(
        draw('M50 49Q30 50 14 21Q44 22 50 49Q54 24 87 21Q72 51 50 49', green),
        52,
        81 - 14 * i,
        112 - 15 * i,
      ),
    ),
  ivy: () =>
    draw('M22 8Q86 24 48 52Q21 79 78 92', 'none', 5, green) +
    repeat(5, (i) =>
      place(
        draw('M18 30L37 32L50 8L66 32L85 27L77 60L49 92L20 60Z', green),
        [30, 69, 35, 62, 25][i],
        20 + i * 15,
        45,
        i % 2 ? -41 : 40,
      ),
    ),
  palmleaf: () =>
    draw('M12 90Q55 -4 88 12Q96 72 44 76L60 59L31 77L46 55L24 77Z', green) +
    draw('M12 90L76 27M34 45L36 60M53 23L51 45M75 47L59 46'),
  lily: () =>
    stalk +
    draw('M49 49Q19 49 11 9L39 28L52 5L62 27L86 10Q80 51 49 49Z', white) +
    draw('M51 48V23', 'none', 5, gold),
  poppy: () =>
    stalk + repeat(4, (i) => place(oval(50, 29, 27, 24, red), 50, 38, 82, i * 90)) + dot(50, 38, 12),
  lavender: () =>
    stalk +
    repeat(5, (i) =>
      place(oval(40, 36, 8, 12, plum) + oval(60, 36, 8, 12, plum), 49, 66 - i * 11, 100 - i * 12),
    ),
  daisychain: () =>
    repeat(7, (i) =>
      place(emoji('🌼'), 50 + 32 * Math.sin((i * 6.28) / 7), 50 + 32 * Math.cos((i * 6.28) / 7), 34),
    ),
  pineneedles: () => branch + repeat(9, needle) + place(repeat(8, needle), 58, 47, 73, 76),
  treerings: () => rings + draw('M47 53L82 65M24 24L35 38', 'none', 3, brown),
  hollowtree: () =>
    tree + oval(50, 51, 15, 21, tan) + oval(50, 55, 12, 17, ink) + place(leaf, 75, 22, 44, 65),
  moss: () =>
    rock(50, 59, 96) +
    draw('M12 54Q9 30 29 30Q46 12 57 24Q85 16 88 46L80 67Q67 69 68 49Q58 63 45 49L35 70Q18 77 25 53Z', green),
  walkingstick: () =>
    draw('M31 17Q55 2 59 23L42 92', 'none', 11, brown) + draw('M54 37L65 26', 'none', 5, brown),
  rockpile: () => rock(31, 68, 49) + rock(69, 69, 48, tan) + rock(49, 39, 52),
  logbridge: () =>
    water(74) + water(85) + place(log, 50, 49, 91) + draw('M20 43L56 44M21 57H69', 'none', 3, tan),
  rosethorn: () => emoji('🌹', 44, 27, 54) + draw('M45 39V91M46 57L76 47L47 69Z M43 79L25 66L43 69Z', green),
  swamp: () =>
    oval(50, 73, 44, 17, '#93bf66') +
    emoji('🐊', 62, 59, 56) +
    draw('M18 74V34M32 62V28', 'none', 4, green) +
    box(13, 15, 11, 24, brown, 6) +
    box(27, 8, 10, 23, brown, 6),
  windingroad: () =>
    draw('M15 92C15 51 103 59 53 45Q0 30 59 7H73Q18 27 75 36C127 58 58 61 55 92Z', gray) +
    draw('M35 87L41 76M67 61L76 55M76 46L67 43M43 32L38 26', 'none', 4, white),
  buttercup: () =>
    stalk + repeat(5, (i) => place(oval(50, 28, 18, 22, gold), 50, 34, 76, 72 * i)) + dot(50, 34, 9, orange),
  treetop: () =>
    place(tree, 50, 66, 75) +
    draw('M12 52Q-1 18 32 20Q50 -5 69 22Q100 20 88 52Q74 73 50 58Q28 77 12 52Z', green) +
    draw('M50 8V32L41 22M50 32L60 22', 'none', 4, red),
  root: () =>
    place(leaf, 35, 22, 40, -57) +
    place(leaf, 63, 22, 38, 46) +
    draw('M6 41H95M50 36V92M50 50L27 64L13 83M30 63L34 86M50 58L71 69L84 85M70 69L83 55', 'none', 5, brown),
  bud: () => stalk + oval(49, 26, 14, 19, pink) + draw('M28 25L49 36L70 25Q51 70 28 25Z', green),
  thorns: () =>
    draw('M48 90V10H55V28L79 15L55 44V62L81 51L55 78V90Z M48 28L23 16L48 45M48 52L18 45L48 68', green),
  woodchips: () =>
    repeat(8, (i) =>
      place(
        box(14, 32, 72, 36, i % 2 ? tan : brown, 6),
        24 + (i % 3) * 24,
        22 + Math.floor(i / 3) * 27,
        41,
        53 * i,
      ),
    ),
  driftwood: () =>
    water(74) +
    water(87) +
    draw('M7 58L43 50L33 28L46 24L56 46L83 33L93 56L82 66L13 77Z', tan) +
    draw('M24 64L74 52', 'none', 4, brown),
  lava: () =>
    cone +
    draw('M38 21H62L79 67Q65 74 58 48Q56 92 44 86L43 52L26 66Z', red) +
    draw('M38 27L27 52M54 30L49 73M59 31L70 52', 'none', 5, gold),
  smokering: () =>
    oval(51, 39, 31, 20, white, gray) +
    oval(51, 39, 20, 11, sky, gray) +
    draw('M37 92Q20 65 48 71T68 61', 'none', 7, gray),
  crystal: () =>
    draw('M27 30L51 4L75 30V73L51 95L27 73Z', sky) +
    draw('M27 30L46 36L51 4L59 35L75 30L57 70L51 95L43 68L27 73M46 36L43 68L57 70L59 35Z', plum),
  rabbithole: () => oval(50, 73, 44, 18, green) + oval(50, 73, 32, 12, ink) + emoji('🐰', 50, 51, 60),
}
