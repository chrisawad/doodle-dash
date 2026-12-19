import { circle, emoji } from './shapes.ts'
import {
  ink, pink, red, orange, gold, green, mint, blue, sky, plum, brown, tan, gray, white,
  draw, box, dot, oval, place, repeat, water, tire,
} from './tiles.ts'

import { basics } from './basics.ts'

const roof = draw('M4 39L50 7L96 39Z', red)
const helmet = (shell: string) => draw('M12 66C-2 8 76-15 84 44L95 67L49 84H19Z', shell)
  + draw('M50 36H82L88 49L50 53Z', gray) + dot(41, 45, 4)
const posts = draw('M15 18V87M85 18V87', 'none', 7, brown)
const cab = box(65, 37, 28, 35, red) + box(72, 41, 20, 16, sky) + box(6, 66, 89, 7, gray)
  + tire(21, 75) + tire(49, 75) + tire(81, 75)
const track = box(8, 72, 60, 16, ink, 8) + repeat(4, i => circle(18 + i * 13, 80, 4, gray))
const digger = track + box(12, 43, 49, 28, gold) + box(26, 27, 29, 28, gold) + box(33, 33, 17, 17, sky)
const eyes = dot(39, 38, 3) + dot(61, 38, 3)
const clockFace = dot(50, 52, 32, white) + draw('M50 33V52L64 61', 'none', 4)
const pad = (rows: number, columns: number, x: number, y: number) =>
  repeat(rows * columns, i => box(x + 12 * (i % columns), y + 11 * Math.floor(i / columns), 8, 7, white, 2))

