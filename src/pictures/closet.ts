import {
  ink,
  pink,
  red,
  gold,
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

const shirt = (c: string) =>
  draw('M32 13L15 19L4 51L22 58L28 39V91H72V39L78 58L96 51L85 19L68 13Q50 35 32 13Z', c)
const seam = draw('M30 80H70M20 52L7 47M80 52L93 47')
const shoe =
  oval(50, 50, 19, 41, plum) +
  oval(50, 63, 12, 22, white) +
  draw('M32 48Q50 42 68 48L67 20Q51 6 33 20Z', pink)
const belt =
  box(8, 39, 84, 22, brown, 2) +
  box(30, 32, 37, 36, gold) +
  box(36, 38, 25, 24, brown) +
  draw('M29 50H48') +
  dot(76, 50, 2)
const jewel = (i: number) => place(dot(50, 16, 7, [red, gold, mint, blue, plum][i % 5]), 50, 50, 100, i * 24)
const strap = draw('M7 56Q9 21 50 21T93 56', 'none', 6)
const bud = oval(41, 31, 18, 14, white) + box(50, 25, 11, 52, white, 6) + dot(35, 30, 5)
const mask = draw('M7 42Q7 26 50 26Q93 26 93 42Q96 91 64 70Q50 56 36 70Q4 91 7 42Z', plum)
const short = draw('M20 34V17H36V46H64V17H80V34L72 48V86H28V48Z', mint)
export const closet = {
  tanktop: () => short,
  sweater: () =>
    shirt(red) +
    seam +
    draw('M29 48L39 58L49 48L59 58L70 48M29 59L39 69L49 59L59 69L70 59', 'none', 4, white),
  hoodie: () =>
    shirt(plum) +
    draw('M30 16Q50 -4 70 16L55 37H45Z', plum) +
    draw('M31 17L43 26H57L69 17Z', ink) +
    draw('M43 33V49M57 33V49M31 71L39 59H61L69 71'),
  overalls: () =>
    draw('M26 5H37V23H63V5H74V51L82 93H55L50 60L45 93H18L26 51Z', blue) +
    dot(32, 28, 4, gold) +
    dot(68, 28, 4, gold) +
    box(40, 36, 20, 12, sky),
  skirt: () =>
    draw('M29 21H71L91 82H9Z', pink) + box(28, 14, 44, 14, plum) + draw('M38 36L31 80M50 36V80M62 36L69 80'),
  slippers: () => place(shoe, 28, 51, 86, -10) + place(shoe, 72, 51, 86, 10),
  shoelaces: () =>
    box(24, 9, 52, 82, blue, 18) +
    repeat(4, (i) => place(draw('M32 40L68 60M32 60L68 40', 'none', 5, white), 50, 26 + i * 14, 86)),
  belt: () => belt,
  beltbuckle: () => box(13, 24, 74, 52, gold, 9) + box(23, 34, 54, 32, white) + draw('M11 50H56', 'none', 6),
  pocket: () =>
    draw('M20 16H80V72L50 88L20 72Z', blue) + draw('M20 28H80M30 34V67L50 78L70 67V34', 'none', 3, white),
  zipper: () =>
    box(39, 9, 22, 84, gray) +
    repeat(11, (i) => box(i % 2 ? 35 : 48, 13 + i * 7, 17, 6, white, 1)) +
    box(31, 23, 38, 20, gold) +
    box(42, 35, 16, 29, gold, 6) +
    dot(50, 54, 3),
  sleeve: () => shirt(white) + draw('M69 14L85 19L96 51L78 58L70 37Z', red),
  collar: () =>
    shirt(blue) + draw('M33 9L50 25L67 9L73 29L58 41L50 25L42 41L27 29Z', white) + draw('M50 26V87'),
  beads: () =>
    repeat(6, (i) =>
      place(
        dot(50, 50, 13, [red, mint, plum][i % 3]) + dot(50, 50, 4, white),
        20 + (i % 3) * 30,
        i < 3 ? 33 : 67,
        96,
      ),
    ),
  bracelet: () => repeat(15, jewel),
  sweatband: () =>
    emoji('🙂', 50, 55, 78) + box(14, 20, 72, 16, red, 8) + draw('M17 28H83', 'none', 4, white),
  headband: () => draw('M22 86C-19 -9 119 -9 78 86Q88 26 50 26Q12 26 22 86Z', plum) + emoji('🎀', 73, 23, 34),
  earbuds: () => place(bud, 25, 52, 90, -14) + place(bud, 71, 52, 90, 22) + draw('M36 80Q50 97 69 75'),
  partyhat: () =>
    draw('M50 11L85 87H15Z', pink) +
    draw('M33 51L60 36M23 71L69 49M39 83L76 65', 'none', 6, gold) +
    dot(50, 12, 9, plum),
  cowboyhat: () =>
    draw('M23 57L28 21Q32 14 50 25Q70 12 73 24L79 57M5 49Q50 75 95 49Q93 79 50 79T5 49Z', tan) +
    draw('M24 44Q50 57 76 44', 'none', 9, brown),
  chefhat: () =>
    draw('M21 56C-8 43 7 9 29 21Q50 -6 71 21C99 9 104 47 79 56V86H21Z', white) +
    draw('M22 67H78M35 61L31 46M64 61L68 46M50 61V37'),
  baseballmitt: () =>
    draw(
      'M27 84L6 43Q10 28 22 38L31 50L23 18Q32 5 38 20L45 37L44 11Q55 2 59 12L60 38L67 18Q79 9 81 23L77 43Q92 23 94 42L74 87Z',
      brown,
    ) +
    box(30, 78, 43, 15, tan) +
    emoji('⚾', 54, 55, 37),
  tiara: () =>
    draw('M14 76L5 32L31 46L50 12L69 46L95 32L86 76Z', gold) +
    draw('M15 65H85') +
    dot(50, 48, 10, pink) +
    dot(21, 52, 5, plum) +
    dot(79, 52, 5, plum),
  bandana: () =>
    draw('M6 32L94 21L52 85Z', red) +
    draw('M9 41L89 30', 'none', 4, white) +
    repeat(3, (i) => circle(35 + 16 * i, 49, 4, white)),
  eyepatch: () => emoji('🙂', 50, 51, 78) + draw('M16 23L87 51', 'none', 5) + box(22, 32, 31, 23, ink, 11),
  sleepmask: () => strap + mask + draw('M19 50Q29 62 39 50M61 50Q71 62 81 50'),
}
