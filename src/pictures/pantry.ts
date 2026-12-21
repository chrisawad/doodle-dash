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

const segments = (c: string, flesh: string) =>
  dot(50, 50, 42, c) +
  dot(50, 50, 34, flesh) +
  repeat(8, (i) => place(draw('M50 16V50', 'none', 3, white), 50, 50, 100, i * 45))
const leaf = draw('M49 24Q55 1 81 10Q71 28 49 24Z', green)
const berry = (color: string) =>
  repeat(4, (i) => dot(23 + i * 18, 36, 11, color)) +
  repeat(3, (i) => dot(32 + i * 18, 53, 11, color)) +
  dot(40, 70, 11, color) +
  dot(58, 70, 11, color) +
  dot(49, 81, 10, color) +
  leaf
const slice =
  draw('M8 30Q50 48 92 30Q80 93 50 83Q20 86 8 30Z', red) + draw('M9 30Q50 21 91 30Q50 99 9 30Z', '#fff5cc')
const stalks = draw('M50 61L24 22M50 58V9M51 58L73 20', 'none', 6, green)
const pod = draw('M7 37Q42 48 93 20Q93 66 47 75Q13 82 7 37Z', green)
const sprout = (c: string) =>
  stalks + draw('M50 92C52 70 10 78 18 46Q25 28 50 37Q83 26 82 52Q79 78 58 77Z', c)
const chips =
  draw('M18 8H82L77 46L85 92H15L21 45Z', red) +
  draw('M20 16H80M19 84H81') +
  oval(50, 51, 25, 20, white) +
  oval(45, 47, 12, 8, gold) +
  oval(54, 55, 12, 8, gold)
const podSeed = (i: number) => dot(26 + i * 15, 52 - i * i * 1.7, 8, mint)
const crock = draw('M13 40H87Q84 87 50 88Q16 86 13 40Z', blue) + oval(50, 40, 37, 13, white)
const nut = (fill: string) => draw('M45 15Q79 5 82 46Q84 70 54 88Q18 88 17 54Q10 19 45 15Z', fill)
const bowl = (fill: string) => crock + oval(50, 42, 32, 10, fill, fill)
const bowlDots = (i: number) =>
  dot(25 + (i % 5) * 11, 36 + Math.floor(i / 5) * 9 + (i % 2) * 2, 4, [gold, orange, tan][i % 3])
const chip = (i: number) =>
  place(
    draw('M19 24L81 30L50 75Z', gold) + dot(42, 41, 2) + dot(59, 44, 2) + dot(50, 54, 2),
    30 + (i % 3) * 21,
    30 + Math.floor(i / 3) * 32,
    74,
    i * 73,
  )
const bean = (fill: string) => draw('M23 67Q27 35 48 25C81 5 99 55 73 60Q51 59 46 78Q23 89 23 67Z', fill)
const toast = draw('M21 85V49C-3 42 10 15 50 15Q97 14 89 42L80 49V85Z', tan)
const sauce = (c: string) =>
  draw('M40 26H60L61 38Q73 42 73 54V91H27V54Q27 42 39 38Z', c) +
  box(37, 20, 26, 11, white) +
  draw('M46 20L50 5L54 20Z', c)
const dotGrid = (fill: string) =>
  repeat(9, (i) => circle(33 + (i % 3) * 17, 34 + Math.floor(i / 3) * 16, 3, fill))
const onStick = draw('M50 55V92', 'none', 8, brown)
const sweet = (i: number) =>
  place(
    bean([mint, pink, gold, orange, red][i % 5]),
    22 + (i % 3) * 26,
    [29, 54, 23, 70, 78, 74][i],
    40,
    i * 65,
  )
const crumbs = repeat(7, (i) => dot(12 + ((i * 13) % 77), 70 + (i % 3) * 8, 3 + (i % 2), brown))
const wafer = box(14, 13, 72, 74, gold, 9) + dotGrid(brown)
const marsh = box(21, 21, 58, 61, white, 13) + oval(50, 27, 28, 10, sky)
const can =
  box(25, 12, 50, 76, red, 10) +
  oval(50, 14, 22, 6, gray) +
  oval(55, 14, 9, 3, ink) +
  draw('M26 40Q54 68 74 34V47Q52 78 26 51Z', white)
