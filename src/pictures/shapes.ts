// Illustration coordinates use a 100 × 100 tile. All inputs come from the artwork here.
export function emoji(symbol: string, x = 50, y = 50, size = 76) {
  return `<text x="${x}" y="${y + size * 0.34}" font-size="${size}" text-anchor="middle">${symbol}</text>`
}

export function line(x1: number, y1: number, x2: number, y2: number, stroke = '#292442', width = 4) {
  return path(`M${x1} ${y1}L${x2} ${y2}`, 'none', stroke, width)
}

export function circle(cx: number, cy: number, r: number, fill: string, stroke = 'none', width = 3) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
}

export function rect(x: number, y: number, w: number, h: number, fill: string, radius = 0, stroke = 'none', width = 3) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
}

export function path(d: string, fill = 'none', stroke = '#292442', width = 4) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
}
