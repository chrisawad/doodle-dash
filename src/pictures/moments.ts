import { circle, rect, emoji } from './shapes.ts'
import {
  ink, pink, red, orange, gold, green, mint, blue, sky, plum, brown, tan, gray, white,
  draw, box, dot, oval, place, repeat, water,
} from './tiles.ts'

const poster = box(15, 6, 70, 88, white, 5)
const head = (x: number, y: number) => dot(x, y, 8, tan)
const limbs = (d: string) => draw(d, 'none', 5)
const jumper = (color: string) => head(50, 22) + limbs('M22 21L50 43L78 21M50 59L27 80M50 59L74 80')
  + box(39, 32, 22, 30, color, 8)
const bar = draw('M11 91V43M89 91V43', 'none', 5) + draw('M7 47H93', 'none', 4, red)
const car = (color: string) => box(7, 4, 38, 18, color, 7) + box(15, 6, 19, 14, sky, 4)
const drop = (x: number, y: number) => draw(`M${x} ${y}q-16 22 0 22q16 0 0-22Z`, blue)

export const moments = {
  forkroad: () => draw('M37 94V61L14 37L4 45V7H42L33 18L50 38L67 18L58 7H96V45L86 37L63 61V94Z', blue)
    + emoji('❓', 50, 72, 30),
  alone: () => head(28, 66) + limbs('M28 75L14 92H37V80L48 93M19 84L37 80')
    + emoji('👥', 73, 20, 27) + draw('M7 94H57'),
  cast: () => dot(51, 21, 15, tan) + box(21, 38, 57, 54, blue, 14)
    + draw('M36 39L63 80L80 44M31 54L24 84L71 75', 'none', 5)
    + place(box(19, 40, 62, 20, white, 8) + draw('M29 41L38 59M46 41L55 59M62 41L71 59', 'none', 2, gray), 51, 76, 92, -12),
  firstaid: () => box(31, 10, 38, 36, gray) + box(8, 26, 84, 64, red, 10)
    + draw('M42 36H58V49H72V65H58V79H42V65H28V49H42Z', white, 0),
  xray: () => box(10, 6, 80, 88, '#284061') + draw('M50 16V83M22 27Q50 14 78 27', 'none', 6, white)
    + repeat(4, i => draw(`M25 ${37 + i * 11}q25 -8 50 0`, 'none', 5, sky)),
  eyechart: () => poster + draw('M61 16H39V40H61M39 28H56M27 66V50H41M27 58H39M60 67V50H72V59H60', 'none', 5)
    + repeat(5, i => box(24 + 11 * i, 77, 5, 6, ink)),
  braces: () => draw('M4 43Q50 5 96 43Q50 110 4 43Z', pink)
    + repeat(6, i => box(11 + 13 * i, 36, 13, 25, white, 6))
    + draw('M13 49H87', 'none', 4, gray) + repeat(6, i => box(14 + 13 * i, 45, 7, 8, blue)),
  bubbles: () => dot(26, 64, 20, sky) + dot(68, 32, 26, mint) + dot(75, 77, 11, plum)
    + draw('M15 63Q16 56 23 54M53 28Q56 18 66 17M70 76L73 73', 'none', 5, white),
  wand: () => limbs('M14 89L62 41') + draw('M68 4L74 23L95 25L78 38L83 59L65 48L46 59L51 38L35 25L57 23Z', gold)
    + draw('M10 39H30M20 29V49M64 77H84M74 67V87', 'none', 4, orange),
  well: () => draw('M21 74V29M79 74V29M12 43H88M50 43V55', 'none', 4, brown)
    + draw('M7 31L50 5L93 31Z', red) + box(15, 65, 70, 27, gray)
    + oval(50, 64, 35, 8, blue) + draw('M15 78H85M31 71V78M61 71V78M47 79V91'),
  plank: () => draw('M5 53H36L22 90H5Z', brown) + box(5, 47, 77, 8, tan)
    + place(jumper(blue), 63, 23, 55) + water(85) + draw('M54 82L68 64V83', gray),
  mermaidtail: () => draw('M6 12Q21 65 55 58Q88 35 42 17L68 4Q99 29 84 57Q76 74 51 76Q54 96 17 93Q24 72 31 72Q10 68 6 42Z', mint)
    + draw('M54 24Q66 41 79 17M59 39Q73 56 89 35M53 57Q65 73 75 60'),
  trapdoor: () => draw('M7 87L27 47H92L72 87Z', brown) + draw('M18 81L32 54H83L68 81Z', ink)
    + draw('M27 47L37 9H94L92 47Z', tan) + draw('M48 22Q61 4 75 22M33 37H92'),
  missing: () => poster + dot(50, 34, 17, gray) + draw('M25 71Q50 31 75 71Z', gray)
    + emoji('❓', 50, 35, 21) + limbs('M29 82H71'),
  moat: () => oval(50, 71, 46, 20, blue) + oval(50, 67, 32, 14, green)
    + emoji('🏰', 50, 42, 54) + draw('M43 67H57L66 94H34Z', tan),
  timecapsule: () => draw('M3 55H97V94H3Z', brown, 0) + box(28, 36, 44, 50, gray, 12)
    + box(25, 31, 50, 12, blue) + emoji('🕰️', 50, 64, 32) + draw('M50 4V24L41 15M50 24L59 15'),
  sos: () => rect(5, 6, 90, 87, tan) + water(19)
    + draw('M30 46Q10 36 13 58L29 64Q36 83 12 76M88 46Q68 36 71 58L87 64Q94 83 70 76', 'none', 5, brown)
    + oval(50, 61, 10, 17, 'none', brown),
  subwaymap: () => poster + draw('M25 17V48L69 82', 'none', 6, blue) + draw('M74 19L43 50V83', 'none', 6, red)
    + draw('M25 72L63 34H75', 'none', 5, green) + dot(25, 33, 5, white) + dot(43, 62, 6, white) + dot(59, 34, 5, white),
  detour: () => draw('M8 78V34L32 12L82 12V5L96 18L82 31V23H38L20 40V78Z', blue)
    + draw('M48 90V68M85 90V68', 'none', 6) + box(38, 48, 56, 25, gold)
    + draw('M39 71L55 49M58 71L74 49M77 71L92 49', 'none', 5),
  parking: () => rect(4, 4, 92, 92, gray) + car(blue) + place(car(green), 50, 122, 100)
    + place(car(red), 88, 75, 100, -27) + draw('M70 29Q72 54 22 49L33 40M22 49L31 59', 'none', 4),
  bump: () => draw('M5 80H30Q50 33 70 80H95', gold, 5) + place(emoji('🚗'), 40, 35, 65, 18),
  fireescape: () => box(10, 5, 60, 88, tan) + box(20, 15, 22, 19, sky) + box(20, 51, 22, 19, sky)
    + limbs('M15 37H92L45 73H92M81 73V94M63 73V94M63 84H81') + draw('M68 22H92V37M78 22V36'),
  threelegs: () => place(jumper(pink), 35, 51, 85) + place(jumper(blue), 67, 51, 85) + box(40, 70, 20, 10, gold),
  sackrace: () => place(jumper(blue), 40, 40, 93, 12)
    + draw('M18 45L77 53L63 92L16 85Z', tan) + draw('M27 61L46 67M41 78L56 74M79 76L92 67M79 87H93'),
  vault: () => bar + draw('M34 91Q6 29 48 24', 'none', 4, brown) + place(jumper(blue), 52, 24, 60, 130),
  highjump: () => bar + place(jumper(pink), 48, 26, 64, 70) + box(14, 77, 72, 16, blue, 8),
  longjump: () => box(9, 75, 83, 14, tan) + place(jumper(red), 52, 36, 80, -22) + draw('M8 64Q23 42 33 38M77 50L92 68'),
  zipline: () => limbs('M4 7L96 41M54 25L48 42') + dot(54, 25, 7, red) + place(jumper(blue), 44, 61, 76, 19),
  tightrope: () => draw('M3 76Q50 87 97 76M10 41H90', 'none', 4, brown) + place(jumper(plum), 50, 53, 90),
  handstand: () => place(jumper(green), 50, 51, 114, 180) + draw('M7 86H93'),
  trapeze: () => draw('M21 4V35H79V4M50 35L70 56L53 71M50 35L30 56L47 71', 'none', 4) + head(50, 82)
    + draw('M26 89L50 68L74 89', 'none', 6, red),
  golfhole: () => oval(51, 74, 45, 18, green) + oval(62, 73, 17, 6, ink)
    + draw('M67 73V8L94 19L67 31', red) + dot(51, 67, 8, white) + draw('M8 41Q34 22 44 49'),
  podium: () => box(6, 60, 29, 27, gray) + box(35, 46, 30, 41, gold) + box(65, 67, 29, 20, brown)
    + draw('M45 62L51 56V76M44 77H58', 'none', 4) + emoji('🏆', 50, 23, 35),
  abc: () => box(4, 22, 92, 55, sky)
    + draw('M12 64L23 36L34 64M16 54H29M42 35V64Q73 64 55 49Q71 35 42 35M42 49H55M88 36C62 31 62 69 88 63', 'none', 5),
  lemonadestand: () => draw('M16 61V26M84 61V26', 'none', 5, brown)
    + box(9, 58, 82, 35, tan) + draw('M4 28L17 6H83L96 28Z', gold)
    + emoji('🍋', 46, 74, 32) + emoji('🥤', 69, 43, 25),
  oven: () => box(10, 8, 80, 84, gray) + dot(25, 22, 6, red) + dot(45, 22, 6, white)
    + box(20, 35, 60, 45, ink) + box(26, 41, 48, 8, gray) + emoji('🍪', 50, 64, 24),
  burnt: () => draw('M28 92V59C-11 29 109 29 72 59V92Z', brown)
    + box(35, 49, 30, 36, ink, 9) + draw('M40 30Q19 18 42 6M59 30Q82 19 61 6', 'none', 5, gray),
  spilled: () => oval(66, 75, 29, 15, white, blue) + draw('M9 41L52 22L72 66L30 78Z', sky)
    + draw('M9 41L24 19L61 9L52 22Z', blue) + draw('M53 23L61 9L78 49L72 66', white)
    + box(60, 57, 16, 12, blue) + circle(65, 71, 6, white),
  icebar: () => box(9, 49, 82, 30, brown, 11) + box(9, 33, 82, 28, white, 9)
    + box(9, 16, 82, 31, brown, 10) + repeat(6, i => dot(24 + (i % 3) * 26, i < 3 ? 26 : 37, 3)),
  leak: () => draw('M8 42H57Q82 42 82 64H60Q60 56 52 56H8Z', gray)
    + limbs('M36 41V20M20 20H52') + box(29, 27, 14, 15, gray) + drop(71, 70),
  broken: () => box(10, 8, 80, 84, brown) + box(17, 15, 66, 70, sky)
    + draw('M17 15L38 37L61 40L83 24M50 49L42 68L24 85M63 54L83 75M55 39L65 15')
    + draw('M34 31L55 39L70 32L63 52L72 64L50 61L37 71L41 52L29 43L43 44Z', white),
  wings: () => draw('M44 50Q19 3 3 16Q11 68 37 66L22 58M56 50Q81 3 97 16Q89 68 63 66L78 58', white),
  butterflies: () => draw('M36 7Q42 44 24 42Q8 48 13 76Q16 95 38 91Q87 90 89 39Q88 16 56 23L50 7Z', pink)
    + emoji('🦋', 55, 54, 36),
}
