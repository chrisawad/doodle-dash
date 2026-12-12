import type { Action, Difficulty, Game } from './game.ts'
export type Role = 0 | 1 | 'tv' | 'mirror'
export type Stroke = { color: string; width: number; points: number[] } // hex #rrggbb, width 1..100, x,y pairs in [0,1000] x [0,750]
export type Ink =
  | { type: 'stroke'; stroke: Stroke }
  | { type: 'extend'; points: number[] }
  | { type: 'undo' }
  | { type: 'clear' }
export type Join =
  | { type: 'create'; name: string; difficulty: Difficulty; rounds: number }
  | { type: 'join'; code: string; name: string }
  | { type: 'watch'; code: string }
  | { type: 'mirror' }
  | { type: 'resume'; code: string; token: string }
export type Request =
  | Join
  | { type: 'action'; action: Action }
  | { type: 'ink'; ink: Ink }
  | { type: 'publish'; now?: number; game: Game | null; strokes: Stroke[] } // mirror sends on phase change or reconnect
  | { type: 'replay' }
  | { type: 'leave' }
export type Response =
  | { type: 'welcome'; code: string; role: Role; token: string }
  | { type: 'state'; game: Game | null; strokes: Stroke[]; now: number }
  | { type: 'presence'; players: [boolean, boolean]; viewers: number }
  | { type: 'ink'; ink: Ink } // all except sender
  | { type: 'miss'; text: string } // wrong guess (to both players)
  | { type: 'error'; message: string; fatal: boolean }
