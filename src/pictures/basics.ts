import { circle, emoji } from './shapes.ts'
import {
  pink, red, orange, gold, green, mint, blue, sky, plum, brown, tan, gray, white, draw,
  box, dot, oval, place, repeat, hill, sun, tire,
} from './tiles.ts'

const bloom = (petals: string, middle: string) => draw('M50 50V94M50 90Q27 94 18 70Q42 68 50 90Z', green)
  + repeat(10, i => place(oval(50, 17, 10, 15, petals), 50, 39, 75, i * 36)) + dot(50, 39, 15, middle)
const seat = draw('M26 10V71M74 10V71') + box(18, 68, 64, 10, pink)
const bread = draw('M20 89V42C-15 8 38 1 50 12C66 1 116 10 80 42V89Z', brown)
  + draw('M28 81V38Q8 15 50 21Q92 15 72 38V81Z', tan, 2)

export const basics = {
  nest: () => draw('M5 40Q51 23 95 40Q80 91 49 82Q20 92 5 40Z', brown)
    + oval(50, 40, 44, 12, tan) + draw('M5 35L90 64M16 63L96 34M9 58L80 75M20 77L91 56', 'none', 4, '#784323'),
  starfish: () => draw('M44 12Q50 0 56 12L64 36L89 37Q102 38 90 48L70 61L80 86Q82 98 70 91L50 75L29 91Q18 98 20 86L30 61L9 48Q-1 38 10 37L36 36Z', orange)
    + repeat(5, i => place(dot(50, 31, 3, gold), 50, 54, 100, 72 * i)),
  goldfish: () => draw('M42 47L6 19L12 50L6 81L42 53M38 42L31 13L71 32M48 62L41 83L67 68Z', orange)
    + oval(61, 50, 33, 24, gold) + dot(78, 45, 5) + draw('M62 34Q46 50 62 66M49 51L35 44V58Z', orange),
  caterpillar: () => repeat(5, i => dot(17 + i * 14, i % 2 ? 49 : 59, 12, i % 2 ? green : mint))
    + draw('M70 35L63 16M82 34L88 16') + dot(76, 42, 17, green) + dot(70, 39, 2) + dot(82, 39, 2)
    + draw('M70 46Q76 54 82 46'),
  peas: () => draw('M7 29Q43 57 94 26Q77 118 7 29Z', green) + repeat(4, i => dot(30 + 16 * i, 44 + (i % 3 ? 5 : 0), 8, mint)),
  acorn: () => draw('M21 34Q20 75 50 91Q80 75 79 34Z', tan) + draw('M50 30Q44 12 61 8', 'none', 6)
    + draw('M12 42Q12 16 50 18Q88 16 88 42Z', brown) + draw('M33 55Q32 65 40 71', 'none', 4, white),
  soup: () => draw('M10 47Q19 86 50 88Q81 86 90 47Z', blue) + oval(50, 47, 40, 12, gold)
    + draw('M26 29C37 24 19 16 30 10M48 29C59 24 41 16 52 10M70 29C81 24 63 16 74 10', 'none', 3, gray)
    + circle(30, 48, 4, orange) + circle(46, 44, 3, green) + circle(69, 49, 5, orange),
  popsicle: () => box(44, 59, 12, 35, tan, 6) + draw('M24 70V31A26 26 0 0 1 76 31V70Z', pink)
    + draw('M38 27V56M62 27V56', 'none', 6, red),
  plate: () => dot(50, 50, 42, sky) + dot(50, 50, 30, white) + draw('M18 46Q20 26 40 20', 'none', 5, white),
  straw: () => draw('M23 23L58 11L82 91L71 94L50 24L27 34Z', white)
    + draw('M53 18L58 22M58 33L65 37M63 49L70 53M68 65L75 69M73 81L80 85', 'none', 4, red),
  apron: () => draw('M35 28Q50-15 65 28M26 51L5 61M74 51L95 61')
    + draw('M33 24H67Q65 48 81 47L89 92H11L19 47Q35 48 33 24Z', blue) + box(35, 58, 30, 19, gold, 5),
  lunchbag: () => box(25, 8, 50, 38, 'none', 12) + box(10, 24, 80, 64, blue, 10)
    + draw('M10 39H90') + emoji('🍎', 50, 63, 34),
  daisy: () => bloom(white, gold),
  sunflower: () => bloom(gold, brown),
  grass: () => draw('M9 86L7 44L26 70L21 23L41 64L54 14L58 67L83 26L76 64L95 48L87 86Z', green),
  puddle: () => draw('M11 48C6 31 32 37 43 25C54 17 87 25 79 36C110 36 95 68 78 65C70 83 18 78 21 65C2 71-2 49 11 48Z', blue)
    + oval(52, 46, 14, 5, 'none', white) + oval(52, 46, 23, 10, 'none', white),
  river: () => box(6, 6, 88, 88, green, 8) + draw('M38 6C-24 39 127 46 12 94H67C149 34 8 43 52 6', blue)
    + draw('M51 79Q82 65 60 55', 'none', 4, white),
  hill: () => sun(77, 23) + hill + emoji('🌳', 38, 32, 33),
  bush: () => draw('M19 80C-5 71 5 38 25 46C16 8 67 4 71 35C94 26 108 76 85 80Z', green)
    + draw('M19 63Q29 41 44 60M56 43Q67 31 75 49', 'none', 4, '#307949'),
  wheel: () => tire(50, 50, 43) + repeat(6, i => place(draw('M50 30V52'), 50, 50, 100, 60 * i)) + dot(50, 50, 6, white),
  circle: () => dot(50, 50, 41, pink),
  square: () => box(11, 11, 78, 78, blue, 1),
  triangle: () => draw('M49 8L95 89H5Z', gold),
  rectangle: () => box(5, 24, 90, 52, mint, 1),
  oval: () => oval(50, 50, 42, 28, plum),
  snowball: () => dot(50, 50, 41, '#f3fcff') + draw('M30 75Q70 28 80 64Q68 90 30 75Z', sky, 1, sky)
    + dot(26, 42, 2) + dot(60, 27, 2) + dot(65, 61, 2),
  pinecone: () => draw('M45 10Q-10 88 52 93Q111 88 55 10Z', tan)
    + repeat(4, i => draw(`M25 ${39 + 12 * i}l12 8 13-8 13 8 12-8`, brown)),
  smile: () => draw('M10 31Q48 103 90 31Q48 144 10 31Z', white, 5) + draw('M6 37L15 27M85 27L94 37'),
  snowangel: () => box(3, 3, 94, 94, sky, 16) + dot(50, 21, 12, white)
    + draw('M42 34L14 18Q-4 50 38 54L22 82Q50 95 78 82L62 54Q104 50 86 18L58 34Z', white),
  button: () => dot(50, 50, 43, red) + dot(50, 50, 32, pink)
    + repeat(4, i => place(dot(41, 41, 5), 50, 50, 100, 90 * i)),
  comb: () => repeat(13, i => draw(`M${14 + 6 * i} 31V72`, 'none', 4)) + box(8, 20, 84, 20, orange, 6),
  towel: () => box(18, 8, 64, 80, blue, 3) + box(18, 65, 64, 9, white) + repeat(9, i => draw(`M${22 + i * 7} 88v6`)),
  table: () => draw('M18 42V86H26L30 42M73 42L75 86H83V42M34 29V66M67 29V66', tan, 6)
    + draw('M6 41L21 21H79L94 41V50H6Z', tan) + draw('M6 41H94'),
  rug: () => repeat(8, i => draw(`M5 ${24 + 7 * i}h90`)) + box(13, 18, 74, 62, red)
    + box(22, 27, 56, 44, gold) + draw('M50 31L71 49L50 67L29 49Z', plum),
  fence: () => box(5, 31, 90, 10, brown) + box(5, 62, 90, 10, brown)
    + repeat(4, i => draw(`M${10 + i * 22} 86v-62l7-10 7 10v62z`, tan)),
  roof: () => box(21, 41, 58, 44, white) + box(59, 13, 16, 25, brown) + draw('M5 52L50 9L95 52Z', red)
    + draw('M24 36H76M33 36V52M66 36V52M49 36V24'),
  stairs: () => draw('M5 95V78H23V60H41V42H59V24H77V6H95V95Z', gray),
  blanket: () => box(9, 12, 82, 76, plum, 6) + draw('M12 31H86M12 62H86M31 16V84M68 16V84', 'none', 9, pink)
    + draw('M92 88H52L92 50Z', sky),
  nail: () => place(draw('M45 19V80L50 95L55 80V19Z', gray) + box(33, 10, 34, 9, gray), 50, 50, 94, 34),
  screw: () => place(draw('M40 24V77L50 94L60 77V24Z', gray) + box(30, 8, 40, 17, gray)
    + draw('M50 8V16') + repeat(6, i => draw(`M37 ${33 + i * 8}l26 -6`)), 50, 50, 96, 32),
  doll: () => draw('M29 85L42 54M71 85L58 54M20 46L80 46', 'none', 11)
    + draw('M40 37H60L78 73H22Z', pink) + emoji('👧', 50, 24, 42),
  toycar: () => emoji('🚙', 45, 57, 76) + draw('M54 32V18C77 27 73 4 56 14C41 4 33 28 54 18', 'none', 4),
  eraser: () => place(box(10, 30, 80, 40, pink, 9) + box(37, 30, 31, 40, sky), 50, 50, 100, -35),
  pin: () => draw('M30 87Q20 68 35 45C48 25 26 7 50 7C74 7 52 25 65 45Q80 68 70 87Z', white)
    + draw('M41 29H59M40 39H60', 'none', 6, red),
  baseballbat: () => draw('M15 81L61 14Q70 0 86 13Q100 26 85 36L20 86L23 92L8 77Z', tan) + draw('M16 78L36 57', 'none', 7),
  jumprope: () => draw('M32 25C-30 114 130 114 68 25', 'none', 5, blue)
    + draw('M29 26L41 11M71 26L59 11', 'none', 11),
  lifevest: () => draw('M13 90V45L22 10H36Q50 34 64 10H78L87 45V90H54V42H46V90Z', orange)
    + draw('M15 55H85M15 76H85', 'none', 6) + box(42, 50, 16, 10, gray) + box(42, 71, 16, 10, gray),
  trafficcone: () => box(7, 80, 86, 11, orange) + draw('M19 80L43 10H57L81 80Z', orange)
    + draw('M35 33H65L71 52H29Z', white),
  swing: () => seat,
  barn: () => draw('M12 90V46L24 21L50 8L76 21L88 46V90Z', red) + box(30, 50, 40, 40, brown, 0)
    + draw('M30 50L70 90M70 50L30 90', 'none', 4, white) + box(41, 23, 18, 14, sky),
  fan: () => box(46, 56, 8, 31, gray) + box(25, 85, 50, 9, blue) + dot(50, 39, 34, white)
    + repeat(3, i => place(oval(50, 23, 9, 14, blue), 50, 39, 100, 120 * i)) + dot(50, 39, 5, gold),
  paintcan: () => box(19, 23, 62, 64, gray, 6) + oval(50, 24, 31, 10, plum)
    + draw('M19 25Q26 35 40 33V57Q34 67 29 57L28 46L19 42Z', plum) + draw('M15 34Q-5 97 86 59'),
  mitten: () => draw('M28 82L10 50Q7 32 27 44V28Q27 6 53 6Q81 6 81 31V82Z', red) + box(27, 74, 55, 18, white),
  toast: () => bread,
}
