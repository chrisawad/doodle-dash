import { circle, emoji } from './shapes.ts'
import {
  ink, pink, red, orange, gold, green, mint, blue, sky, brown, tan, gray, white, draw,
  box, dot, oval, place, repeat, water, sun,
} from './tiles.ts'

const bird = (color: string, beak: string) => draw('M28 65L6 84H40M35 71V91H45M54 70V91H64', color)
  + oval(44, 55, 32, 23, color) + dot(64, 34, 19, color)
  + draw('M18 61Q27 36 53 50Q45 70 18 61Z', color === ink ? '#505168' : sky)
  + dot(69, 30, 6, white) + dot(70, 30, 3) + beak
const beak = draw('M81 30L96 37L81 41Z', gold)
const fish = (color: string) => draw('M33 48L5 26V73L33 55M40 33L53 13L70 34Z', color)
  + oval(55, 51, 35, 23, color) + dot(76, 45, 4)
const pond = oval(50, 65, 45, 24, blue) + draw('M27 55H48M39 73H62', 'none', 3, white)
const dunes = sun(77, 20) + draw('M3 50Q24 10 70 66Q82 46 97 44V90H3Z', gold)
  + draw('M3 67Q41 91 97 45V91H3Z', tan)
const ridge = draw('M4 63L28 20L48 46L67 12L96 63Z', '#89b4bb')
  + draw('M19 36L28 20L36 31L29 29ZM55 34L67 12L79 34L68 29L64 35Z', white, 2)

