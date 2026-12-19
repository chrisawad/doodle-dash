import { emoji } from './shapes.ts'
import {
  ink, pink, red, orange, gold, green, mint, blue, sky, plum, brown, tan, gray, white,
  draw, box, dot, oval, place, repeat, water,
} from './tiles.ts'

const headband = draw('M14 61C11-3 89-3 86 61', 'none', 7)
const bed = draw('M12 12V92M88 12V92', 'none', 6, brown)
const sweet = (color: string) => box(33, 49, 34, 21, color) + draw('M29 16H71L62 91H38Z', color)
const sprinkles = repeat(7, i => dot(29 + i * 7, i % 2 ? 35 : 43, 3, i % 3 ? pink : blue))
const stripes = [red, orange, gold, green, blue, plum]
const maraca = box(46, 41, 8, 50, tan) + oval(50, 31, 17, 24, red) + draw('M35 24L49 34L64 24', 'none', 6, gold)

export const things = {
  bowtie: () => draw('M47 42L8 17V83L47 58H53L92 83V17L53 42Z', red) + box(38, 35, 24, 30, pink, 7),
  beanie: () => dot(50, 17, 13, white) + draw('M14 72Q18-23 72 33L86 72Z', blue)
    + draw('M19 52H78L82 65H16Z', white) + box(8, 70, 84, 20, plum, 8),
  earmuffs: () => headband + oval(20, 63, 15, 24, pink) + oval(80, 63, 15, 24, pink),
  roller: () => draw('M66 25H92V44L48 54V71', 'none', 5) + box(9, 7, 72, 31, blue, 8) + box(39, 62, 18, 33, red, 8),
  paperplane: () => draw('M5 41L95 9L68 90L41 66L24 82L28 56Z', sky)
    + draw('M28 56L95 9L36 62L68 90ZM24 82L36 62', white),
  paperboat: () => draw('M12 64L50 14L90 64Z', white) + draw('M50 14L79 62H44Z', gray)
    + draw('M5 45L50 60L95 45L72 80H28Z', sky) + water(83),
  glue: () => box(30, 9, 40, 81, gold, 8) + box(28, 7, 44, 23, red) + box(30, 39, 40, 36, white) + emoji('💧', 50, 56, 26),
  stapler: () => box(8, 63, 84, 15, red) + draw('M18 59V48L83 34V46Z', gray)
    + draw('M9 61L6 38L79 15L90 36Z', blue) + dot(17, 49, 4),
  sharpener: () => box(13, 21, 68, 54, mint) + box(61, 21, 28, 54, green) + oval(75, 49, 9, 14, ink)
    + draw('M20 32L59 42V60L20 51Z', gray) + dot(39, 45, 5),
  pencilcase: () => emoji('✏️', 36, 32, 50) + emoji('🖍️', 64, 30, 47)
    + box(9, 38, 82, 47, plum, 10) + draw('M10 52H90') + box(69, 51, 8, 16, gold),
  calculator: () => box(18, 5, 64, 89, gray, 8) + box(25, 13, 50, 17, mint)
    + repeat(12, i => box(26 + (i % 3) * 17, 38 + Math.floor(i / 3) * 13, 13, 9, i === 11 ? orange : white, 2)),
  chalkboard: () => box(5, 14, 90, 66, brown) + box(12, 21, 76, 52, '#206a51')
    + draw('M21 54L30 34L39 54M26 46H34M49 34V55Q70 54 56 44Q68 34 49 34M79 34Q61 43 78 55', 'none', 3, white)
    + box(48, 69, 24, 8, tan),
  desk: () => box(11, 36, 15, 52, tan) + box(56, 36, 34, 52, tan)
    + draw('M56 53H90M56 70H90') + box(5, 26, 90, 12, brown) + emoji('📚', 33, 17, 27),
  report: () => box(17, 6, 66, 88, white)
    + repeat(4, i => draw(`M26 ${43 + 13 * i}h29m6-3 5 5 9-10`, 'none', 3, i === 2 ? red : ink)) + emoji('⭐', 51, 23, 27),
  dropper: () => place(draw('M41 34V69L50 82L59 69V34Z', sky) + box(36, 9, 28, 30, red, 13)
    + box(31, 29, 38, 9, gray), 51, 47, 97, 40) + emoji('💧', 23, 82, 19),
  xylophone: () => box(9, 31, 81, 37, tan)
    + repeat(6, i => box(12 + i * 13, 11 + i * 4, 12, 78 - i * 8, stripes[i], 4))
    + draw('M33 55L81 87', 'none', 4) + dot(33, 55, 7, gray),
  flute: () => place(box(5, 41, 90, 18, tan, 7) + repeat(6, i => dot(28 + 10 * i, 50, 3))
    + draw('M16 41V59M83 41V59'), 50, 50, 108, -42),
  maracas: () => place(maraca, 34, 50, 91, -25) + place(maraca, 66, 50, 91, 25),
  tambourine: () => dot(50, 50, 39, red) + dot(50, 50, 27, tan)
    + repeat(8, i => place(oval(50, 14, 9, 6, gray), 50, 50, 100, 45 * i)),
  switch: () => box(19, 6, 62, 88, white, 8) + dot(50, 16, 3) + dot(50, 84, 3)
    + box(37, 27, 26, 46, gray) + draw('M37 27H63L60 49H40Z', mint),
  ac: () => box(6, 14, 88, 42, white, 7) + box(16, 39, 68, 15, sky) + dot(78, 26, 3, green)
    + repeat(3, i => draw(`M${28 + i * 21} 63c10 7 -10 14 0 24`, 'none', 4, blue)),
  blinds: () => box(12, 10, 76, 80, sky) + repeat(6, i => box(10, 10 + i * 11, 80, 9, tan, 1))
    + draw('M77 18V83') + dot(77, 85, 4),
  rocker: () => draw('M8 77Q50 107 92 77M23 11L39 86M61 57L72 86M28 36H77', 'none', 6, brown)
    + box(31, 48, 47, 13, tan),
  bunks: () => bed + repeat(2, i => box(12, 20 + i * 42, 75, 14, i ? mint : sky)
    + box(16, 11 + i * 42, 22, 10, white)) + draw('M61 22V91M80 22V91M62 44H80M62 56H80M62 70H80M62 82H80'),
  curtain: () => draw('M7 15H96', 'none', 6) + box(17, 18, 68, 70, sky)
    + repeat(7, i => draw(`M${17 + i * 9} 17v66q-5 8-9 0V17Z`, i % 2 ? pink : white, 2)),
  laundry: () => draw('M8 12V90M92 12V90M8 22Q50 38 92 22', 'none', 4)
    + emoji('👕', 29, 42, 36) + emoji('👖', 68, 48, 43),
  tallclock: () => box(29, 16, 42, 76, brown) + box(36, 49, 28, 34, tan)
    + draw('M50 44L45 70') + dot(45, 70, 8, gold) + dot(50, 28, 23, tan)
    + dot(50, 28, 17, white) + draw('M50 16V28L59 32'),
  coffee: () => box(16, 10, 20, 80, ink) + box(14, 8, 69, 24, gray) + box(12, 80, 74, 12, gray)
    + draw('M44 50H69Q96 51 73 70H64M42 50L48 77H66L72 50Z', white)
    + draw('M56 33V57', 'none', 4, brown),
  rollingpin: () => place(box(3, 45, 94, 10, brown) + box(23, 33, 54, 34, tan, 6), 50, 50, 110, -37),
  kitchenscale: () => draw('M30 34H70L83 88H17Z', red) + dot(50, 60, 21, white)
    + draw('M50 61L39 50') + draw('M7 15H93L72 35H28Z', gray),
  shake: () => sweet(pink) + draw('M54 31L69 8H84', 'none', 6, blue) + oval(48, 28, 22, 11, white)
    + dot(38, 17, 8, red) + draw('M38 13L44 4'),
  cottoncandy: () => draw('M35 45L48 94H56L65 45Z', white)
    + draw('M25 62C-2 65 7 30 20 30Q11 8 39 11C54-6 81 13 74 23C105 25 92 60 83 58Q75 81 51 65Q28 83 25 62Z', pink),
  candycane: () => draw('M68 89V29C68 5 28 5 28 30V40', 'none', 21)
    + draw('M68 89V29C68 5 28 5 28 30V40', 'none', 15, white)
    + draw('M62 78L74 84M62 58L74 64M62 38L74 44M59 21L73 24M42 10L48 21M22 31L34 35', 'none', 6, red),
  gingerbread: () => draw('M41 35C11-3 89-3 59 35H82Q99 44 83 54H65L78 79Q76 99 59 89L50 73L41 89Q24 99 22 79L35 54H17Q1 44 18 35Z', brown)
    + dot(43, 18, 3) + dot(57, 18, 3) + draw('M43 25Q50 33 57 25', 'none', 3, white)
    + dot(50, 44, 4, green) + dot(50, 57, 4, red),
  meatball: () => oval(50, 70, 44, 17, white) + dot(50, 48, 30, brown)
    + repeat(5, i => place(dot(43, 28, 4), 50, 48, 100, i * 72)) + emoji('🌿', 64, 24, 26),
  muffin: () => draw('M15 42H85L75 91H25Z', tan) + draw('M31 50L38 84M50 50V84M69 50L62 84')
    + draw('M14 50C-7 34 25 7 39 13Q57 0 74 19Q107 36 86 50Z', brown) + sprinkles + emoji('🫐', 47, 24, 24),
}
