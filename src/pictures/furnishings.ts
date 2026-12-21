import {
  ink,
  pink,
  red,
  orange,
  gold,
  green,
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

const rod = draw('M50 11V89M27 90H73', 'none', 6, brown)
const folding = draw('M18 43L74 89M80 43L21 89', 'none', 6, gray) + dot(50, 65, 4)
const frame = draw('M17 11V90M83 11V88M16 16H82', 'none', 5, brown)
const ring = circle(50, 58, 23, 'none', orange, 8)
const barb = draw('M16 83V31Q17 19 32 19L51 38L67 19Q85 16 85 34V83Z', gray)
const cheek = oval(50, 65, 35, 23, tan)
const stairs = repeat(4, (i) => box(7 + 21 * i, 75 - 16 * i, 22, 14, tan, 1))
const cap = draw('M7 59Q2 41 18 37Q11 16 37 18Q48 -2 64 18Q92 14 85 39Q100 44 88 63Z', blue)
const picture = box(11, 7, 78, 86, tan) + box(24, 14, 52, 72, brown)
export const furnishings = {
  doorknocker: () => picture + ring + dot(50, 35, 14, gold),
  welcomemat: () =>
    draw('M20 28H81L96 76H5Z', tan) +
    emoji('👣', 50, 51, 34) +
    draw('M10 77L7 85M21 77L20 85M34 77V85M48 77V85M63 77V85M77 77L79 85M89 77L93 85', 'none', 4, brown),
  spiralstaircase: () =>
    rod +
    repeat(6, (i) => place(draw('M50 45L88 35L91 48L50 55Z', tan), 50, 15 + 12 * i, 93, i % 2 ? 175 : 4)) +
    draw('M86 8C121 32 -15 20 16 45S124 67 84 84', 'none', 4),
  stairrailing: () =>
    stairs +
    repeat(4, (i) => draw('M' + (17 + i * 21) + ' ' + (75 - 16 * i) + 'v-25', 'none', 5, gray)) +
    draw('M12 54L84 4', 'none', 6, brown),
  foldingtable: () => folding + box(6, 33, 88, 13, tan),
  floorlamp: () => rod + draw('M20 51L31 10H68L79 51Z', gold) + draw('M64 51V65') + dot(64, 67, 4),
  canopybed: () =>
    frame +
    draw('M12 14Q49 40 88 14V66L71 59L64 29Q54 41 36 30L27 60L12 66Z', plum) +
    box(12, 65, 77, 16, blue) +
    box(31, 54, 39, 11, white),
  hangingchair: () =>
    draw('M50 5V25', 'none', 5) +
    oval(50, 56, 32, 36, tan) +
    oval(50, 59, 26, 24, white) +
    box(26, 64, 48, 16, pink, 7),
  beanbagchair: () =>
    draw('M14 44C12 0 84 6 84 46Q113 96 50 89Q-14 96 14 44Z', plum) +
    draw('M15 47Q45 73 84 47M27 53L24 40M70 54L74 35M37 65L32 81M66 66L74 81', 'none', 4, '#7355b7'),
  recliner: () =>
    draw('M30 60L45 85H86L71 55Z', brown) +
    place(box(40, 22, 26, 62, blue, 11), 24, 38, 100, -20) +
    box(23, 48, 54, 21, blue, 8) +
    box(70, 40, 24, 17, sky) +
    box(27, 36, 25, 13, sky, 6),
  towelrack: () =>
    draw('M7 28H92', 'none', 7, gray) +
    dot(10, 28, 7, gray) +
    dot(90, 28, 7, gray) +
    box(21, 21, 32, 65, blue) +
    box(58, 21, 21, 47, pink) +
    draw('M22 72H52M59 56H78', 'none', 5, white),
  showercap: () =>
    cheek +
    dot(36, 70, 4) +
    dot(64, 70, 4) +
    cap +
    repeat(4, (i) => dot(24 + i * 17, i % 2 ? 31 : 45, 4, white)),
  ironingboard: () =>
    folding +
    draw('M5 44Q15 31 47 31H89V44Z', blue) +
    draw('M41 31L53 8H71V31Z', gray) +
    draw('M56 15H65V21'),
  clothesdryer: () =>
    box(18, 8, 65, 84, white, 6) +
    box(23, 14, 54, 15, gray) +
    dot(64, 21, 4, red) +
    dot(50, 57, 24, gray) +
    dot(50, 57, 19, sky) +
    emoji('👕', 50, 56, 25) +
    draw('M38 81L35 86M51 81V86M64 81L67 86', 'none', 4, red),
  coatrack: () =>
    rod + draw('M19 17Q19 34 50 34Q83 34 83 17M27 53H73', 'none', 5, brown) + emoji('🧥', 71, 53, 41),
  umbrellastand: () =>
    emoji('🌂', 34, 39, 58) +
    draw('M64 71L69 16Q78 1 84 19', 'none', 6, brown) +
    draw('M21 48H79L73 89H28Z', blue) +
    oval(50, 48, 28, 6, gray),
  foldingscreen: () =>
    repeat(3, (i) =>
      place(
        box(34, 11, 32, 74, i % 2 ? pink : tan) + box(40, 18, 20, 55, white),
        20 + 30 * i,
        i % 2 ? 45 : 54,
        94,
      ),
    ) + emoji('🌿', 50, 50, 22),
  rainbarrel: () =>
    box(20, 35, 60, 57, blue, 11) +
    oval(50, 35, 30, 9, sky) +
    draw('M21 53H79M21 78H79', 'none', 5) +
    emoji('🌧️', 50, 19, 36) +
    draw('M74 69H92V78', 'none', 5, gray),
  mailslot: () =>
    picture +
    box(14, 26, 72, 20, gold) +
    box(19, 34, 62, 8, ink) +
    draw('M24 38H67L78 69H33Z', white) +
    draw('M26 39L52 54L67 39'),
  suitofarmor: () =>
    box(32, 10, 36, 25, gray, 12) +
    box(33, 18, 34, 7, ink) +
    barb +
    draw('M35 35V83M65 35V83M35 62H65M50 64V85', 'none', 4) +
    draw('M23 84H43M57 84H77', 'none', 8),
  royalthrone: () =>
    box(22, 15, 56, 69, gold, 17) +
    box(29, 26, 42, 43, red, 10) +
    box(24, 60, 52, 20, red) +
    box(13, 51, 13, 39, gold) +
    box(74, 50, 13, 39, gold) +
    emoji('👑', 50, 18, 33),
  royalscepter: () =>
    place(
      draw('M50 35V92', 'none', 9, orange) +
        dot(50, 25, 17, gold) +
        draw('M50 14L59 26L50 37L42 26Z', plum) +
        box(39, 42, 22, 9, gold),
      50,
      51,
      103,
      35,
    ),
  cauldron: () =>
    draw('M35 36L27 9M25 72L17 88M72 70L81 88', 'none', 6, brown) +
    oval(50, 56, 39, 31, ink) +
    oval(50, 35, 36, 10, green) +
    dot(55, 14, 8, green) +
    dot(74, 22, 5, green) +
    draw('M21 57Q27 74 38 75', 'none', 4, gray),
  beanstalk: () =>
    draw('M49 93Q20 74 50 52T48 9', 'none', 9, green) +
    repeat(4, (i) => place(emoji('🌱'), i % 2 ? 39 : 62, 29 + i * 17, 48)) +
    emoji('☁️', 49, 14, 32),
  pegleg: () =>
    draw('M23 22H70L64 46L54 48L48 91H34L30 46Z', brown) +
    box(21, 28, 55, 16, gray) +
    box(29, 82, 23, 10, ink) +
    emoji('🏴‍☠️', 75, 70, 31),
  skeletonkey: () =>
    place(
      dot(50, 23, 17, orange) +
        dot(50, 22, 8, white) +
        draw('M50 39V89M50 71H67M50 84H61', 'none', 8, orange),
      49,
      52,
      105,
      46,
    ),
  alienantenna: () =>
    emoji('👽', 50, 61, 59) +
    draw('M39 39L22 15M62 37L76 15', 'none', 5) +
    dot(22, 15, 8, green) +
    dot(76, 15, 8, green),
  superheromask: () =>
    draw('M7 24Q26 42 49 39Q77 41 92 24Q87 83 61 66L49 55L31 71Q14 78 7 24Z', blue) +
    oval(31, 51, 11, 7, white) +
    oval(69, 51, 11, 7, white),
  rubbermallet: () =>
    place(
      box(43, 32, 15, 62, brown) + box(15, 13, 71, 29, ink, 6) + box(24, 14, 11, 27, gray),
      50,
      50,
      94,
      35,
    ),
}