const puff = (c: string) =>
  repeat(6, (i) => place(dot(50, 29, 20, c), 50, 50, 91, i * 60)) + circle(50, 50, 28, c)
export const pantry = {
  applecore: () =>
    draw('M50 31L46 7', 'none', 5, brown) +
    leaf +
    draw('M16 20Q49 11 84 20Q46 46 80 78Q61 97 49 86Q31 95 17 79Q55 48 16 20Z', '#fef3c9') +
    draw(
      'M16 20Q24 9 49 18Q79 9 84 20L77 29L62 24L49 29L32 23L24 27ZM17 79L29 73L40 78L54 72L65 77L76 73L80 78Q61 97 49 86Q31 95 17 79Z',
      red,
    ) +
    dot(48, 49, 3) +
    dot(55, 58, 3),
  appleslice: () => slice + dot(44, 40, 3) + dot(56, 40, 3),
  grapefruit: () => segments(gold, pink),
  orangeslice: () => segments(orange, orange),
  lemonslice: () => segments(gold, gold),
  plum: () => oval(49, 56, 32, 37, plum) + draw('M56 22Q37 48 53 88M56 22L53 6') + leaf,
  jar: () => box(23, 18, 54, 71, sky, 12) + box(22, 12, 56, 14, red) + draw('M31 37V67', 'none', 5, white),
  raspberry: () => berry(red),
  pumpkin: () =>
    draw('M46 32L39 10L52 8L56 28Z', green) +
    repeat(3, (i) => oval(32 + 18 * i, 55, 22, 31 + (i % 2) * 3, orange)),
  pickle: () =>
    place(
      box(32, 8, 36, 84, green, 18) + repeat(7, (i) => dot(39 + (i % 2) * 17, 21 + i * 9, 2)),
      50,
      50,
      99,
      35,
    ),
  celery: () =>
    draw('M22 24L37 85H60L77 24M50 20V85', 'none', 9, green) +
    repeat(3, (i) => place(puff(mint), 20 + 30 * i, i === 1 ? 16 : 26, 34)),
  asparagus: () =>
    repeat(3, (i) =>
      place(
        draw('M50 19V88', 'none', 9, green) +
          draw('M42 38L44 21L50 5L57 20L58 38Z', green) +
          draw('M44 24L55 31M45 19L56 24'),
        27 + 22 * i,
        53,
        92,
        i * 17 - 16,
      ),
    ),
  spinach: () =>
    stalks +
    repeat(3, (i) =>
      place(
        oval(50, 39, 23, 32, green) + draw('M50 30V92M50 45L34 33M50 54L66 45'),
        32 + i * 18,
        i % 2 === 0 ? 59 : 48,
        78,
        i * 41 - 41,
      ),
    ),
  beet: () => sprout('#b63069'),
  radish: () => sprout(red) + draw('M20 59H81Q76 76 58 77L50 92Q52 70 20 59Z', white),
  greenbeans: () =>
    repeat(3, (i) =>
      place(draw('M10 38Q39 59 89 29Q51 82 10 38Z', green), 50, 24 + 26 * i, 96, i % 2 ? 10 : -6),
    ),
  cabbage: () =>
    dot(50, 51, 38, green) +
    draw('M10 41Q46 47 66 84Q13 93 10 41Z', mint) +
    draw('M89 34Q53 39 38 86Q94 82 89 34Z', green) +
    draw('M42 45L35 23M54 40L62 26M78 51L58 71'),
  cauliflower: () =>
    place(puff(white), 50, 43, 97) + draw('M50 92Q18 88 9 49Q39 50 50 76Q70 50 91 54Q82 93 50 92Z', green),
  chips: () => chips,
  almond: () =>
    draw('M27 90C5 54 49 11 69 8C89 42 77 97 27 90Z', brown) +
    draw('M33 74L61 25M49 75L62 49', 'none', 4, tan),
  walnut: () =>
    nut(tan) + draw('M45 15L51 24L46 44L58 60L54 88M35 27Q17 37 36 48L27 59L40 72M61 32Q72 29 67 54'),
  corndog: () =>
    place(
      onStick + box(30, 6, 40, 65, orange, 20) + draw('M37 22H62L38 33L62 40L38 50L62 56', 'none', 5, gold),
      50,
      50,
      95,
      24,
    ),
  peasinapod: () => pod + repeat(4, podSeed),
  cereal: () => crock + draw('M63 39L89 11', 'none', 6, gray) + repeat(10, bowlDots),
  hardboiledegg: () => draw('M50 8C24 8 0 88 50 92C100 88 76 8 50 8Z', white) + dot(50, 56, 21, gold),
  friedegg: () =>
    draw('M5 51Q12 20 41 24Q70 3 84 34Q105 55 80 79Q57 96 34 79C11 90 8 69 5 51Z', white) +
    dot(53, 52, 20, gold),
  eggcarton: () =>
    box(10, 10, 80, 45, tan, 6) +
    repeat(6, (i) => oval(24 + (i % 3) * 26, i < 3 ? 44 : 61, 12, 15, white)) +
    draw('M7 64H93L83 83H18Z', tan),
  sausage: () =>
    draw('M14 67Q56 77 78 28', 'none', 26) +
    draw('M14 67Q56 77 78 28', 'none', 20, brown) +
    draw('M26 59L27 72M44 55L48 66M58 45L67 54'),
  chickennuggets: () =>
    oval(50, 58, 45, 34, white) +
    repeat(5, (i) => place(bean(orange), 22 + (i % 3) * 25, i < 3 ? 43 : 65, 42, i * 51)),
  breadroll: () => oval(50, 54, 43, 28, tan) + draw('M42 28L27 49M62 29L47 50M80 34L65 55', 'none', 5, brown),
  breadslice: () => toast + place(toast.replace(tan, '#ffedcb'), 50, 51, 82),
  cheesestick: () =>
    place(box(36, 6, 28, 85, gold, 7) + draw('M50 52Q80 44 75 20L65 16Q66 38 50 42Z', gold), 46, 50, 94, 25),
  pepperoni: () =>
    dot(50, 50, 40, red) + dotGrid(tan) + draw('M24 44L28 50M43 23H51M54 81L61 76', 'none', 6, tan),
  fishsticks: () =>
    oval(50, 51, 45, 36, white) +
    repeat(3, (i) => place(box(16, 36, 68, 28, orange, 7), 32 + i * 17, 47, 70, 77)) +
    emoji('🐟', 72, 75, 29),
  beans: () =>
    repeat(6, (i) => place(bean(i % 2 ? red : brown), 20 + (i % 3) * 28, i < 3 ? 28 : 64, 51, i * 59)),
  macaroni: () =>
    repeat(5, (i) =>
      place(
        draw('M12 76Q12 16 88 16V45Q44 43 45 76Z', gold, 6),
        23 + (i % 3) * 25,
        i < 3 ? 30 : 69,
        43,
        i * 70,
      ),
    ),
  ketchup: () => sauce(red) + emoji('🍅', 50, 65, 34),
  mustard: () => sauce(gold) + box(34, 58, 32, 14, red),
  nachos: () => repeat(6, chip) + draw('M18 44Q31 64 45 46T86 58', 'none', 7, orange),
  tortilla: () =>
    dot(50, 50, 40, '#ffedcb') + repeat(9, (i) => circle(21 + ((i * 17) % 56), 24 + ((i * 22) % 48), 4, tan)),
  cheesedip: () => bowl(gold) + draw('M31 14L71 8L54 46Z', orange),
  cracker: () => wafer,
  lunchbox: () =>
    box(33, 12, 34, 22, white, 7) +
    box(11, 29, 78, 54, blue, 8) +
    draw('M12 51H88') +
    box(46, 44, 9, 14, gold) +
    emoji('🍎', 28, 64, 26),
  candycorn: () =>
    draw('M12 83L47 12Q50 6 54 12L88 83Z', white) +
    draw('M35 36H65L88 83H12Z', orange) +
    draw('M22 63H78L88 83H12Z', gold),
  cottonball: () => puff(white) + draw('M25 61Q23 77 46 75M43 53Q55 58 60 46', 'none', 4, sky),
  gummybear: () =>
    oval(50, 62, 20, 24, red) +
    repeat(
      2,
      (i) => dot(32 + i * 36, 19, 9, red) + oval(28 + 44 * i, 57, 8, 13, red) + dot(35 + i * 30, 81, 11, red),
    ) +
    dot(50, 32, 21, red) +
    dot(42, 29, 3) +
    dot(58, 29, 3) +
    dot(50, 39, 4),
  jellybeans: () => repeat(6, sweet),
  sugarcube: () =>
    draw('M15 29L52 11L86 29V70L49 89L15 70Z', white) +
    draw('M15 29L49 47L86 29M49 47V89') +
    dot(37, 56, 2) +
    dot(25, 61, 2) +
    dot(29, 51, 2),
  gumdrop: () => draw('M15 76Q17 18 50 18T85 76Q50 90 15 76Z', plum) + dotGrid(white),
  jellyroll: () =>
    draw('M31 31L62 15C92 9 105 67 77 71L44 85Z', tan) +
    oval(36, 58, 29, 28, '#fff6de') +
    draw('M36 84C-5 75 21 21 49 46C69 72 21 83 32 54L41 60', 'none', 5, red),
  peppermint: () =>
    dot(50, 50, 39, white) +
    repeat(6, (i) => place(draw('M50 50Q80 38 85 33L89 49Q71 65 50 50Z', red, 1, red), 50, 50, 100, i * 60)),
  licorice: () =>
    place(
      box(26, 8, 49, 83, red, 7) + repeat(4, (i) => draw('M26 ' + (28 + 16 * i) + 'l49 -13', 'none', 5)),
      50,
      50,
      99,
      27,
    ),
  icecreamscoop: () =>
    place(box(44, 50, 12, 43, red) + dot(50, 33, 24, gray) + dot(50, 24, 21, pink), 50, 51, 95, -30),
  snowcone: () =>
    draw('M16 40L50 94L84 40Z', sky) +
    draw('M10 40C5 0 95 0 90 40Z', pink) +
    draw('M19 43H81L73 55H27Z', blue),
  sprinkles: () =>
    repeat(18, (i) =>
      draw(
        'M' + (9 + ((i * 43) % 77)) + ' ' + (14 + ((i * 29) % 73)) + 'l9 ' + (i % 2 ? 5 : -6),
        'none',
        5,
        [red, green, blue, pink, plum, gold][i % 6],
      ),
    ),
  marshmallow: () => marsh,
  smore: () =>
    box(11, 68, 78, 14, tan) +
    box(16, 52, 68, 16, brown) +
    box(20, 30, 60, 25, white, 12) +
    box(11, 17, 78, 14, tan),
  whippedcream: () =>
    draw('M12 78Q0 60 25 55Q10 44 39 32Q50 28 46 8Q72 15 68 35Q87 40 78 54Q104 69 83 81Z', white) +
    draw('M25 55Q52 61 78 54M39 32L68 35'),
  brownie: () =>
    draw('M9 37L57 19L92 34V68L44 85L9 71Z', brown) +
    draw('M9 37L44 52V85M44 52L92 34') +
    dot(41, 34, 4) +
    dot(57, 41, 4) +
    dot(61, 29, 3),
  cookiecrumbs: () => emoji('🍪', 48, 36, 54) + crumbs,
  gumballmachine: () =>
    draw('M26 49H74L84 90H16Z', red) +
    dot(50, 36, 29, sky) +
    repeat(8, (i) => place(dot(50, 31, 8, [green, gold, red, plum][i % 4]), 50, 36, 93, i * 45)) +
    dot(51, 36, 10, pink) +
    box(37, 69, 26, 13, gray),
  sodacan: () => can,
  teabag: () =>
    draw('M14 41L24 27H49L59 41V85H14Z', tan) +
    box(20, 57, 33, 22, brown) +
    draw('M36 30C32 0 80 5 80 40') +
    box(69, 38, 23, 27, green),
  milkcarton: () =>
    draw('M24 11H66L79 34V91H14V34Z', white) +
    draw('M14 34H79V76H14Z', blue) +
    draw('M24 11H66V20H24Z', blue) +
    emoji('🐄', 47, 55, 33),
  coffeebeans: () =>
    repeat(3, (i) =>
      place(
        oval(50, 50, 24, 37, brown) + draw('M51 13C29 44 72 53 51 87'),
        [27, 65, 50][i],
        [35, 29, 68][i],
        67,
        [-30, 40, 66][i],
      ),
    ),
  watercooler: () =>
    box(27, 44, 46, 47, white) +
    box(29, 7, 42, 38, blue, 11) +
    box(33, 56, 34, 28, gray) +
    box(37, 51, 9, 8, red) +
    box(54, 51, 9, 8, blue) +
    emoji('💧', 57, 71, 17),
}
