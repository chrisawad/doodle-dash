import {
  red,
  orange,
  gold,
  green,
  mint,
  blue,
  sky,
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
  tire,
} from './tiles.ts'
import { emoji } from './shapes.ts'

const bars = repeat(6, (i) => draw('M' + (22 + i * 11) + ' 32v36', 'none', 4))
const kettle =
  draw('M10 38H90Q83 81 46 74Q15 73 10 38Z', red) + draw('M32 72L22 93M68 72L78 93M26 83H74', 'none', 5)
const foam = repeat(3, (i) => draw('M' + (28 + i * 22) + ' 55q-10 -13 0 -23t0 -22', 'none', 5, '#7f94ad'))
const roll = draw(
  'M22 50Q25 17 58 24Q91 29 75 58Q65 80 41 67Q22 50 43 40Q64 31 62 52Q59 59 48 55',
  'none',
  6,
  brown,
)
const tunnel =
  draw('M18 27Q6 57 27 84L65 83Q80 60 70 23Z', sky) + draw('M68 38C100 21 99 78 72 71', 'none', 6)
const rings = (a: string, b: string) => dot(50, 50, 39, a) + dot(50, 50, 15, b)
const fruit = (fill: string) =>
  draw('M52 24C42 37 16 33 17 63C17 97 84 97 83 63C84 34 61 41 52 24Z', fill) +
  draw('M52 24L43 9M52 24Q62 4 77 14Q65 26 52 24Z', green)
