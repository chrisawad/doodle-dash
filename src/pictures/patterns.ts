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
  white,
  draw,
  box,
  dot,
  oval,
  place,
  repeat,
} from './tiles.ts'
import { emoji, circle, rect } from './shapes.ts'

const colors = [red, orange, gold, green, blue, plum]
const polygon = (sides: number, fill: string) => {
  const points = Array.from({ length: sides }, (_, i) => {
    const angle = (2 * Math.PI * (i + (sides % 2 ? 0 : 0.5))) / sides
    return [50 + 43 * Math.sin(angle), 50 - 43 * Math.cos(angle)].map(Math.round).join(' ')
  })
  return draw('M' + points.join('L') + 'Z', fill)
}
const checks =
  box(10, 10, 80, 80, white, 0) +
  repeat(64, (i) =>
    rect(10 + (i % 8) * 10, 10 + Math.floor(i / 8) * 10, 10, 10, (Math.floor(i / 8) + i) % 2 ? ink : white),
  )
const zig = 'M7 71L29 27L50 71L71 27L93 71'
export const patterns = {
  colorwheel: () =>
    repeat(6, (i) => place(draw('M50 50V8A42 42 0 0 1 86.4 29Z', colors[i], 2), 50, 50, 100, i * 60)) +
    dot(50, 50, 12, white),
  paintsplash: () =>
    draw(
      'M40 35Q15 5 31 46Q-6 35 23 52Q0 79 39 67Q42 101 53 69Q79 100 70 62Q114 63 74 46Q95 12 62 30Q60 -7 40 35Z',
      plum,
      2,
    ) +
    dot(17, 23, 7, plum) +
    dot(85, 78, 5, plum),
  rainbowstripes: () => repeat(6, (i) => rect(8, 14 + i * 12, 84, 12, colors[i])),
  zigzag: () => draw(zig, 'none', 8, plum),
  dottedline: () => repeat(6, (i) => dot(10 + i * 16, 50, 5, red)),
  curvedline: () => draw('M10 70Q50 -22 90 70', 'none', 8, blue),
  wavyline: () => draw('M8 50Q18 15 29 50T50 50T71 50T92 50', 'none', 7, green),
  loop: () => draw('M6 71C95 71 67 16 46 20S9 78 94 74', 'none', 7, pink),
  plussign: () => draw('M50 15V85M15 50H85', 'none', 15, green),
  minussign: () => draw('M15 50H85', 'none', 15, red),
  equalsign: () => draw('M15 35H85M15 65H85', 'none', 12, blue),
  halfcircle: () => draw('M8 69A42 42 0 1 1 92 69Z', orange),
  hexagon: () => polygon(6, gold),
  pentagon: () => polygon(5, mint),
  octagon: () => polygon(8, red),
  cube: () =>
    draw('M12 26L50 8L88 26V74L50 92L12 74Z', blue) +
    draw('M12 26L50 44L88 26L50 8Z', sky) +
    draw('M12 26L50 44V92L12 74Z', plum),
  cone: () => draw('M14 75L50 6L86 75Z', gold) + oval(50, 75, 36, 12, orange),
  cylinder: () => draw('M20 19H80V78Q50 99 20 78Z', green) + oval(50, 19, 30, 11, mint),
  checkerboard: () => checks,
  stripes: () => repeat(5, (i) => rect(8 + 17 * i, 13, 10, 74, blue)),
  polkadots: () => repeat(16, (i) => dot(18 + (i % 4) * 21, 18 + Math.floor(i / 4) * 21, 7, pink)),
  zigzagroad: () => draw(zig, 'none', 15) + draw(zig, 'none', 3, gold),
  checkered: () => draw('M20 9V93', 'none', 6) + place(checks, 54, 41, 80),
  powerbutton: () => dot(50, 50, 41, ink) + draw('M50 20V51M32 29A28 28 0 1 0 68 29', 'none', 7, mint),
  heartballoon: () => draw('M50 50Q63 64 51 74T49 95') + emoji('❤️', 50, 34, 60),
  bubblewrap: () =>
    box(8, 11, 84, 78, sky) +
    repeat(
      16,
      (i) =>
        dot(21 + (i % 4) * 19, 21 + Math.floor(i / 4) * 19, 8, blue) +
        circle(19 + (i % 4) * 19, 19 + Math.floor(i / 4) * 19, 3, white),
    ),
}
