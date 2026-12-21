import {
  ink,
  pink,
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
  hill,
} from './tiles.ts'
import { emoji } from './shapes.ts'

const posts = draw('M20 31V91M80 31V91M20 50L80 86M80 50L20 86', 'none', 5, brown)
const peak = draw('M9 29L50 7L91 29Z', red)
const basin = draw('M6 40H94L82 75H17Z', brown) + oval(50, 40, 44, 10, blue)
const stem = draw('M49 81Q65 54 35 25', 'none', 6, green)
const banks = draw('M2 69L15 46L36 96H2M98 69L84 46L65 96H98', green)
const radio = draw('M27 87L50 24L74 87M42 51L66 66L33 70L59 51', 'none', 5, gray)
const waves = draw('M30 10Q15 26 30 41M20 5Q1 25 20 48M70 10Q85 26 70 41M80 5Q99 25 80 48', 'none', 4, blue)
const travertine = draw('M8 77L17 41L52 24L86 40L92 83Z', tan)
export const country = {
  scubatank: () =>
    box(28, 17, 44, 77, gray, 16) +
    box(41, 5, 18, 15, ink) +
    box(25, 33, 50, 11, blue) +
    box(25, 62, 50, 11, blue) +
    draw('M52 8Q90 6 88 34V69', 'none', 5) +
    dot(86, 71, 8, gold),
  lifeguardtower: () =>
    posts +
    box(15, 29, 70, 25, white) +
    peak +
    box(21, 33, 26, 13, sky) +
    draw('M65 32V48M57 40H73', 'none', 5, red) +
    draw('M72 55L88 93M61 55L77 93M68 67H78M72 78H81', 'none', 4),
  willowtree: () =>
    draw('M32 93Q53 53 39 25H68Q50 67 69 93Z', brown) +
    oval(49, 34, 37, 22, green) +
    repeat(6, (i) =>
      place(
        draw('M40 22Q55 9 60 22L59 63Q52 100 41 68Z', green, 0) + draw('M41 37V66', 'none', 3, '#529f57'),
        14 + i * 14,
        i === 0 || i === 5 ? 54 : i === 1 || i === 4 ? 47 : 38,
        i === 0 || i === 5 ? 96 : 82,
      ),
    ),
  venusflytrap: () =>
    stem +
    draw('M28 75H72L66 94H35Z', tan) +
    draw('M21 11L38 7L31 18L51 15L43 30L61 32L48 44L67 56L49 64Q9 61 21 11Z', green) +
    draw('M21 13L49 63Q7 56 21 13Z', red) +
    emoji('🪰', 77, 25, 29),
  topiary: () =>
    draw('M51 92V20', 'none', 7, brown) +
    dot(51, 29, 22, green) +
    dot(51, 60, 18, green) +
    draw('M29 78H74L69 96H34Z', orange),
  leafblower: () =>
    draw('M25 30Q24 11 43 16L60 34M17 45L67 77', 'none', 11) +
    box(11, 27, 47, 31, orange, 8) +
    dot(30, 42, 11, gray) +
    emoji('🍂', 81, 68, 26) +
    emoji('🍃', 78, 38, 23),
  grainsilo: () =>
    box(24, 27, 52, 64, gray) +
    draw('M19 30Q50 -11 81 30Z', red) +
    repeat(4, (i) => draw('M25 ' + (39 + i * 13) + 'h51')) +
    draw('M57 33V90M69 33V90', 'none', 4, ink),
  lasso: () =>
    place(
      oval(50, 38, 33, 26, 'none', brown) + draw('M40 66C27 99 8 48 60 71L87 93', 'none', 6, brown),
      50,
      50,
      94,
      -28,
    ),
  watertrough: () =>
    draw('M22 65V88M78 65V88', 'none', 8, brown) + basin + draw('M18 37V14H38V23', 'none', 6, gray),
  ropebridge: () =>
    banks +
    draw(
      'M12 26Q50 65 88 26M12 46Q50 85 88 46M12 20V55M88 20V55M32 42V62M69 42V62M50 46V66',
      'none',
      4,
      brown,
    ),
  watertower: () => posts + box(22, 20, 56, 34, blue, 7) + peak + emoji('💧', 51, 40, 18),
  waterpump: () =>
    box(42, 23, 23, 63, green) +
    box(33, 81, 40, 10, gray) +
    draw('M17 45V34H43M52 27V11Q69 6 83 49', 'none', 8) +
    emoji('💧', 17, 63, 24),
  dam: () =>
    draw('M6 32L93 12V78L6 91Z', blue) +
    draw('M17 28L85 15L95 76L22 87Z', gray) +
    repeat(3, (i) => place(draw('M32 33H68L76 89H44Z', sky), 33 + 22 * i, 64 - i * 4, 47)) +
    water(88),
  rockarch: () =>
    draw('M6 91L12 41L28 18L56 11L84 28L96 89L66 93L68 55Q54 26 37 55L32 93Z', orange) +
    draw('M18 34L35 49M47 13L52 40M81 27L65 46M9 72L34 68'),
  paddleboard: () =>
    water(80) +
    draw('M5 60L83 56L95 52Q92 70 73 70H10Z', orange) +
    draw('M20 13L78 75', 'none', 5) +
    place(box(43, 34, 14, 33, blue), 75, 70, 86, -46),
  ropeswing: () =>
    draw('M7 83L13 12L85 17L83 26L33 29L26 83Z', brown) +
    draw('M64 23V71', 'none', 4, brown) +
    draw('M57 57H70M57 50H70', 'none', 5) +
    emoji('🌿', 85, 19, 26) +
    water(85),
  oilrig: () =>
    radio +
    draw('M46 33L16 45V59M42 20L82 27V59M29 75V95M69 76V95', 'none', 5) +
    box(8, 66, 83, 11, red) +
    water(87),
  radiotower: () => radio + waves + dot(50, 24, 8, red),
  ropeladder: () =>
    draw('M26 6Q17 30 26 58T26 94M76 6Q67 30 76 58T76 94', 'none', 5, brown) +
    repeat(5, (i) => box(20, 11 + i * 17, 60, 8, tan)),
  junglegym: () =>
    draw('M9 85Q50 -25 91 85ZM29 84Q50 -14 72 84ZM50 29V86M25 54H76M17 70H84', 'none', 5, blue),
  suspensionbridge: () =>
    draw('M25 13V86M75 13V86M6 69H94', 'none', 6, red) +
    draw('M4 62L25 19Q50 90 75 19L95 62M39 48V69M50 55V70M62 47V68', 'none', 3, red) +
    water(86),
  stonehenge: () =>
    hill +
    repeat(3, (i) =>
      place(
        box(20, 30, 20, 58, gray) + box(62, 30, 20, 58, gray) + box(12, 15, 77, 20, gray),
        21 + i * 29,
        i === 1 ? 43 : 56,
        i === 1 ? 70 : 50,
        i === 0 ? -10 : i * 5,
      ),
    ),
  mountrushmore: () =>
    travertine +
    repeat(4, (i) =>
      place(
        oval(50, 50, 22, 36, gray) + draw('M35 37H45M57 37H66M51 39L44 57H53M43 69H61', 'none', 4),
        19 + 21 * i,
        38 + 7 * (i % 2),
        46,
      ),
    ),
  tajmahal: () =>
    box(23, 49, 54, 36, white) +
    draw('M33 50Q17 35 50 11Q81 30 67 50Z', white) +
    draw('M39 85V66L50 55L61 66V85Z', sky) +
    draw('M11 85V29M89 85V29', 'none', 9, gray) +
    draw('M4 34L11 17L18 34ZM82 34L89 17L96 34Z', white),
  colosseum: () =>
    draw('M9 26Q49 6 64 14L69 38L91 46V81Q34 92 9 75Z', tan) +
    repeat(5, (i) => place(draw('M22 82V43Q49 -5 78 43V82Z', brown), 19 + 16 * i, i === 4 ? 64 : 63, 22)) +
    repeat(3, (i) => place(box(30, 23, 45, 55, brown), 20 + i * 16, 37 - i * 3, 23)),
  pharaoh: () =>
    draw('M31 82L9 92L19 31Q50 -7 81 31L91 92L69 82Z', blue) +
    repeat(4, (i) => draw('M16 ' + (40 + i * 12) + 'h69', 'none', 6, gold)) +
    oval(50, 52, 22, 29, tan) +
    dot(41, 47, 3) +
    dot(59, 47, 3) +
    box(44, 71, 12, 23, gold) +
    draw('M20 34H80', 'none', 6, gold) +
    dot(50, 30, 7, red),
  sarcophagus: () =>
    draw('M24 28Q49 -8 77 28L66 91H36Z', gold) +
    oval(50, 30, 17, 18, tan) +
    dot(43, 29, 3) +
    dot(57, 29, 3) +
    draw('M31 51L70 72M70 51L34 72M37 81H64', 'none', 6, blue),
  stonetablet: () =>
    draw('M10 84V24Q30 2 50 20Q70 2 90 24V84Z', gray) +
    draw('M50 19V83M20 32H37M20 46H37M20 60H37M61 32H78M61 46H78M61 60H78', 'none', 4),
  romanhelmet: () =>
    draw('M34 34Q43 -5 83 33L93 16Q31 -9 18 22Z', red) +
    draw('M15 48Q21 3 67 30L83 64L55 90L45 51L29 52L23 81Z', gold) +
    draw('M10 48H60M38 29L46 44', 'none', 5, brown),
  ninjastar: () => draw('M50 5L61 40L95 50L59 61L50 95L39 60L5 50L40 39Z', gray) + dot(50, 50, 8, white),
  paperparasol: () =>
    draw('M50 13V90', 'none', 6, brown) +
    draw('M5 49L50 12L95 49Q50 68 5 49Z', pink) +
    draw('M5 49L50 38L95 49M50 12L50 38L31 53M50 38L70 55'),
  bonsaitree: () =>
    draw('M29 87Q62 65 37 33L28 12Q52 16 49 37L71 21L60 44L63 73Z', brown) +
    oval(32, 23, 23, 12, green) +
    oval(71, 28, 20, 11, green) +
    oval(27, 54, 20, 9, green) +
    draw('M14 76H86L74 92H26Z', tan),
}
