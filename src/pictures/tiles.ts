import { circle, path, rect } from './shapes.ts'

export const ink = '#292442'
export const pink = '#ff8fa9', red = '#fa575e', orange = '#ff9c39', gold = '#ffdc57'
export const green = '#72cf84', mint = '#97efcf', blue = '#69bcf6', sky = '#beebff'
export const plum = '#b798ff', brown = '#b87545', tan = '#f6c888', gray = '#b6c6d6', white = '#fff'

// Draw these tiny objects in the same 100 unit square as the original clues.
export const draw = (d: string, fill = 'none', width = 3, stroke = ink) => path(d, fill, stroke, width)
export const box = (x: number, y: number, w: number, h: number, fill: string, r = 3) => rect(x, y, w, h, fill, r, ink)
export const dot = (x: number, y: number, r: number, fill = ink) => circle(x, y, r, fill, ink, fill === ink ? 0 : 3)
export const oval = (x: number, y: number, w: number, h: number, fill: string, stroke = ink) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`
export const place = (art: string, x: number, y: number, size: number, rotation = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${size / 100}) translate(-50 -50)">${art}</g>`
export const repeat = (count: number, item: (index: number) => string) => Array.from({ length: count }, (_, i) => item(i)).join('')
export const water = (y = 78) => draw(`M5 ${y}q7 8 15 0t15 0t15 0t15 0t15 0t15 0`, 'none', 5, '#369ede')
export const hill = draw('M4 84Q34 3 96 84Z', green)
export const sun = (x: number, y: number) => dot(x, y, 11, gold)
export const tire = (x: number, y: number, r = 9) => dot(x, y, r) + circle(x, y, r / 2, gray)