export const places = {
  picnictable: () => draw('M24 84L70 39M76 84L30 39', 'none', 9, brown)
    + box(15, 27, 70, 14, tan) + box(5, 60, 90, 9, brown),
  hammock: () => posts + draw('M14 26Q51 93 86 26Q67 126 14 26Z', pink) + draw('M15 26Q56 111 85 26', 'none', 4, red),
  sleepingbag: () => place(box(23, 6, 54, 89, green, 16) + oval(50, 24, 19, 14, tan)
    + repeat(4, i => draw(`M26 ${45 + 12 * i}q24 5 48 0`)), 50, 50, 93, 24),
  footbridge: () => water(82) + draw('M5 70Q50 13 95 70M6 47Q50-8 94 47M16 37V58M84 37V58M50 22V40', 'none', 6, brown),
  waterbottle: () => draw('M37 20V27Q22 37 24 46V85Q49 98 76 85V46Q78 37 63 27V20Z', sky)
    + box(35, 7, 30, 13, blue) + box(24, 46, 52, 27, blue) + emoji('💧', 50, 58, 22),
  hose: () => draw('M88 80Q86 43 64 73C29 100-24 31 38 23C91 12 81 72 47 66C9 62 31 17 65 41L85 27', 'none', 8, green)
    + draw('M73 36L88 23', 'none', 13) + circle(94, 10, 4, blue),
  wateringcan: () => draw('M40 40C39-4 84 6 78 46M74 47Q115 41 77 78', 'none', 8, green)
    + draw('M29 39H78V85H29V71L5 36L15 29L29 48Z', mint) + draw('M4 38L18 26', 'none', 7),
  pointyhat: () => draw('M9 82Q21 24 71 6L62 30Q87 46 91 82Z', red) + box(5, 78, 90, 16, white),
  greenhouse: () => box(10, 37, 80, 52, sky) + roof + emoji('🌱', 50, 63, 47) + draw('M28 37V89M72 37V89M50 9V36'),
  booth: () => box(19, 20, 62, 70, gold) + box(28, 32, 44, 31, sky) + box(9, 10, 82, 16, red)
    + repeat(4, i => box(12 + 20 * i, 10, 9, 16, white, 1)) + emoji('🎟️', 50, 72, 27),
  waterslide: () => draw('M11 81V19H30V80M11 37H30M11 55H30M11 71H30')
    + draw('M28 19C66 18 41 71 85 72', 'none', 13) + draw('M28 19C66 18 41 71 85 72', 'none', 7, gold) + water(84),
  swingset: () => draw('M6 88L15 13H85L94 88M15 13L26 88M85 13L74 88', 'none', 5, blue)
    + place(basics.swing(), 50, 45, 78),
  seesaw: () => draw('M29 86L50 47L71 86Z', orange) + draw('M9 73L91 26', 'none', 9, blue) + dot(50, 50, 7, gold)
    + draw('M26 62L18 48M77 34L69 20', 'none', 5),
  monkeybars: () => draw('M9 92V31H77V92M28 76V12H95V76M9 31L28 12M77 31L95 12', 'none', 5, red)
    + draw('M25 31L43 12M42 31L60 12M60 31L78 12M9 52H77M9 72H77', 'none', 4, blue),
  bouncycastle: () => box(7, 28, 22, 58, pink, 10) + box(71, 28, 22, 58, gold, 10)
    + draw('M5 31L18 7L30 31ZM70 31L82 7L95 31Z', plum)
    + box(24, 37, 52, 43, blue, 14) + oval(50, 66, 14, 24, ink) + box(7, 74, 86, 17, red, 8),
  tenniscourt: () => box(17, 5, 66, 90, green)
    + draw('M26 6V94M74 6V94M27 25H74M27 75H74M50 25V75', 'none', 2, white)
    + draw('M10 50H90', 'none', 5) + emoji('🎾', 72, 72, 26),
  footballhelmet: () => helmet(orange) + draw('M49 58L77 86H96V65M63 71H95', 'none', 5) + emoji('🏈', 25, 44, 22),
  snowplow: () => digger + draw('M59 82L63 46L92 58L96 88Z', red) + circle(84, 90, 9, sky),
  kayak: () => draw('M3 51Q49 8 97 51Q49 94 3 51Z', orange) + oval(50, 51, 19, 12, ink)
    + draw('M20 15L80 85', 'none', 5) + draw('M20 15L32 30M80 85L68 70', 'none', 12, blue),
  racetrack: () => oval(50, 50, 45, 33, gray) + oval(50, 50, 27, 15, green)
    + draw('M50 17V34', 'none', 5, white) + emoji('🏎️', 46, 73, 33),
  scoreboard: () => box(6, 19, 88, 57, ink) + box(12, 28, 34, 39, blue) + box(54, 28, 34, 39, red)
    + draw('M23 35H35V46H23V59H35M67 35H72V59', 'none', 5, white),
  shuttle: () => draw('M42 72L8 20L29 8L51 15L74 6L94 20L59 72Z', white) + draw('M29 8L48 68M51 15V70M74 6L55 68')
    + dot(50, 77, 14, gray) + box(34, 63, 32, 8, red),
  dumbbell: () => box(13, 45, 74, 11, gray) + box(15, 20, 17, 60, plum)
    + box(68, 20, 17, 60, plum) + box(5, 30, 10, 40, blue) + box(85, 30, 10, 40, blue),
  rockinghorse: () => draw('M6 76Q50 109 94 76M26 89L35 59M74 89L64 59', 'none', 7, brown)
    + draw('M20 56L34 39H56L61 10L89 28L83 42L71 38V65H24Z', tan) + dot(69, 23, 3) + draw('M28 45L10 58', 'none', 7),
  racinghelmet: () => helmet(blue) + draw('M33 26H72', 'none', 7, white),
  mummy: () => oval(50, 51, 36, 43, tan) + box(19, 30, 62, 17, white) + eyes
    + draw('M25 21L70 17M16 49L81 62M19 62L70 80M31 85L77 68', 'none', 8, white),
  hornhelmet: () => draw('M20 46Q-2 36 9 8Q22 31 30 28M80 46Q102 36 91 8Q78 31 70 28', tan)
    + draw('M16 78Q50-31 84 78Z', gray) + box(9, 69, 82, 19, gold),
  cyclops: () => dot(50, 50, 42, green) + dot(50, 40, 23, white) + dot(50, 40, 10)
    + draw('M34 71Q50 84 67 71'),
  spacesuit: () => draw('M30 43L7 61L15 74L30 62V94H44L50 73L56 94H70V62L85 74L93 61L70 43Z', white)
    + dot(50, 26, 22, gray) + box(33, 16, 34, 22, blue, 10) + box(39, 52, 22, 12, red),
  rover: () => box(15, 37, 66, 25, gray) + draw('M32 40V17L62 9M51 54L86 32V17') + box(20, 11, 26, 14, blue)
    + repeat(3, i => tire(21 + i * 28, 71, 12)),
  remote: () => box(29, 5, 42, 90, gray, 10) + dot(40, 17, 6, red) + pad(3, 3, 34, 29) + dot(50, 76, 11, blue),
  weathervane: () => draw('M50 39V89M7 49H94M18 40L7 49L18 58M80 37L93 49L80 61', 'none', 5)
    + emoji('🐓', 51, 26, 44) + draw('M10 94L50 75L90 94Z', red),
  walkietalkie: () => draw('M33 9V48', 'none', 8) + box(20, 32, 60, 60, gold, 9)
    + box(29, 41, 42, 14, mint) + repeat(3, i => draw(`M31 ${65 + i * 8}h38`)) + dot(64, 26, 6),
  phonebooth: () => box(22, 5, 56, 90, red, 6) + box(29, 19, 42, 66, sky)
    + draw('M29 68H71M50 68V85') + emoji('📞', 50, 42, 30),
  meter: () => box(45, 31, 10, 60, gray) + box(24, 8, 52, 52, gray, 16)
    + box(33, 15, 34, 17, mint) + draw('M36 42H58M39 24L48 20', 'none', 4) + emoji('🪙', 80, 60, 24),
  streetlamp: () => draw('M23 91V32Q22 4 49 13L74 25', 'none', 8)
    + draw('M59 32L44 81H95L80 32Z', '#fff0a8', 0) + oval(69, 28, 18, 9, gold),
  tunnel: () => draw('M7 74V55A43 43 0 0 1 93 55V74Z', gray)
    + draw('M25 74V54A25 25 0 0 1 75 54V74Z', ink) + draw('M35 65H65L94 95H6Z', gray)
    + draw('M50 71V76M50 85V92', 'none', 4, white),
  crossing: () => draw('M50 12V94', 'none', 7) + draw('M18 10L82 46M18 46L82 10', 'none', 10, orange)
    + box(16, 53, 68, 22, ink) + dot(30, 64, 8, red) + dot(70, 64, 8, red),
  schoolbus: () => box(4, 22, 80, 50, gold, 6) + box(71, 50, 25, 22, gold)
    + repeat(4, i => box(10 + i * 17, 29, 13, 18, sky)) + tire(21, 74, 10) + tire(76, 74, 10),
  dumptruck: () => cab + draw('M7 32H61L54 63H12Z', gold) + draw('M24 42V54M42 42V54'),
  towtruck: () => cab + draw('M45 65L27 21H7', 'none', 7, blue) + draw('M10 21V44q0 15 12 2'),
  mixer: () => cab + place(box(17, 36, 66, 38, sky, 17) + box(39, 36, 22, 38, blue), 34, 40, 87, 27),
  bulldozer: () => digger + draw('M57 76L59 51L77 44L85 79L95 87H69Z', gold),
  forklift: () => digger + draw('M63 22V62H94', 'none', 5) + emoji('📦', 80, 45, 30),
  excavator: () => digger + draw('M56 45L70 13L88 48', 'none', 8, gold) + draw('M85 43L95 64H72Z', gray),
  kart: () => tire(19, 66, 14) + tire(80, 66, 14) + box(14, 49, 70, 13, red)
    + draw('M28 26L39 46H56M60 49L50 32M43 38L57 27', 'none', 6),
  steering: () => dot(50, 50, 43, gray) + dot(50, 50, 34, white)
    + draw('M15 46L50 52L86 46M50 52V86', 'none', 12) + dot(50, 50, 14, gray),
  escalator: () => draw('M7 75H30L69 35H92', 'none', 16, gray) + draw('M7 64H26L69 22H92', 'none', 5)
    + emoji('🚶', 47, 32, 33),
  register: () => box(15, 33, 70, 50, blue) + box(6, 73, 88, 17, gray) + box(48, 10, 36, 21, mint)
    + pad(3, 4, 29, 37) + draw('M36 82H64'),
  wallet: () => place(emoji('💵', 50, 50, 60), 51, 27, 90, -19) + box(7, 29, 86, 58, brown, 9)
    + box(55, 48, 39, 20, tan, 6) + dot(67, 58, 4),
  pocketwatch: () => dot(50, 12, 8, 'none') + dot(50, 54, 39, gold) + clockFace,
}