export const outdoors = {
  crescent: () => box(5, 5, 90, 90, ink, 12)
    + draw('M61 13A38 38 0 1 0 85 68A34 34 0 0 1 61 13Z', gold)
    + draw('M74 23V39M66 31H82M59 45V55M54 50H64', 'none', 3, white),
  porcupine: () => draw('M6 61L15 54L6 32L24 39L18 16L37 30L41 8L53 29L67 14L64 37L83 30L69 58Z', brown)
    + draw('M9 60Q54 20 83 55L94 66Q84 84 12 76Z', tan) + dot(72, 58, 3) + dot(92, 64, 5)
    + dot(31, 79, 5) + dot(65, 79, 5),
  dalmatian: () => oval(50, 50, 31, 39, white) + oval(19, 39, 13, 30, ink) + oval(82, 39, 13, 30, ink)
    + dot(63, 39, 12) + dot(64, 39, 3, white) + dot(38, 39, 4) + dot(35, 59, 6) + dot(47, 24, 5)
    + oval(50, 75, 8, 11, pink) + oval(50, 61, 8, 5, ink),
  duckling: () => bird(gold, oval(86, 39, 11, 5, orange)),
  goose: () => oval(37, 66, 32, 20, white) + draw('M49 67Q33 29 56 16Q76 6 81 30H58Q53 46 66 68', white)
    + draw('M78 22L96 29L79 33Z', orange) + dot(67, 21, 3) + water(87),
  pelican: () => oval(32, 67, 27, 21, white) + draw('M22 65L32 25Q35 5 57 15L58 39L44 65', white)
    + draw('M44 32H96Q84 76 44 40Z', orange) + draw('M44 37H91') + dot(44, 23, 4) + water(86),
  crow: () => bird(ink, draw('M81 28L97 37L81 39Z', gray)),
  bluejay: () => draw('M55 29L35 6L72 19Z', blue) + bird(blue, beak),
  clownfish: () => fish(orange) + draw('M35 33Q29 53 35 69L45 73Q34 46 46 29ZM61 28Q51 46 61 74L68 72Q63 49 70 30Z', white, 2),
  swordfish: () => place(fish(blue), 40, 52, 78) + draw('M70 49L98 39L70 55Z', gray),
  orca: () => draw('M6 46L25 55Q33 40 44 39L35 12Q52 12 61 35Q93 29 95 55Q85 83 24 63L8 81L13 64Z', ink)
    + draw('M28 57Q70 63 92 53Q75 79 28 57Z', white) + oval(72, 44, 10, 5, white, white),
  whaletail: () => draw('M39 83Q44 60 20 46L6 18Q39 17 50 39Q64 15 94 18L80 46Q54 60 61 83Z', blue) + water(),
  clam: () => draw('M38 87Q-18 49 16 31Q14 16 33 18Q50 1 67 18Q86 16 84 31Q118 49 62 87Z', pink)
    + draw('M16 31L45 78L33 18M84 31L55 78L67 18M50 19V78', 'none', 3, red) + box(34, 78, 32, 11, tan),
  eel: () => draw('M8 76Q38 29 33 65T57 40T81 26', 'none', 20) + draw('M8 76Q38 29 33 65T57 40T81 26', 'none', 14, mint)
    + oval(79, 23, 16, 10, mint) + dot(85, 20, 3),
  dragonfly: () => oval(50, 55, 5, 39, green) + repeat(2, i => oval(25 + i * 50, 32, 21, 9, sky)
    + oval(25 + i * 50, 50, 19, 7, sky)) + dot(45, 16, 7, gold) + dot(55, 16, 7, gold),
  honeycomb: () => repeat(7, i => place(draw('M35 50L42 37H58L65 50L58 63H42Z', i % 2 ? orange : gold, 2),
    50 + (i ? Math.sin(i * Math.PI / 3) * 27 : 0), 50 + (i ? Math.cos(i * Math.PI / 3) * 27 : 0), 100)),
  cocoon: () => draw('M9 31L91 10M47 21V37', 'none', 7, brown) + oval(47, 60, 17, 31, green)
    + repeat(5, i => draw(`M34 ${41 + i * 9}q13 7 26 0`)) + emoji('🍃', 76, 33, 34),
  birdcage: () => dot(50, 11, 7, 'none') + emoji('🐦', 50, 54, 42)
    + draw('M14 82V51C14 7 86 7 86 51V82ZM31 82Q27 22 50 18V82M50 18Q73 22 69 82')
    + box(8, 81, 84, 10, gold),
  fishbowl: () => draw('M17 16H83L76 25Q118 69 70 89H30Q-18 69 24 25Z', sky) + water(41)
    + place(fish(orange), 55, 62, 45) + dot(32, 51, 4, white),
  mousetrap: () => box(12, 24, 76, 57, tan) + box(18, 29, 66, 33, 'none') + emoji('🧀', 50, 54, 36)
    + draw('M18 32H82M50 33V50', 'none', 5),
  cattower: () => draw('M29 85V37M69 85V17', 'none', 12, brown) + box(5, 79, 90, 11, tan)
    + box(5, 41, 48, 8, tan) + box(51, 13, 42, 8, tan) + emoji('🐱', 27, 27, 30) + box(46, 51, 42, 29, tan) + dot(67, 66, 10),
  scarecrow: () => draw('M50 31V94M6 52H94', 'none', 6, brown)
    + draw('M14 43H86V59H66L72 80H28L34 59H14Z', red) + emoji('🤠', 50, 25, 45),
  hay: () => box(19, 28, 70, 49, gold, 12) + oval(29, 53, 21, 25, tan) + oval(29, 53, 13, 16, gold)
    + oval(29, 53, 6, 8, tan) + draw('M66 29V76'),
  haystack: () => draw('M7 84Q28-34 66 28L95 84Z', gold) + repeat(5, i => draw(`M${31 + i * 9} 48l${i * 5 - 10} 30`, 'none', 4, orange)),
  dandelion: () => draw('M43 38Q53 76 35 94', 'none', 6, green) + dot(42, 36, 7, gold)
    + repeat(12, i => place(draw('M50 47V20M43 14Q50 24 57 14', 'none', 2), 42, 36, 89, i * 30))
    + draw('M81 38L90 24M84 17L90 24L96 21M70 22L79 12L77 4M79 12L88 10', 'none', 2),
  grapevine: () => draw('M8 15Q29 1 48 20T93 10M46 19V42', 'none', 6, brown) + emoji('🍇', 47, 55, 62) + emoji('🍃', 75, 33, 34),
  peel: () => draw('M45 11H55L58 46Q67 78 94 62Q93 93 57 73Q57 95 32 90L42 68Q13 83 5 58Q37 72 42 41Z', gold),
  waterlily: () => pond + oval(52, 61, 31, 12, green) + emoji('🌸', 53, 43, 42),
  cave: () => draw('M4 87L11 43L35 9H69L90 34L96 87Z', gray)
    + draw('M25 86Q49-19 75 86Z', ink) + draw('M19 44L31 38L35 16M85 32L73 38L65 27'),
  canyon: () => draw('M4 13H36L41 58L51 88H4ZM96 17H68L59 65L52 88H96Z', orange)
    + draw('M4 30H36M6 52H39M63 48H93M58 71H95', 'none', 6, brown) + water(88),
  dunes: () => dunes,
  oasis: () => dunes + oval(48, 74, 32, 10, blue) + emoji('🌴', 33, 43, 54),
  cliff: () => draw('M4 20H75L52 49L58 88H4Z', brown) + box(4, 13, 74, 12, green) + water(87),
  pond: () => pond + emoji('🐸', 48, 39, 41) + emoji('🌿', 81, 58, 32),
  lake: () => ridge + pond + emoji('🌲', 18, 48, 32),
  glacier: () => ridge + draw('M5 47L28 60L55 39L68 57L93 36V80H8Z', sky)
    + draw('M28 60V80M68 57L60 79') + water(80),
  geyser: () => draw('M6 89L34 64H66L94 89Z', gray)
    + draw('M43 69Q33-9 12 38M50 69V9M57 69Q67-9 88 38', 'none', 7, blue) + circle(30, 11, 5, blue) + circle(69, 53, 4, blue),
  sunbeam: () => draw('M10 18L79 20L95 92L44 92Z', gold, 2, orange) + emoji('🌤️', 39, 27, 64),
  raincoat: () => draw('M26 34Q50-24 74 34L94 71L80 79L70 62L76 94H24L30 62L20 79L6 71Z', gold)
    + draw('M29 34Q50 8 71 34L50 47Z', orange) + draw('M50 47V94') + repeat(3, i => dot(57, 55 + i * 13, 3)),
  beachball: () => dot(50, 50, 43, white) + draw('M8 40Q31 10 54 8Q41 24 36 40Q53 70 90 34Q103 64 77 82Q51 59 36 40Q29 73 52 93Q14 91 8 56Z', red)
    + draw('M36 40Q45 19 59 9Q79 12 86 29Q58 52 36 40Z', gold) + dot(36, 40, 8, blue),
}
