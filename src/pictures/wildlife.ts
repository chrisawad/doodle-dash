import {
  ink,
  pink,
  red,
  orange,
  gold,
  green,
  blue,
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

const ears = (c: string) => draw('M16 44L17 8L42 32M58 32L83 8L85 44', c)
const roundEars = (c: string) => dot(26, 35, 13, c) + dot(74, 35, 13, c)
const head = (c: string) => oval(50, 55, 34, 33, c)
const nose = draw('M43 61H57L50 68Z', ink) + draw('M50 67Q47 77 39 71M50 67Q53 77 61 71')
const eyes = dot(35, 49, 4) + dot(65, 49, 4)
const face = head(tan) + eyes
const legs = draw('M29 65V88M43 67V81M62 60V87M74 59V81', 'none', 5)
const tail = draw('M57 60Q92 45 88 20Q74 5 74 23', 'none', 9)
const bars = repeat(5, (i) => draw('M' + (25 + 13 * i) + ' 23V78', 'none', 2, gray))
const wings = (c: string) => oval(45, 54, 31, 20, c) + oval(37, 57, 21, 11, c)
const bill = draw('M77 32L98 39L76 42Z', gold)
const birdfeet = draw('M42 65V84H53M52 67L71 87H82', 'none', 4, brown)
const mask =
  oval(35, 49, 11, 13, ink) + oval(65, 49, 11, 13, ink) + dot(36, 48, 3, white) + dot(64, 48, 3, white)
const paws = oval(38, 85, 10, 6, tan) + oval(62, 85, 10, 6, tan)
export const wildlife = {
  pug: () =>
    oval(17, 41, 11, 22, ink) +
    oval(83, 41, 11, 22, ink) +
    face +
    draw('M36 33Q50 26 64 33M38 39Q50 31 62 39') +
    oval(50, 67, 19, 14, '#614341') +
    dot(50, 62, 6) +
    oval(50, 76, 6, 9, pink),
  dachshund: () =>
    draw('M19 67L17 82M65 68V80M16 63L5 46', 'none', 6, brown) +
    box(10, 50, 75, 21, brown, 10) +
    box(64, 24, 30, 29, tan, 12) +
    oval(63, 44, 8, 22, brown) +
    dot(77, 34, 3) +
    dot(93, 42, 5),
  husky: () =>
    ears(gray) +
    head(gray) +
    draw('M17 53Q31 21 50 50Q68 21 83 53Q70 88 50 89Q23 84 17 53Z', white) +
    dot(35, 49, 6, blue) +
    dot(65, 49, 6, blue) +
    nose,
  chihuahua: () =>
    draw('M40 41Q7 -21 6 31Q10 66 40 41 M60 41Q93 -21 94 31Q93 66 60 41', tan) +
    oval(50, 57, 25, 27, tan) +
    eyes +
    nose,
  bulldog: () =>
    roundEars(brown) +
    box(13, 24, 74, 65, white, 17) +
    draw('M23 39L41 46M75 39L59 46', 'none', 5) +
    eyes +
    oval(36, 68, 17, 14, tan) +
    oval(64, 68, 17, 14, tan) +
    draw('M29 73L26 57L37 69 M70 73L74 57L62 69', white) +
    oval(50, 59, 11, 7, ink),
  petbed: () =>
    oval(50, 63, 44, 27, plum) +
    oval(50, 50, 43, 25, plum) +
    oval(50, 54, 32, 17, pink) +
    emoji('🐾', 50, 52, 24),
  catflap: () =>
    box(15, 5, 70, 90, tan) +
    dot(70, 34, 5) +
    box(27, 50, 46, 45, ink) +
    emoji('🐱', 51, 76, 38) +
    box(24, 46, 52, 10, brown),
  catlitter: () =>
    draw('M5 42H94L86 79H14Z', blue) +
    oval(50, 45, 43, 13, tan) +
    emoji('🐾', 49, 43, 25) +
    emoji('🐱', 78, 25, 32),
  calicocat: () =>
    ears(orange) +
    head(white) +
    draw('M16 48Q23 18 52 22Q48 48 16 48Z', orange) +
    draw('M84 51Q84 74 66 80Q48 62 84 51Z', ink) +
    eyes +
    nose +
    draw('M31 61L8 55M31 68L9 71M69 61L91 56M69 68L92 73'),
  rabbithutch: () =>
    box(9, 21, 82, 58, brown) +
    box(16, 30, 68, 42, tan) +
    emoji('🐰', 50, 51, 39) +
    bars +
    draw('M8 20L50 6L94 20Z', red) +
    draw('M18 80V91M80 80V91', 'none', 6, brown),
  budgie: () =>
    draw('M35 51L9 94L42 70Z', green) +
    oval(53, 54, 20, 32, blue) +
    dot(61, 28, 18, gold) +
    dot(66, 24, 4) +
    bill +
    oval(39, 51, 12, 21, green) +
    draw('M31 42L44 46M30 50L42 54M35 59L44 62'),
  redpanda: () =>
    ears(brown) +
    head('#db6135') +
    draw('M22 67Q27 43 50 55Q74 44 78 67Q50 97 22 67Z', white) +
    eyes +
    nose +
    draw('M27 42L37 38M64 38L74 42', 'none', 7, white),
  antelope: () =>
    draw('M43 39Q19 19 29 5M57 39Q84 19 71 5', 'none', 5) +
    draw('M40 51L8 26Q4 54 40 51M60 51L92 26Q97 54 60 51', tan) +
    draw('M25 43Q50 21 75 43L59 84Q50 91 41 84Z', tan) +
    eyes +
    oval(50, 78, 10, 6, ink),
  anteater: () =>
    legs +
    draw('M46 49Q14 17 5 71L37 56Z', gray) +
    oval(47, 53, 25, 18, gray) +
    draw('M53 36Q71 32 94 67L63 59Z', gray) +
    dot(66, 45, 3) +
    draw('M41 39L54 58L51 68L36 48Z', ink) +
    draw('M92 68L86 78', 'none', 3, red) +
    emoji('🐜', 87, 84, 16),
  armadillo: () =>
    legs +
    draw('M14 62Q41 -8 75 59L93 68L66 64Q6 71 7 80Z', tan) +
    draw('M17 62Q39 -10 71 59Z', brown) +
    draw('M35 33L30 60M45 30L44 61M54 34L59 60') +
    dot(76, 61, 3),
  meerkat: () =>
    draw('M56 81L90 89L59 73Z', brown) +
    oval(50, 62, 17, 30, tan) +
    place(roundEars(brown) + head(tan) + mask + nose, 50, 27, 57) +
    draw('M30 50L42 63M70 50L57 63', 'none', 5, brown) +
    paws,
  tapir: () =>
    legs +
    oval(42, 50, 33, 21, ink) +
    draw('M39 30Q61 26 69 41L63 64Q42 77 33 67Z', white) +
    dot(69, 25, 6) +
    draw('M63 42Q70 19 85 34L93 62L82 61L74 50Z', ink) +
    circle(77, 37, 3, white),
  lemur: () =>
    tail +
    draw('M73 55L68 45M84 47L77 38M91 36L82 31M92 23L83 22', 'none', 6, white) +
    oval(42, 69, 18, 22, gray) +
    place(ears(gray) + head(white) + mask + nose, 39, 31, 70) +
    place(paws, 42, 61, 81),
  baboon: () =>
    roundEars(tan) +
    head(brown) +
    oval(50, 63, 15, 26, pink) +
    eyes +
    oval(50, 75, 13, 9, red) +
    dot(45, 74, 2) +
    dot(55, 74, 2) +
    draw('M34 57L28 69M66 57L72 69', 'none', 5, blue),
  prayingmantis: () =>
    draw('M24 8L42 23M76 8L59 23M50 35V79', 'none', 5, green) +
    draw('M26 19H74L50 43Z', green) +
    dot(30, 23, 7, gold) +
    dot(70, 23, 7, gold) +
    draw('M48 49L22 64L12 29L25 46M52 49L78 64L88 29L75 46M50 68L29 75L21 93M50 68L75 75L79 93', 'none', 4),
  stickinsect: () =>
    draw('M26 88L70 15M63 27L54 9M67 22L89 19', 'none', 7, brown) +
    draw('M54 39L73 52L91 40M42 56L59 73L89 74M34 74L41 92M31 73L12 58L7 29M41 53L24 36L29 10M56 36L42 13'),
  blackwidow: () => emoji('🕷️', 50, 50, 86) + draw('M42 50H58L43 69H57Z', red, 0),
  roadrunner: () =>
    birdfeet +
    draw('M41 49L4 20L14 51L45 64M63 42L50 30L74 9L73 25L91 34Z', brown) +
    wings(tan) +
    dot(67, 35, 14, brown) +
    dot(71, 32, 4) +
    bill,
  kiwibird: () =>
    birdfeet +
    oval(38, 51, 29, 24, brown) +
    dot(62, 36, 16, brown) +
    dot(65, 32, 3) +
    draw('M73 36Q96 43 94 71L72 45Z', gold),
  vulture: () =>
    birdfeet +
    wings(ink) +
    draw('M58 63Q44 36 67 24L78 33Q62 43 72 64Z', pink) +
    oval(59, 54, 18, 8, white) +
    dot(67, 26, 13, pink) +
    dot(72, 23, 3) +
    draw('M77 25Q95 24 89 45L76 35Z', gold),
  seaurchin: () =>
    repeat(20, (i) => place(draw('M46 41L50 4L55 40Z', plum), 50, 50, 97, 18 * i)) +
    dot(50, 50, 26, '#5e4379') +
    repeat(7, (i) => place(dot(50, 32, 3, plum), 50, 50, 90, 52 * i)),
  horseshoecrab: () =>
    draw('M38 45L50 94L57 45Z', brown) +
    draw('M12 53Q2 5 51 6Q97 10 86 54L71 66L66 55L61 65L50 55L38 66L32 55L26 66Z', brown) +
    draw('M12 53Q50 36 86 54') +
    dot(31, 26, 4) +
    dot(69, 26, 4),
  sawfish: () =>
    draw('M8 37L29 47Q48 29 67 49Q49 71 29 57L8 73Z', blue) +
    draw('M46 41L43 27L58 43Z', blue) +
    box(62, 47, 34, 7, gray) +
    repeat(4, (i) => draw('M' + (68 + i * 8) + ' 43v15')) +
    dot(54, 48, 3),
  catfish: () => emoji('🐟', 54, 51, 74) + draw('M31 58L5 46M31 59L5 66M32 59Q4 86 34 90', 'none', 3),
  lionfish: () =>
    repeat(9, (i) => place(draw('M45 49L55 6L63 49Z', orange), 50, 50, 96, i * 40)) +
    oval(50, 50, 35, 21, white) +
    draw('M41 33L34 66M56 31L48 69M70 35L64 65', 'none', 7, red) +
    dot(26, 47, 4),
  anglerfish: () =>
    draw('M6 47Q34 17 74 51L94 38V78L73 64Q42 91 9 75L27 59Z', plum) +
    dot(31, 47, 5) +
    draw('M57 40Q42 -13 15 18') +
    dot(15, 18, 9, gold) +
    draw('M12 45L14 62L23 52M15 71L17 59L27 66', white),
  piranha: () =>
    draw('M11 55Q23 6 74 42L94 30V78L73 66Q21 105 11 55Z', red) +
    draw('M12 53H60Q48 85 15 65Z', white) +
    draw('M23 54L31 66L39 54L47 65L55 54M24 31L43 39', 'none', 3) +
    dot(33, 41, 4),
  seaanemone: () =>
    draw('M21 86L29 49H72L79 86Z', red) +
    repeat(8, (i) =>
      place(
        draw('M50 61Q63 43 52 30T53 9', 'none', 7, i % 2 ? orange : pink),
        25 + i * 7,
        47,
        73 + (i % 3) * 10,
        i * 11 - 37,
      ),
    ) +
    oval(50, 62, 24, 10, orange),
}