const seed = (x: number, y: number) => oval(x, y, 3, 7, tan)
const butter = box(32, 36, 36, 19, gold)
const drizzle = draw('M14 48Q44 27 67 49T86 42M18 62Q38 47 56 60T82 59', 'none', 4, white)
export const kitchen = {
  barbecue: () => kettle + emoji('🔥', 52, 25, 40) + tire(21, 87, 9),
  icetray: () =>
    box(5, 23, 90, 54, blue, 9) +
    repeat(8, (i) => box(10 + (i % 4) * 21, 29 + Math.floor(i / 4) * 22, 17, 19, sky, 4)),
  papertowel: () =>
    box(14, 12, 49, 74, white) +
    oval(39, 13, 25, 8, white) +
    oval(39, 13, 11, 4, tan) +
    draw('M43 24Q57 34 87 23V86Q54 96 43 86Z', white) +
    draw('M67 30V39M67 46V55M67 62V71M67 78V87', 'none', 2, gray),
  pitcher: () => tunnel + draw('M20 48Q35 39 70 51L64 81H30Z', orange) + draw('M8 18H71L69 30L24 32Z', blue),
  glass: () =>
    draw('M17 13H83L72 90H29Z', white) +
    draw('M23 42Q33 37 54 43Q68 47 77 42L70 87H31Z', sky) +
    oval(50, 13, 33, 7, white) +
    draw('M34 28L41 74', 'none', 5, white),
  thermos: () =>
    box(25, 19, 50, 73, red, 12) +
    box(24, 6, 52, 23, gray, 8) +
    box(25, 67, 50, 13, gray) +
    draw('M77 39Q93 37 89 53Q89 68 75 67', 'none', 6),
  colander: () =>
    draw('M20 43Q0 28 6 51L23 64 M80 43Q100 28 94 51L77 64', 'none', 5) +
    box(32, 70, 36, 10, gray) +
    draw('M12 31H88Q85 78 50 76Q15 75 12 31Z', gray) +
    oval(50, 30, 38, 10, white) +
    repeat(9, (i) => dot((i < 5 ? 25 : 32) + (i % 5) * 12, i < 5 ? 49 : 61, 3)),
  canopener: () =>
    place(
      box(16, 24, 16, 65, red, 7) +
        box(35, 26, 16, 60, red, 7) +
        box(14, 12, 46, 19, gray) +
        dot(51, 31, 12, gray) +
        draw('M22 13V7M9 7H36', 'none', 7),
      51,
      55,
      109,
      36,
    ) + emoji('🥫', 76, 68, 38),
  honeydipper: () =>
    place(
      draw('M50 95V25', 'none', 8, brown) + repeat(4, (i) => box(27, 9 + 11 * i, 46, 10, gold, 4)),
      49,
      50,
      110,
      43,
    ) + draw('M83 44C83 64 67 73 66 56L68 35Z', gold),
  cinnamonroll: () => oval(50, 55, 42, 32, brown) + oval(50, 46, 42, 32, tan) + roll + drizzle,
  pineapplering: () =>
    rings(gold, white) +
    repeat(12, (i) => place(draw('M50 34L50 14', 'none', 3, orange), 50, 50, 95, i * 30)),
  grill: () =>
    box(9, 25, 82, 50, gray, 10) + bars + place(emoji('🥩'), 41, 49, 48, 45) + emoji('🌽', 74, 54, 32),
  onionring: () => rings(orange, white) + repeat(10, (i) => place(dot(50, 23, 3, tan), 50, 50, 100, i * 36)),
  kabob: () =>
    place(
      draw('M50 3V97', 'none', 5, brown) +
        [red, green, brown, orange, red].map((c, i) => box(36, 10 + 15 * i, 28, 16, c, 5)).join(''),
      50,
      50,
      110,
      45,
    ),
  bottlecap: () =>
    repeat(14, (i) => place(box(43, 7, 14, 20, red), 50, 50, 97, (360 / 14) * i)) +
    dot(50, 50, 33, red) +
    dot(50, 50, 25, white) +
    emoji('⭐', 50, 50, 31),
  steam: () => foam + draw('M10 66H90Q51 109 10 66Z', blue),
  cheesewheel: () =>
    draw('M9 38H91V64A41 23 0 1 1 9 64Z', orange) +
    oval(50, 37, 41, 23, gold) +
    draw('M50 37L79 53V77L50 62Z', tan) +
    dot(27, 68, 5, brown) +
    dot(42, 30, 5, orange) +
    dot(68, 31, 3),
  leek: () =>
    place(
      draw('M42 88V48L24 21L32 16L43 28L44 6H56L57 29L73 15L78 25L58 49V88Z', green) +
        box(41, 48, 18, 40, white, 6) +
        draw('M42 93L46 87M50 94V88M55 88L59 93'),
      50,
      50,
      109,
      33,
    ),
  garlicclove: () =>
    draw('M68 12Q45 28 20 57C-1 90 64 98 76 67Q83 45 68 12Z', '#fff6cb') +
    draw('M60 30Q40 72 29 73', 'none', 4, tan),
  squash: () =>
    fruit(orange) +
    draw('M51 29Q14 70 45 87M54 32Q80 74 57 87', 'none', 4, brown) +
    draw('M48 29V11', 'none', 7, brown),
  zucchini: () =>
    place(
      draw('M34 15Q47 8 61 15L70 79C70 98 31 96 32 82Z', '#478c50') +
        draw('M43 24L44 80M55 23L60 79', 'none', 3, mint) +
        box(40, 4, 13, 15, green),
      50,
      50,
      109,
      41,
    ),
  walnutshell: () =>
    draw(
      'M48 9C-5 26 5 87 46 91L52 82L45 65L54 49L45 32L55 18Z M59 16L53 29L64 48L55 68L61 84Q114 51 59 16Z',
      tan,
    ) + draw('M31 34L24 49L33 69M71 33L77 48L69 64', 'none', 4, brown),
  biscuit: () =>
    oval(50, 64, 38, 18, brown) +
    box(12, 38, 76, 27, tan, 6) +
    oval(50, 37, 38, 20, '#ffe298') +
    draw('M15 61L32 57L47 62L61 58L86 60', 'none', 3, brown) +
    place(butter, 50, 35, 68, -12),
  ribboncandy: () =>
    draw('M12 26C14 8 81 9 82 28S18 38 18 52S88 57 86 75Q85 88 16 84', 'none', 17, red) +
    draw('M12 26C14 8 81 9 82 28S18 38 18 52S88 57 86 75Q85 88 16 84', 'none', 6, white),
  starfruit: () =>
    draw('M50 6L62 35L95 37L70 60L77 92L50 73L21 92L28 59L6 37L37 35Z', gold, 4, green) +
    seed(43, 48) +
    seed(56, 49) +
    seed(49, 61),
}
