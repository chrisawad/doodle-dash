import { useId } from 'react'
import logo from '../public/wordmark.svg?inline'
import pencil from '../public/pencil.svg?inline'
import planet from '../public/planet.svg?inline'
import plane from '../public/plane.svg?inline'
import ghost from '../public/ghost.svg?inline'

export function Brand() {
  return (
    <img
      className="brand"
      width="624"
      height="140"
      src={logo}
      fetchPriority="high"
      alt="Doodle Dash"
    />
  )
}
export function Face({ player }: { player: number }) {
  return (
    <svg
      className="face"
      aria-hidden="true"
      viewBox="0 0 48 48"
      stroke="currentColor"
      strokeWidth="2.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {player % 2 === 0 ? (
        <>
          <path
            d="M6 31Q3 22 8 15Q13 6 23 7C34 5 44 14 43 26Q42 44 24 43Q10 43 6 31Z"
            fill={['#b59bff', '#91e5ca', '#ffda48', '#8bc8ff'][player / 2]}
          />
          <path d="M24 7C17-1 14 5 20 6Q24 8 28 2" fill="none" />
          <path d="M17 23V25M30 23V25" strokeWidth="3.4" />
          <path d="M19.5 31Q24 36 28.5 31" fill="none" />
        </>
      ) : (
        <>
          <path
            d="M5 25L7 10Q8 4 12 7L20 13Q25 12 30 13L38 7Q42 4 42 10L44 27C46 48 2 48 5 25Z"
            fill={['#ff94ab', '#ffb46e', '#a6df79', '#ebb7ff'][(player - 1) / 2]}
          />
          <path d="M17 24V25M32 24V25" strokeWidth="3.4" />
          <path d="M20 30Q22 34 24.5 30Q27 34 29 30" fill="none" strokeWidth="2.2" />
        </>
      )}
      <path d="M11 29H14M34 29H37" stroke="#fa6375" strokeWidth="3.2" />
    </svg>
  )
}

export function Star() {
  return (
    <svg className="star" aria-hidden="true" viewBox="0 0 28 28">
      <path
        d="M13 3Q14 .5 15.5 3L18.5 9 25 10Q28 10 26 12L21 17 22 24Q22 26 20 25L14 22 8 25Q5.5 26 6 23L7 17 2 12Q0 10 3 10L10 9Z"
        fill="#ffda48"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Doodles() {
  const star = useId()
  return (
    <div className="doodles" aria-hidden="true">
      <svg width="0" height="0">
        <defs>
          <path
            id={star}
            d="M26 1Q28 22 45 26Q28 28 24 48Q22 30 3 26Q22 23 26 1Z"
            stroke="#202031"
            strokeWidth="3.3"
            strokeLinejoin="round"
          />
        </defs>
      </svg>
      <div className="flank left">
        <img src={pencil} alt="" width="260" height="304" className="pencil" />
        <img src={planet} alt="" width="206" height="143" className="planet" />
        <svg className="spark1" viewBox="0 0 58 60" fill="#ffdc4c">
          <use href={'#' + star} />
        </svg>
        <svg className="spark2" viewBox="0 0 58 60" fill="#b498ff">
          <use href={'#' + star} />
        </svg>
        <svg className="swirl" viewBox="0 0 130 70" fill="none">
          <path d="M3 47Q35 -5 44 34T83 33T126 17" stroke="#202031" strokeWidth="5" strokeLinecap="round" />
        </svg>
        <svg className="small-x" viewBox="0 0 30 30">
          <path d="M6 4L24 26M26 6L4 24" stroke="#202031" strokeWidth="4.8" strokeLinecap="round" />
        </svg>
      </div>
      <div className="flank right">
        <img src={plane} alt="" width="232" height="195" className="plane" />
        <img src={ghost} alt="" width="220" height="218" className="ghost" />
        <svg className="spark3" viewBox="0 0 58 60" fill="#ffdc4c">
          <use href={'#' + star} />
        </svg>
        <svg className="spark4" viewBox="0 0 58 60" fill="#fff">
          <use href={'#' + star} />
        </svg>
        <svg className="heart" viewBox="0 0 64 58">
          <path
            d="M31 53C-21 24 12-13 31 13C51-10 84 21 31 53Z"
            fill="#ff8faa"
            stroke="#202031"
            strokeWidth="4.7"
            strokeLinejoin="round"
          />
          <path d="M12 21Q12 14 18 14" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </svg>
        <svg className="zig" viewBox="0 0 104 64">
          <path
            d="M5 42L34 14L40 55L70 17L91 47"
            stroke="#202031"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )
}
