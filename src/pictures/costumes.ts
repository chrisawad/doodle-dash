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
} from './tiles.ts'
import { emoji, circle } from './shapes.ts'

const colors = [red, orange, gold, green, blue, plum]
const cushion = (x: number, y: number, c: string) => box(x, y, 30, 20, c, 8)
const bow = draw('M49 15Q19 -5 26 22L49 20Q72 41 75 7Q59 4 49 15Z', red) + dot(50, 17, 6, red)
const stocking =
  draw('M38 18H80V70Q78 92 55 92H23C3 89 3 64 24 59L38 56Z', red) + box(28, 10, 60, 20, white, 6)
const loops = (color: string) => repeat(10, (i) => place(dot(50, 13, 11, color), 50, 50, 90, 36 * i))
const spot = (i: number) =>
  place(
    draw('M27 28Q48 1 74 35T64 80Q19 99 27 28Z', ink),
    [24, 63, 37, 16, 74, 47, 83][i],
    [20, 29, 53, 76, 80, 85, 47][i],
    [45, 60, 44, 30, 46, 25, 31][i],
    i * 36,
  )
export const costumes = {
  stringlights: () =>
    draw('M5 8Q50 68 95 8') +
    repeat(
      6,
      (i) =>
        draw('M' + (10 + i * 16) + ' ' + (15 + i * (5 - i) * 3.8) + 'v15', 'none', 5) +
        oval(10 + i * 16, 42 + i * (5 - i) * 3.8, 7, 13, colors[i]),
    ),
  streamers: () =>
    repeat(4, (i) =>
      place(
        draw('M50 7C80 7 20 39 50 39S23 68 50 68S25 91 50 91', 'none', 8, colors[i]),
        16 + 22 * i,
        50,
        87,
        i % 2 ? 5 : -6,
      ),
    ),
  easteregg: () =>
    draw('M50 6C86 6 109 95 50 95S14 6 50 6Z', plum) +
    draw('M19 41L34 51L49 41L65 51L80 41L83 55L65 67L50 56L33 67L17 55Z', gold) +
    dot(50, 24, 6, pink) +
    dot(50, 78, 6, mint),
  santahat: () =>
    draw('M12 66Q27 -22 87 42L79 52L64 40L77 69Z', red) +
    box(7, 62, 74, 22, white, 10) +
    dot(84, 49, 11, white),
  sleigh: () =>
    draw('M29 71V83M65 73V83M10 83H80Q96 83 92 70', 'none', 5, brown) +
    draw('M8 23H26Q27 53 49 46H78L89 35Q92 68 74 74H21Z', red) +
    draw('M27 62H67', 'none', 5, gold),
  christmasstocking: () => stocking + emoji('⭐', 55, 53, 26),
  wreath: () => loops(green) + repeat(7, (i) => place(dot(48, 15, 4, red), 50, 50, 86, i * 52)) + bow,
  ornament: () =>
    draw('M46 22Q28 4 51 5Q72 4 54 21') +
    box(38, 17, 24, 13, gold) +
    dot(50, 60, 33, red) +
    draw('M18 54H82V65H18Z', gold) +
    emoji('⭐', 50, 59, 29),
  unicornhorn: () =>
    draw('M50 5L75 85Q50 99 26 85Z', gold) +
    draw('M35 56L61 44L66 57L30 73Z M41 32L55 23L59 33L38 43Z', pink) +
    emoji('✨', 75, 26, 31),
  squirreltail: () =>
    draw('M69 89C16 86 11 37 32 16C64 -8 103 35 76 48Q69 25 53 38Q39 65 69 89Z', brown) +
    draw('M63 87Q11 48 44 20', 'none', 6, tan),
  snailtrail: () => draw('M8 81Q28 60 48 75T86 70', 'none', 7, blue) + emoji('🐌', 68, 52, 53),
  knighthelmet: () =>
    draw('M50 28Q26 9 8 24Q14 -2 51 7L59 27Z', red) +
    draw('M20 70V46A31 29 0 0 1 82 46V71L50 93Z', gray) +
    draw('M21 45H84V58H21Z', ink) +
    draw('M39 65V76M50 65V84M61 65V76', 'none', 4),
  giant: () => emoji('🧍', 38, 47, 88) + emoji('🏠', 79, 78, 30),
  pouch: () =>
    draw('M34 30L26 8L48 15L70 9L63 32C103 75 80 90 49 90S-2 71 34 30Z', tan) +
    box(28, 26, 41, 10, brown) +
    draw('M56 36L79 46M63 34L86 27'),
  nursehat: () =>
    draw('M22 78L6 33Q44 1 94 33L78 78Z', white) +
    draw('M50 28V62M33 45H67', 'none', 10, red) +
    draw('M22 68H78', 'none', 5, blue),
  pillowfort: () =>
    draw('M13 81L50 15L87 81Z', plum) +
    draw('M31 81L50 45L69 81Z', ink) +
    cushion(7, 59, pink) +
    cushion(3, 73, blue) +
    cushion(65, 57, gold) +
    cushion(66, 73, pink) +
    cushion(34, 15, sky),
  scratchpost: () =>
    box(12, 80, 76, 10, brown) +
    box(35, 18, 30, 62, tan) +
    repeat(7, (i) => draw('M36 ' + (21 + 8 * i) + 'l28 4', 'none', 3, brown)) +
    box(21, 7, 57, 12, brown) +
    draw('M77 15V43') +
    dot(77, 51, 9, red),
  horsesaddle: () =>
    draw('M10 20H28Q45 45 66 31L73 14H87L83 51L66 59L42 80H22V56L11 49Z', brown) +
    draw('M43 47L73 44L63 75', 'none', 5) +
    box(54, 70, 21, 16, gray, 7),
  cowspots: () => box(6, 7, 88, 87, white, 14) + repeat(7, spot),
  wasp: () =>
    oval(41, 30, 12, 23, sky) +
    oval(58, 31, 10, 24, sky) +
    draw('M60 47L94 68Q83 87 47 66Z', gold) +
    draw('M66 54L57 70M80 61L73 74', 'none', 6) +
    dot(45, 55, 13) +
    dot(23, 52, 14, gold) +
    dot(17, 48, 3) +
    draw('M20 38L14 22M32 40L36 19'),
  cowtail: () =>
    draw('M19 10Q61 9 60 65', 'none', 12) +
    draw('M19 10Q61 9 60 65', 'none', 6, white) +
    draw('M60 53Q80 72 64 95L59 83L49 88Q41 73 60 53Z', ink),
  leopardspots: () =>
    box(6, 7, 88, 87, orange, 15) +
    repeat(7, spot) +
    repeat(7, (i) =>
      circle([23, 62, 36, 16, 74, 48, 83][i], [23, 30, 54, 77, 80, 84, 47][i], i === 1 ? 9 : 4, brown),
    ),
  wig: () =>
    draw('M10 85C-10 -23 109 -17 91 86L69 90L73 47Q53 41 47 23Q38 47 24 46L33 90Z', plum) +
    draw('M12 66Q6 21 40 13M60 17Q95 29 80 74', 'none', 4, white),
  hulaskirt: () =>
    draw('M31 24H69L93 87L73 80L61 91L49 83L34 89L24 80L6 88Z', green) +
    draw('M38 34L25 79M46 32L39 73M55 32L61 77M63 33L76 76') +
    repeat(5, (i) => emoji('🌺', 26 + i * 12, 24, 18)),
}
