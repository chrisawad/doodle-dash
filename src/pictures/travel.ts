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
import { emoji, circle } from './shapes.ts'

const spokes = (x: number, y: number, r = 14) => circle(x, y, r, 'none', ink, 4) + dot(x, y, 4)
const wheels = tire(22, 72, 10) + tire(78, 72, 10)
const cabin = box(64, 32, 29, 34, red, 6) + box(69, 37, 19, 16, sky)
const seats = repeat(4, (i) => box(11 + i * 20, 21, 17, 15, sky))
const rail = box(5, 59, 90, 11, brown)
const hull = draw('M6 63H94L75 82H21Z', brown) + water(86)
const fins =
  repeat(4, (i) => place(draw('M50 50Q28 18 42 7Q65 6 50 50Z', gray), 50, 50, 96, i * 90)) +
  dot(50, 50, 10, orange)
const ring = oval(50, 50, 34, 34, 'none', brown)
const jet = dot(50, 50, 39, gray) + dot(50, 50, 31, ink)
const seat = draw('M36 40H61M49 40V58', 'none', 5)
const barrier =
  box(10, 35, 80, 46, gray) + draw('M17 78L72 37M36 81L88 39M63 81L89 60M12 57L38 36', 'none', 9, orange)
export const travel = {
  sidecar: () =>
    emoji('🏍️', 43, 45, 74) + box(47, 62, 44, 17, red, 7) + box(59, 54, 22, 9, ink) + tire(69, 82),
  tandembike: () =>
    spokes(19, 68) +
    spokes(81, 68) +
    draw(
      'M17 68L29 42L42 67H67L78 40H31ZM79 38L81 68M31 45L24 32M65 65L54 34M77 44L73 31L84 27',
      'none',
      4,
      red,
    ) +
    draw('M16 32H33M45 35H61', 'none', 5),
  unicycle: () =>
    spokes(50, 65, 26) + place(seat, 50, 12, 97) + draw('M50 14V65L64 57H74M50 65L35 74H26', 'none', 5, blue),
  bikerack: () =>
    repeat(4, (i) =>
      place(draw('M27 80V30A22 22 0 0 1 72 30V80', 'none', 7, gray), 24 + 18 * i, 58 - 4 * i, 66),
    ) + emoji('🚲', 46, 61, 65),
  bicyclepump: () =>
    box(22, 85, 42, 6, ink) +
    box(35, 36, 17, 50, red) +
    draw('M43 36V13M27 13H62M53 78Q85 89 84 63V39Q84 12 63 27', 'none', 5) +
    box(58, 22, 10, 14, gray),
  rickshaw: () =>
    tire(38, 69, 17) +
    draw('M27 65V30H15L25 17H64L49 28H32V56H66L92 42', 'none', 5) +
    draw('M20 30L10 12H66L72 30Z', red) +
    box(29, 43, 26, 12, tan) +
    draw('M53 60L83 72', 'none', 5, brown),
  horsecarriage: () =>
    emoji('🐎', 75, 54, 43) +
    box(8, 33, 45, 33, red, 9) +
    box(14, 21, 31, 25, sky, 10) +
    draw('M6 27Q29 1 56 27Z', gold) +
    spokes(17, 69, 11) +
    spokes(46, 69, 9) +
    draw('M52 55L71 60'),
  coveredwagon: () =>
    rail +
    draw('M10 59V35Q18 15 33 19H75Q91 22 91 39V59Z', white) +
    draw('M60 59V39Q74 5 88 39V59Z', tan) +
    draw('M21 22Q10 44 21 59M42 22Q31 43 42 59') +
    spokes(23, 70) +
    spokes(75, 70),
  convertible: () =>
    box(6, 49, 87, 22, red, 8) + draw('M20 51V39H30V50M42 50V38H49V49M72 50L58 27H65L81 49Z', sky) + wheels,
  limousine: () =>
    box(3, 48, 94, 20, ink, 8) +
    draw('M14 48L24 34H71L85 48Z', sky) +
    draw('M37 34V47M58 34V47', 'none', 4) +
    wheels,
  doubledeckerbus: () => box(6, 14, 88, 60, red, 8) + seats + place(seats, 51, 73, 99) + wheels,
  flatbedtruck: () => cabin + box(6, 57, 87, 15, blue) + wheels,
  snowmobile: () =>
    draw('M9 53L35 45L52 49L77 32L94 61H26Z', orange) +
    box(6, 61, 47, 17, ink, 8) +
    draw('M70 42L51 24H42M74 63L83 77M60 80H87L95 74', 'none', 5) +
    water(89),
  windshieldwipers: () =>
    draw('M9 70L20 25H80L91 70Z', sky) +
    draw('M17 66L43 45M52 66L77 45M26 37L55 56M58 35L84 56', 'none', 5) +
    emoji('💦', 46, 21, 25),
  rearviewmirror: () =>
    draw('M50 11V30', 'none', 10) +
    box(5, 29, 90, 40, gray, 11) +
    box(11, 35, 78, 28, sky, 6) +
    draw('M27 62L48 40L72 62Z', gray) +
    emoji('🚘', 51, 52, 22),
  roadroller: () =>
    box(44, 27, 40, 44, gold) +
    box(50, 32, 28, 21, sky) +
    box(7, 60, 39, 24, gray, 10) +
    oval(18, 72, 11, 14, gray) +
    draw('M19 72L35 46H53', 'none', 6, orange) +
    tire(74, 70, 15),
  streetsweeper: () =>
    cabin +
    box(8, 27, 53, 41, orange) +
    wheels +
    draw('M53 64L40 84H66Z', blue) +
    draw('M4 82H17M19 87H30', 'none', 4, brown),
  turnstile: () =>
    box(11, 28, 27, 58, gray) +
    box(63, 28, 27, 58, gray) +
    dot(24, 42, 7, green) +
    dot(74, 42, 7, red) +
    draw('M38 52H70M38 53L46 82M38 53L50 18', 'none', 5),
  controltower: () =>
    box(35, 39, 30, 54, gray) +
    draw('M23 44L13 21H87L77 44Z', sky) +
    draw('M34 20L37 42M65 20L62 42M7 19H93M48 16V7', 'none', 5) +
    dot(49, 7, 4, red) +
    box(41, 77, 16, 15, blue),
  propeller: () => fins,
  biplane: () =>
    box(34, 28, 32, 43, red, 12) +
    draw('M18 24V69M83 25V66M35 64V80M66 64V80', 'none', 5) +
    box(5, 18, 90, 11, gold) +
    box(6, 62, 88, 11, gold) +
    place(fins, 50, 46, 51, 41) +
    tire(34, 81, 7) +
    tire(66, 81, 7),
  jetengine: () => jet + place(fins, 50, 50, 73, 22) + place(fins, 50, 50, 73, 68),
  blimp: () =>
    draw('M67 34L92 15V65L64 54Z', red) +
    box(34, 59, 27, 15, gray) +
    oval(45, 41, 39, 24, gold) +
    draw('M10 44Q32 53 80 43', 'none', 6, red),
  hangglider: () =>
    draw('M6 55L50 14L94 55L53 43Z', blue) +
    draw('M50 15L30 48L50 44L72 48Z', orange) +
    draw('M31 47L50 77L69 47M32 61H68', 'none', 4) +
    dot(50, 60, 7, tan) +
    draw('M50 71L44 85M50 71L58 85', 'none', 5),
  tugboat: () =>
    hull +
    box(28, 39, 38, 25, red) +
    box(34, 43, 24, 13, sky) +
    box(56, 19, 12, 20, ink) +
    draw('M22 39H74', 'none', 5) +
    tire(29, 70) +
    tire(68, 70) +
    emoji('💨', 73, 14, 21),
  paddlesteamer: () =>
    hull +
    box(18, 45, 65, 18, white) +
    box(33, 30, 34, 16, white) +
    box(44, 9, 9, 22, gray) +
    dot(50, 62, 21, red) +
    repeat(6, (i) => place(draw('M50 50V12', 'none', 5, gold), 50, 62, 49, i * 60)),
  yacht: () =>
    hull +
    draw('M13 53H76L93 42L84 63H16Z', white) +
    draw('M36 53L41 28H62L76 53Z', sky) +
    draw('M39 40H66M49 27V14', 'none', 4) +
    dot(24, 59, 3) +
    dot(53, 59, 3),
  jetski: () =>
    water(72) +
    draw('M7 56L55 53L78 26L94 46L71 69H24Z', red) +
    box(15, 44, 39, 12, ink) +
    draw('M69 43L54 25H43', 'none', 6) +
    emoji('💦', 20, 34, 26),
  pedalboat: () =>
    hull +
    draw('M16 62V29H26L32 50H47L54 62M52 62L71 39', 'none', 6, blue) +
    dot(54, 58, 13, gold) +
    draw('M44 54H54L63 66H71', 'none', 4),
  shipwheel: () =>
    ring +
    repeat(8, (i) => place(draw('M50 50V6', 'none', 6, brown), 50, 50, 95, i * 45)) +
    dot(50, 50, 9, gold),
  periscope: () =>
    draw('M25 19H67Q77 20 77 31V76H54V39H25Z', gray) + box(14, 13, 15, 31, ink, 5) + water(72) + water(86),
  trafficbarrier: () =>
    draw('M19 60V88M81 60V88', 'none', 6) +
    place(barrier, 50, 44, 92) +
    dot(17, 20, 8, gold) +
    dot(84, 20, 8, gold),
  vikingship: () =>
    draw('M9 35Q15 97 78 76L93 32L72 56H22Z', brown) +
    draw('M47 12V61', 'none', 5) +
    draw('M22 15H69L78 51H27Z', white) +
    draw('M32 17L37 50M52 17L58 50', 'none', 8, red) +
    repeat(4, (i) => dot(27 + 14 * i, 66, 6, gold)) +
    water(86),
  gondola: () =>
    draw('M7 42Q16 71 84 56L94 28Q97 93 34 80Q6 76 7 42Z', ink) +
    draw('M59 22L33 84', 'none', 5, brown) +
    dot(69, 21, 8, tan) +
    draw('M68 31V56M68 36L53 32', 'none', 7, red) +
    water(88),
}
