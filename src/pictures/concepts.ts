import {
  ink,
  red,
  orange,
  gold,
  green,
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
  water,
  tire,
} from './tiles.ts'
import { emoji, circle, rect } from './shapes.ts'

const posture = (x: number, y: number, p: string) => draw(p, 'none', 6) + dot(x, y, 10, tan)
const horizontal = draw('M6 53H94', 'none', 5)
const column = draw('M50 6V94', 'none', 5, blue)
const rock = draw('M12 75L17 23L72 15L87 72Z', tan)
const floor = draw('M8 86H94', 'none', 5)
const wall =
  draw('M14 80V40L50 9L87 40V80Z', tan) +
  draw('M7 45L50 7L93 45Z', red) +
  box(37, 55, 21, 25, brown) +
  box(65, 52, 13, 14, sky)
const triangle = draw('M28 86L49 46L70 86Z', blue)
const joint = draw('M22 76L50 50L74 80M50 50L52 23', 'none', 7, gray)
const weight = box(62, 59, 29, 30, red)
const stacks = draw('M13 21H87M23 23V79M77 23V79M10 82H90', 'none', 6, brown)
const term = (x: number, y: number) =>
  place(draw('M50 40L30 77M50 40L70 77M22 48H78', 'none', 6, blue) + dot(50, 28, 10, tan), x, y, 48)
