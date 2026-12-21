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
  sun,
  tire,
} from './tiles.ts'
import { emoji } from './shapes.ts'

const colors = [red, orange, gold, green, blue, plum]
const legs = draw('M32 46L9 81H23M67 45L90 81H75', 'none', 5, gray)
const fins = draw('M45 25L10 73L45 66M55 25L90 73L55 66', white)
const flame = draw('M38 71Q36 86 50 95Q64 83 62 71Z', orange)
const head = dot(50, 50, 39, tan) + dot(34, 42, 15, white) + dot(66, 42, 15, white)
const mouth = draw('M38 69Q52 74 61 66')
const leaf = (x: number, y: number, r: number) => place(oval(50, 51, 14, 31, green), x, y, 73, r)
const arch = repeat(13, (i) =>
  dot(49 + 38 * Math.cos(i * 0.262), 70 - 49 * Math.sin(i * 0.262), 10, colors[i % 6]),
)
const stand = draw('M49 69V88M21 88H78', 'none', 6, brown)
const shoe = (color = green) => draw('M12 18H41L46 58Q72 66 81 35Q96 95 15 76Z', color) + dot(82, 31, 9, gold)
const rock = draw('M7 85L37 73L77 84L93 95H9Z', gray)
const glass = draw('M31 14H69L80 80H20Z', plum) + box(23, 78, 54, 15, gray)
export const curiosities = {
  balloonarch: () => arch + dot(11, 85, 10, gold) + dot(88, 85, 10, red),
  cornucopia: () =>
    draw('M14 19Q29 38 58 28Q81 20 83 63Q15 100 14 19Z', tan) +
    oval(65, 50, 23, 24, brown) +
    draw('M32 30Q26 51 41 68M18 32L31 42', 'none', 3, brown) +
    emoji('🍎', 63, 56, 26) +
    emoji('🍇', 77, 74, 24) +
    emoji('🌽', 45, 72, 27),
  mistletoe: () =>
    draw('M43 6L60 75M58 7L30 53', 'none', 4, green) +
    leaf(29, 39, 46) +
    leaf(71, 50, -36) +
    leaf(39, 68, 21) +
    dot(49, 43, 9, white) +
    dot(59, 61, 9, white) +
    dot(68, 36, 8, white) +
    emoji('🎀', 53, 16, 32),
  nutcracker: () =>
    box(30, 14, 40, 62, tan) +
    box(28, 5, 44, 23, ink) +
    box(23, 62, 54, 31, red) +
    dot(40, 37, 4) +
    dot(60, 37, 4) +
    draw('M50 42L30 49L50 52L70 49Z', ink) +
    box(41, 52, 18, 10, white) +
    draw('M46 52V62M54 52V62') +
    dot(50, 18, 6, gold) +
    dot(50, 77, 6, gold),
  elfshoes: () => place(shoe(), 58, 31, 81, -10) + place(shoe(), 42, 64, 78, 12),
  lunarmodule: () =>
    rock +
    legs +
    box(26, 28, 48, 33, gold) +
    draw('M35 28L44 11H60L70 28Z', gray) +
    dot(50, 41, 9, sky) +
    draw('M45 59V82M54 60V82M44 67H55M44 76H55'),
  launchpad: () =>
    box(7, 81, 86, 10, gray) +
    draw('M14 81V8H30V80M14 10L30 30L14 50L30 70M26 24H60M24 63H66', 'none', 5, gray) +
    draw('M50 78V27L62 9L74 27V78Z', white) +
    box(48, 35, 28, 15, red),
  spaceshuttle: () =>
    flame +
    fins +
    draw('M37 76Q34 5 51 5Q65 5 63 76Z', white) +
    box(39, 24, 22, 8, ink) +
    box(36, 69, 28, 8, gray),
  spacecapsule: () =>
    flame + draw('M19 67L36 21Q50 5 64 21L81 67Z', white) + box(17, 62, 66, 13, gray) + dot(50, 41, 13, blue),
  globestand: () =>
    stand +
    emoji('🌍', 48, 42, 57) +
    draw('M34 9Q88 0 85 49Q82 87 13 70M65 6L72 1M23 68L12 78', 'none', 4, brown),
  testtuberack: () =>
    repeat(
      3,
      (i) =>
        box(19 + i * 23, 18, 16, 59, sky, 7) + box(20 + i * 23, 32 + i * 9, 14, 42 - i * 9, colors[i + 2], 5),
    ) +
    box(8, 40, 84, 8, brown) +
    box(8, 76, 84, 8, brown) +
    draw('M12 40V80M88 40V80', 'none', 4, brown),
  barmagnet: () =>
    place(
      box(9, 31, 82, 38, red) +
        box(51, 31, 40, 38, blue) +
        draw('M20 59V41L36 59V41M79 41H63V50H79V59H63', 'none', 4, white),
      50,
      50,
      98,
      37,
    ),
  prism: () =>
    draw('M24 76L50 22L77 76Z', sky) +
    draw('M4 55H46', 'none', 6, gray) +
    repeat(6, (i) => draw('M46 55L96 ' + (30 + i * 9), 'none', 4, colors[i])),
  raingauge: () =>
    box(29, 34, 42, 59, sky) +
    box(29, 62, 42, 31, blue) +
    repeat(5, (i) => draw('M30 ' + (44 + 10 * i) + 'h13')) +
    emoji('🌧️', 50, 18, 32),
  sundial: () =>
    oval(49, 66, 43, 21, tan) +
    draw('M25 66L77 71L52 60Z', ink) +
    draw('M24 66L50 18V67Z', gray) +
    sun(78, 22),
  sabertooth: () => emoji('🐯', 50, 42, 76) + draw('M30 54L35 90L43 54Z M57 54L65 90L71 54Z', white),
  lavalamp: () =>
    glass +
    box(29, 6, 42, 12, gray) +
    oval(49, 35, 10, 13, orange) +
    dot(61, 53, 9, red) +
    draw('M26 74Q41 43 50 66Q59 75 72 68L77 76H24Z', pink),
  crossedeyes: () => head + dot(41, 42, 6) + dot(59, 42, 6) + mouth,
  armsling: () =>
    emoji('🧑', 50, 22, 34) +
    draw('M21 90V46Q50 26 79 46V90Z', blue) +
    draw('M27 62L65 41L74 81H33Z', white) +
    draw('M34 39L42 59M70 40L74 77', 'none', 4) +
    dot(26, 62, 7, tan),
  batontwirler: () =>
    draw('M44 45L49 64L24 90M49 64L74 90M26 54L44 46L78 21', 'none', 6) +
    dot(42, 30, 10, tan) +
    draw('M61 10L93 40', 'none', 5, red) +
    dot(61, 10, 6, gold) +
    dot(93, 40, 6, gold) +
    draw('M17 26Q25 6 46 9'),
  oxygenmask: () =>
    head +
    draw('M26 59L50 43L73 59L63 79H38Z', mint) +
    draw('M50 70V96M13 51L32 57M66 55L86 51', 'none', 6, blue),
  humancannonball: () =>
    place(box(10, 30, 64, 41, gray) + box(65, 26, 12, 46, ink), 34, 67, 85, -40) +
    tire(41, 81, 16) +
    emoji('🤸', 77, 22, 31) +
    emoji('💥', 55, 43, 26),
  balloonsword: () =>
    place(
      box(42, 5, 16, 90, blue, 8) +
        oval(34, 67, 20, 10, blue) +
        oval(66, 67, 20, 10, blue) +
        dot(50, 67, 10, sky),
      50,
      50,
      108,
      44,
    ),
  clownshoes: () => place(shoe(red), 44, 53, 88, -12) + emoji('🤡', 33, 25, 34),
  platespinning: () =>
    draw('M50 17V91', 'none', 5, brown) +
    place(oval(50, 52, 42, 11, sky), 50, 30, 96, 15) +
    draw('M34 14Q75 2 83 20M21 42Q32 55 68 48', 'none', 3, blue),
}
