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

const disc =
  dot(50, 50, 40) + circle(50, 50, 29, 'none', gray, 2) + dot(50, 50, 16, red) + dot(50, 50, 4, white)
const cloth = draw('M32 11L10 27L20 53L28 48V89H74V48L81 53L92 27L69 11Z', blue)
const crown = draw('M19 66L27 27Q51 10 73 27L81 66Z', tan)
const shoe = (c: string) =>
  draw('M15 25H47L61 53L84 60Q93 63 87 77H14Z', c) +
  box(11, 73, 79, 10, white) +
  draw('M37 41L52 34M44 51L57 44M50 61L65 53', 'none', 4, white)
const strings = repeat(5, (i) => draw('M' + (32 + i * 9) + ' 26V72', 'none', 2))
const bow = draw('M26 87L85 25', 'none', 4, brown)
const top = draw('M12 36Q50 7 88 36V63H12Z', blue)
const laces = draw('M29 44H71M37 56H62M43 69H54', 'none', 5, white)
const curls = repeat(5, (i) =>
  place(
    box(35, 36, 30, 28, pink) + oval(35, 50, 7, 14, plum),
    50 + 35 * Math.sin((i - 2) * 0.72),
    53 - 32 * Math.cos((i - 2) * 0.72),
    86,
    i * 25 - 50,
  ),
)
const pin = draw('M15 68L64 19C84 2 98 25 76 42L22 86', 'none', 6)
const pad = (x: number, y: number) => box(x, y, 28, 47, blue, 11) + box(x + 4, y + 9, 20, 27, gray, 8)
export const showtime = {
  grandpiano: () =>
    draw('M22 54V89M67 54V89M85 42V73M21 54L11 9L83 24L65 47Z', ink) +
    box(12, 39, 76, 23, ink) +
    box(12, 51, 58, 15, white) +
    repeat(6, (i) => box(15 + i * 9, 52, 4, 7, ink, 0)),
  organpipes: () =>
    repeat(7, (i) => box(9 + i * 12, 7 + Math.abs(3 - i) * 12, 11, 78 - Math.abs(3 - i) * 12, gray, 3)) +
    box(8, 70, 84, 18, brown) +
    box(17, 72, 66, 9, white) +
    repeat(7, (i) => draw('M' + (19 + 10 * i) + ' 73v5')),
  harp: () =>
    draw('M18 13Q56 38 75 12L84 20L67 87H28Z', gold) +
    draw('M29 29Q55 44 72 22L58 76H34Z', white) +
    place(strings, 48, 54, 82),
  ukulele: () =>
    place(
      draw('M43 45C23 41 21 54 29 64C3 92 84 104 70 65C81 46 63 43 56 45Z', tan) +
        box(45, 9, 10, 51, brown) +
        box(41, 6, 18, 14, brown) +
        dot(50, 61, 8) +
        draw('M36 75H61', 'none', 6),
      50,
      50,
      104,
      41,
    ),
  bongodrums: () =>
    repeat(2, (i) =>
      place(
        draw('M18 22H82L68 78H32Z', i ? red : orange) +
          oval(50, 24, 32, 14, tan) +
          box(31, 72, 39, 12, brown),
        i ? 70 : 29,
        50,
        67,
        i ? 14 : -14,
      ),
    ),
  triangleinstrument: () =>
    draw('M70 78H9L50 12L89 78', 'none', 7, gray) +
    draw('M28 42L86 91', 'none', 6, brown) +
    draw('M50 10V3M73 39L84 29M82 49H95'),
  trombone: () =>
    draw('M16 41H64L85 22V58L64 46H29Q11 47 17 68Q27 81 67 65L68 56H36V61H67', 'none', 6, orange) +
    draw('M43 43V73M10 42H18', 'none', 5, brown),
  clarinet: () =>
    place(
      draw('M46 9H54L60 75L71 89H29L40 73Z', ink) +
        repeat(6, (i) => circle(50, 22 + 9 * i, 3, white)) +
        box(31, 83, 38, 7, gray),
      50,
      50,
      108,
      36,
    ),
  bagpipes: () =>
    draw('M32 50L15 12M48 44L35 8M65 46L56 16M44 57L77 33', 'none', 7, brown) +
    oval(50, 61, 33, 23, red) +
    draw('M35 45V81M53 40L54 83M68 43V78M19 56L80 54M21 68H79', 'none', 3, gold),
  panflute: () =>
    repeat(6, (i) => box(12 + i * 13, 14, 12, 77 - i * 9, i % 2 ? tan : gold, 5)) + box(8, 30, 84, 11, brown),
  frenchhorn: () =>
    circle(49, 58, 28, 'none', ink, 12) +
    circle(49, 58, 28, 'none', gold, 7) +
    draw('M22 60L7 22L36 10L39 32Z', gold) +
    draw('M45 68L81 20M67 21L88 28', 'none', 6, orange) +
    dot(50, 57, 9, gold),
  cello: () =>
    draw('M49 4V94', 'none', 5) +
    draw('M35 54C11 24 81 19 60 54C94 100 2 100 35 54Z', brown) +
    draw('M45 6H51V56H45Z', ink) +
    bow +
    draw('M39 71H54', 'none', 6, tan),
  recordplayer: () =>
    box(5, 16, 90, 67, brown) +
    place(disc, 42, 49, 74) +
    draw('M83 29L72 57L55 60', 'none', 5, gray) +
    dot(83, 26, 6, gray),
  vinylrecord: () => disc,
  discoball: () =>
    draw('M50 2V23', 'none', 4) +
    dot(50, 55, 34, sky) +
    oval(50, 55, 17, 34, 'none', blue) +
    oval(50, 55, 34, 16, 'none', blue) +
    draw('M16 55H84M50 21V89', 'none', 3, blue) +
    emoji('✨', 79, 27, 35) +
    emoji('✨', 15, 68, 23),
  movieglasses: () =>
    draw('M9 38L17 13L36 28M91 38L83 13L64 28', 'none', 7, gray) +
    box(4, 31, 92, 41, white) +
    box(10, 38, 32, 27, red) +
    box(57, 38, 32, 27, blue),
  redcarpet: () =>
    draw('M7 91L38 10H62L93 91Z', red) +
    draw('M14 49Q24 54 27 14M86 49Q77 54 72 14', 'none', 4, brown) +
    [13, 27, 73, 87].map((x, i) => dot(x, i % 3 ? 16 : 51, 6, gold)).join(''),
  bowlerhat: () =>
    draw('M15 65Q15 18 50 18Q85 18 85 65Z', ink) + box(17, 50, 66, 13, red) + oval(50, 65, 45, 9, ink),
  buckethat: () => crown + draw('M20 54H81L92 78Q46 84 7 78Z', green) + draw('M28 36H73', 'none', 5, green),
  jesterhat: () =>
    draw('M25 73L6 30L36 42L48 11L64 42L94 27L73 76Z', plum) +
    box(21, 65, 58, 17, red) +
    dot(9, 27, 7, gold) +
    dot(48, 12, 7, gold) +
    dot(91, 26, 7, gold),
  sombrero: () =>
    oval(50, 63, 45, 17, tan) +
    draw('M22 58Q35 11 49 11Q72 13 75 58Z', tan) +
    draw('M27 49L39 40L48 50L60 39L72 50', 'none', 6, red) +
    draw('M11 63Q44 85 90 63', 'none', 5, green),
  weddingveil: () =>
    draw('M10 86L29 22Q51 -3 73 25L93 92L59 79L29 92Z', sky) +
    emoji('👩', 50, 55, 48) +
    repeat(5, (i) => emoji('🌼', 27 + 11 * i, 28, 17)),
  ballettutu: () =>
    draw('M32 15L49 21L69 15L62 49L96 74Q89 83 77 80Q68 95 49 86Q28 94 22 78Q10 83 5 74L38 49Z', pink) +
    draw('M37 49H64M35 53L23 76M46 53L43 80M55 52L68 79', 'none', 4, white),
  sheriffbadge: () =>
    draw('M50 10L62 32L89 27L75 51L90 78L62 72L51 94L37 71L10 78L26 50L11 26L38 32Z', gold) +
    dot(50, 51, 18, orange) +
    emoji('⭐', 50, 51, 22),
  suspenders: () =>
    draw('M18 9L35 87M82 9L66 87M19 21L68 63M80 20L31 65', 'none', 7, red) +
    box(21, 78, 58, 12, brown) +
    box(41, 75, 18, 16, gold),
  puffycoat: () =>
    cloth +
    repeat(4, (i) => draw('M28 ' + (38 + 13 * i) + 'q12 4 22 0q11 4 22 0')) +
    draw('M50 16V88', 'none', 5, white) +
    box(32, 10, 37, 15, blue, 6),
  hightopsneakers: () => shoe(red) + dot(27, 57, 8, white),
  kneepads: () => pad(12, 25) + pad(59, 25),
  shinguards: () =>
    repeat(2, (i) =>
      place(draw('M23 22Q46 2 77 21L68 82L50 93L31 82Z', mint) + laces, 28 + i * 44, 48, 81, i ? -8 : 8),
    ),
  sleepingcap: () =>
    top +
    draw('M14 36Q54 -2 86 37L91 62L68 48Z', blue) +
    box(9, 58, 70, 19, white, 6) +
    dot(87, 66, 10, white) +
    emoji('⭐', 37, 42, 24),
  hairclip: () => pin + draw('M16 77Q25 31 76 29', 'none', 7, pink) + emoji('🌸', 48, 47, 32),
  bobbypin: () => pin + draw('M16 68L24 66L27 54L38 52L41 40L54 36', 'none', 5),
  hairrollers: () => emoji('👩', 50, 57, 65) + curls,
  hairspray: () =>
    box(26, 31, 41, 61, plum, 9) +
    box(34, 17, 25, 14, gray) +
    box(39, 7, 18, 10, ink) +
    draw('M65 15L90 9M65 20L90 25M65 24L83 37', 'none', 4, blue) +
    emoji('✨', 46, 58, 28),
  lipbalm: () =>
    box(28, 37, 25, 55, mint) +
    box(32, 14, 17, 23, tan, 8) +
    box(63, 51, 23, 41, pink, 6) +
    emoji('👄', 40, 65, 18),
  heartlocket: () =>
    draw('M13 6Q25 49 50 51Q75 49 87 6', 'none', 5, orange) +
    draw('M50 89C-8 52 37 37 50 55C68 34 105 58 50 89Z', gold) +
    dot(50, 65, 6, red),
  fannypack: () =>
    box(6, 28, 88, 24, ink) + box(18, 32, 64, 45, blue, 16) + draw('M22 49H78') + box(55, 47, 8, 13, gold),
  shoerack: () =>
    draw('M11 12V86M90 12V86M11 46H90M11 79H90', 'none', 6, brown) +
    repeat(4, (i) => place(shoe(i < 2 ? red : blue), 29 + (i % 2) * 39, i < 2 ? 29 : 62, 47)),
  clotheshanger: () => draw('M37 22Q39 5 55 10Q73 15 50 35V45L6 73H94L50 45', 'none', 6, brown),
  backwardcap: () =>
    draw('M10 62Q10 16 44 16Q76 16 76 62H91L81 71H9Z', red) +
    draw('M21 61Q31 31 42 61Z', white) +
    draw('M41 15Q61 24 58 67'),
}