const hoist = draw('M12 93L35 21L72 12M20 70L37 71L29 41L35 23L48 29L69 14', 'none', 5, orange)
const wheel = (x: number, y: number) => circle(x, y, 15, 'none', ink, 5) + dot(x, y, 4)
const grid = repeat(9, (i) =>
  draw('M' + (10 + i * 10) + ' 10V90M10 ' + (10 + i * 10) + 'H90', 'none', 1, gray),
)
export const concepts = {
  pulley: () =>
    dot(49, 37, 22, gray) +
    dot(49, 37, 7, gold) +
    draw('M50 37V4M26 85V35Q26 12 49 12Q74 12 74 35V70', 'none', 5, brown) +
    weight +
    draw('M17 75L26 88L35 75', 'none', 4, blue),
  lever: () =>
    triangle +
    place(box(6, 42, 88, 10, brown), 50, 51, 107, -22) +
    box(7, 40, 26, 22, red) +
    draw('M77 6V22L67 14M77 22L87 14', 'none', 4, blue),
  pendulum: () =>
    draw('M12 12H88M50 12L77 73', 'none', 5) +
    dot(50, 12, 6, gray) +
    dot(77, 73, 14, gold) +
    draw('M50 14L22 74M10 62Q6 90 52 90L43 81', 'none', 3, gray) +
    circle(21, 71, 12, 'none', gray),
  ballbearings: () =>
    dot(50, 50, 43, gray) +
    dot(50, 50, 36, ink) +
    dot(50, 50, 19, white) +
    repeat(10, (i) => place(dot(50, 20, 8, sky), 50, 50, 93, 36 * i)),
  tuningfork: () =>
    draw('M32 11V47Q49 68 67 47V11M50 56V89', 'none', 9, gray) +
    dot(50, 89, 6, gray) +
    draw('M21 11Q12 23 20 38M78 12Q87 23 78 37', 'none', 4, blue),
  molecule: () =>
    joint + dot(50, 50, 16, ink) + dot(52, 20, 13, red) + dot(20, 78, 12, blue) + dot(76, 80, 12, green),
  stalactite: () =>
    box(4, 4, 92, 90, '#474260', 8) +
    draw('M9 9H91V30L76 59L67 29L62 41L48 79L37 33L25 53L17 23L9 32Z', tan) +
    emoji('💧', 49, 84, 12),
  humanpyramid: () =>
    term(50, 21) + term(35, 44) + term(65, 44) + term(19, 68) + term(49, 68) + term(79, 68) + floor,
  headstand: () => posture(50, 74, 'M50 64V36L38 9M50 37L63 9M50 59L22 82H36M50 59L78 82H66') + floor,
  splits: () => posture(49, 27, 'M49 38V68H11V58M49 68H89V58M19 44H80'),
  poppingawheelie: () =>
    wheel(25, 72) +
    wheel(76, 35) +
    draw('M25 72L33 38L54 53L66 22L33 38ZM65 19L76 35M31 37L23 29M59 23L55 11H67', 'none', 4, blue) +
    floor,
  hieroglyphics: () =>
    rock +
    place(draw('M9 43Q50 7 91 43Q50 79 9 43Z', white) + dot(50, 43, 15, blue), 49, 37, 49) +
    emoji('🐦', 35, 59, 23) +
    draw('M54 52V69M62 51V67M71 50V66', 'none', 3, brown),
  chariotrace: () =>
    box(7, 43, 32, 26, orange) +
    wheel(22, 71) +
    emoji('🐎', 71, 56, 45) +
    draw('M34 61L62 57M31 50L75 48M27 30V46M28 34L44 42', 'none', 4, brown) +
    dot(27, 24, 9, tan),
  romannumerals: () =>
    box(5, 22, 90, 57, tan) + draw('M14 36L33 65M34 36L14 65M42 36L51 65L61 36M72 36V65M83 36V65', 'none', 5),
  catapult: () =>
    draw('M13 77H81M32 74V28H53M60 78L34 33L13 74', 'none', 6, brown) +
    draw('M24 75L74 30', 'none', 7, brown) +
    tire(22, 80) +
    tire(67, 80) +
    dot(80, 16, 11, gray) +
    draw('M68 13Q47 3 27 12L35 18', 'none', 4, red),
  printingpress: () =>
    stacks +
    draw('M50 9V47M35 11H68', 'none', 7) +
    box(31, 43, 39, 13, gray) +
    box(30, 59, 42, 12, white) +
    draw('M40 64H64'),
  pixelart: () =>
    box(10, 10, 80, 80, white, 0) +
    grid +
    ['00000000', '01100110', '11111111', '11111111', '01111110', '00111100', '00011000']
      .map((r, j) =>
        [...r].map((v, i) => (v === '1' ? rect(11 + 10 * i, 11 + 10 * j, 9, 9, red) : '')).join(''),
      )
      .join(''),
  trebleclef: () =>
    repeat(5, (i) => draw('M9 ' + (27 + i * 11) + 'h82', 'none', 2, gray)) +
    draw(
      'M40 83C66 102 55 65 49 40C38 -7 71 1 57 27C54 33 24 43 33 62C44 87 82 61 62 47C52 39 40 53 48 62',
      'none',
      6,
    ),
  numberline: () =>
    horizontal +
    draw('M15 42L5 53L15 64M86 42L95 53L86 64') +
    repeat(5, (i) => draw('M' + (24 + i * 13) + ' 44v18')) +
    draw('M19 34H33M68 26V40M61 33H75', 'none', 4, blue) +
    oval(50, 76, 5, 8, white),
  greaterthan: () =>
    draw('M36 22L65 50L36 78', 'none', 7) +
    repeat(3, (i) => dot(14, 32 + 18 * i, 7, blue)) +
    dot(85, 50, 7, red),
  piechart: () =>
    dot(46, 54, 36, blue) +
    draw('M46 18A36 36 0 0 0 10 54H46Z', gold) +
    draw('M46 54V19L82 26V54Z', white, 4, white) +
    draw('M55 45V9A36 36 0 0 1 91 45Z', red),
  rightangle: () => draw('M19 10V81H89', 'none', 7) + box(20, 59, 22, 21, sky, 0),
  perpendicularlines: () => horizontal + column + draw('M50 36H67V51', 'none', 3, red),
  vanishingpoint: () =>
    draw('M6 49H94M8 91L50 49L93 91M25 73H76M36 62H62M42 56H57') +
    dot(50, 49, 5, red) +
    repeat(3, (i) => draw('M' + (9 + i * 14) + ' ' + (21 + 10 * i) + 'v' + (47 - 17 * i), 'none', 5, brown)),
  tangledlines: () =>
    draw('M13 26C56 -24 93 67 63 73S7 4 75 32S16 92 31 41S110 33 75 87', 'none', 6, blue) +
    draw('M6 70C93 116 100 37 70 18S15 36 36 56S76 17 94 56', 'none', 5, red),
  wreckingball: () => hoist + draw('M72 13V54', 'none', 4) + dot(72, 65, 18),
  minecart: () =>
    draw('M6 33H93L79 71H21Z', brown) +
    draw('M12 32L31 16L40 23L58 8L70 19L78 14L90 33Z', ink) +
    box(7, 32, 86, 10, gray) +
    tire(26, 76) +
    tire(74, 76) +
    floor,
  glasshalffull: () =>
    draw('M21 12H79L69 89H31Z', white) +
    draw('M27 51H73L68 87H32Z', blue) +
    draw('M6 51H22M77 51H94', 'none', 4, red),
  upsidedownhouse: () => place(wall, 50, 52, 107, 180),
  houseonstilts: () =>
    draw('M25 45V84M50 45V84M75 45V84', 'none', 6, brown) + place(wall, 50, 34, 72) + water(83),
  contortionist: () =>
    posture(51, 68, 'M35 64C-12 54 33 2 66 26Q96 43 66 75M41 49Q85 8 90 47M40 69L24 83H37M59 67L75 83H61') +
    floor,
}
