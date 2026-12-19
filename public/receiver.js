// A standalone Google Cast Web Receiver. Only the sender can advance a turn.
// Invite images are generated on the sender. No QR service sees room codes.
(() => {
  const namespace = 'urn:x-cast:com.doodledash.display'
  const byId = (id) => document.getElementById(id)
  const prompt = byId('prompt')
  const replayCue = byId('replay')
  const celebration = byId('celebration')
  const svg = (tag) => document.createElementNS('http://www.w3.org/2000/svg', tag)
  const board = svg('svg')
  board.id = 'board'
  board.setAttribute('viewBox', '0 0 1000 750')
  board.setAttribute('role', 'img')
  board.setAttribute('aria-label', 'Live drawing')
  board.style.cssText = 'display:none;width:100%;height:auto;background:white'
  prompt.parentNode.insertBefore(board, prompt)
  const score = document.querySelector('dl')
  const invitation = byId('invite')
  const image = byId('qr')
  let drawing = false
  let deadline = null
  let duration = 60
  let strokes = []
  let replayTurn = null
  let replaySpeed = 8
  let replayTimer

  // The winner remains visible even if animations are disabled on the TV.
  if (celebration) {
    const colors = ['#ff739a', '#9369f5', '#27b999', '#ffab21', '#389fea']
    for (let i = 0; i < 30; i++) {
      const piece = document.createElement('i')
      piece.style.left = (i * 37 % 100) + '%'
      piece.style.background = colors[i % colors.length]
      piece.style.animationDelay = (i * 89 % 680) + 'ms'
      piece.style.setProperty('--wind', (i % 2 ? 1 : -1) * (2 + i % 8) + 'vmin')
      byId('confetti').appendChild(piece)
    }
  }

  // Retain completed strokes. TV browsers can suspend animation callbacks or
  // lose canvas surfaces while still delivering Cast messages and timers.
  function shape({ points, color, width }) {
    if (points.length === 2) {
      const dot = svg('circle')
      dot.setAttribute('cx', points[0])
      dot.setAttribute('cy', points[1])
      dot.setAttribute('r', width / 2)
      dot.setAttribute('fill', color)
      return dot
    }
    const line = svg('path')
    line.setAttribute('stroke', color)
    line.setAttribute('fill', 'none')
    line.setAttribute('stroke-linecap', 'round')
    line.setAttribute('stroke-linejoin', 'round')
    line.setAttribute('stroke-width', width)
    trace(line, points)
    return line
  }

  // Match the phone's midpoint curves, including the final straight segment.
  function trace(line, points) {
    let d = 'M' + points[0] + ' ' + points[1]
    for (let i = 2; i < points.length - 2; i += 2) {
      const x = points[i], y = points[i + 1]
      d += 'Q' + x + ' ' + y + ' ' + (x + points[i + 2]) / 2 + ' ' + (y + points[i + 3]) / 2
    }
    line.setAttribute('d', d + 'L' + points[points.length - 2] + ' ' + points[points.length - 1])
  }

  function replaceBoard(snapshot) {
    strokes = snapshot
    const lines = document.createDocumentFragment()
    for (const item of strokes) lines.appendChild(shape(item))
    board.textContent = ''
    board.appendChild(lines)
  }

  // Use elapsed time so a throttled TV skips straight to the right point.
  // Only the current path changes between ticks. Dots and erasers stay in order.
  function replayDrawing(drawingMs) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return
    // Earlier senders don't include a turn duration.
    const playback = Number.isFinite(drawingMs) && drawingMs >= 0 ? Math.max(1, drawingMs / replaySpeed) : 3000
    let total = 0
    const ends = strokes.map(({ points }, i) => {
      board.children[i].style.visibility = 'hidden'
      const start = total
      for (let j = 2; j < points.length; j += 2) {
        total += Math.hypot(points[j] - points[j - 2], points[j + 1] - points[j - 1])
      }
      if (total === start) total += 20
      return total
    })
    const start = performance.now()
    let index = 0
    let previous = 0
    function advance() {
      // Hold the finished picture for 1.2 seconds before looping.
      const elapsed = (performance.now() - start) % (playback + 1200)
      const position = reduced.matches ? total : total * Math.min(1, elapsed / playback)
      if (position < previous) {
        for (const line of board.children) line.style.visibility = 'hidden'
        index = 0
      }
      previous = position
      while (index < ends.length) {
        const line = board.children[index]
        line.style.visibility = ''
        if (position < ends[index]) {
          if (line.localName === 'path') {
            const from = index ? ends[index - 1] : 0
            line.setAttribute('pathLength', 1)
            line.setAttribute('stroke-dasharray', (position - from) / (ends[index] - from) + ' 2')
          }
          return
        }
        line.removeAttribute('stroke-dasharray')
        index++
      }
      if (reduced.matches) clearInterval(replayTimer)
    }
    replayTimer = setInterval(advance, 33)
    advance()
  }

  // Probe visible geometry only on request. A nonempty array alone cannot
  // establish that anything reached the screen. Return no points or colors.
  function hasVisibleInk() {
    if (!prompt.hidden || !board.childElementCount) return false
    const matrix = board.getScreenCTM()
    if (!matrix) return false
    for (let i = strokes.length - 1; i >= 0; i--) {
      if (strokes[i].color.toLowerCase() === '#ffffff') continue
      const line = board.children[i]
      const point = board.createSVGPoint()
      if (line.localName === 'circle') {
        point.x = strokes[i].points[0]
        point.y = strokes[i].points[1]
      } else {
        const center = line.getPointAtLength(line.getTotalLength() / 2)
        point.x = center.x
        point.y = center.y
      }
      const screen = point.matrixTransform(matrix)
      if (document.elementFromPoint(screen.x, screen.y) === line) return true
    }
    return false
  }

  function validBoard(snapshot) {
    return Array.isArray(snapshot) && snapshot.length <= 3000 && snapshot.every(validStroke)
  }
  function points(values) {
    return Array.isArray(values) && values.length > 0 && values.length <= 120000 &&
      values.length % 2 === 0 && values.every((n, i) => Number.isFinite(n) && n >= 0 && n <= (i % 2 ? 750 : 1000))
  }
  function validStroke(item) {
    return item && points(item.points) && Number.isFinite(item.width) && item.width > 0 &&
      item.width <= 100 && /^#[0-9a-f]{6}$/i.test(item.color)
  }
  function applyInk(change) {
    if (!drawing || !change) return
    const last = strokes[strokes.length - 1]
    if (change.type === 'stroke' && validStroke(change.stroke) && strokes.length < 3000) {
      strokes.push(change.stroke)
      board.appendChild(shape(change.stroke))
    } else if (change.type === 'extend' && last && points(change.points)) {
      if (last.points.length + change.points.length > 120000) return
      for (const value of change.points) last.points.push(value)
      const line = board.lastElementChild
      if (line.localName === 'circle') board.replaceChild(shape(last), line)
      else trace(line, last.points)
    } else if (change.type === 'clear') replaceBoard([])
    else if (change.type === 'undo' && last) {
      strokes.pop()
      board.removeChild(board.lastElementChild)
    }
  }

  function tick() {
    const remaining = deadline === null ? null : Math.max(0, Math.ceil((deadline - performance.now()) / 1000))
    const value = remaining === null ? '' : Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0')
    if (byId('clock').textContent !== value) byId('clock').textContent = value
    if (remaining !== null) byId('time-left').style.transform = 'scaleX(' + Math.min(1, remaining / duration) + ')'
    byId('turn').classList.toggle('urgent', remaining !== null && remaining <= 10)
  }
  setInterval(tick, 200)

  function validImage(data) {
    if (typeof data !== 'string' || data.length < 54 || data.length > 256000 || (data.length - 22) % 4 !== 0 ||
      !/^data:image\/png;base64,iVBORw0KGgoAAAANSUhEUg[A-Za-z0-9+/]+={0,2}$/.test(data)) return false
    // Check the PNG header before allowing the browser to decode the image.
    const header = atob(data.slice(22, 54))
    if (header.length < 24) return false
    const bytes = new DataView(Uint8Array.from(header, (c) => c.charCodeAt(0)).buffer)
    const width = bytes.getUint32(16)
    return width >= 64 && width <= 2048 && width === bytes.getUint32(20)
  }

  function zoomInvite(enlarged) {
    invitation.setAttribute('aria-pressed', String(enlarged))
    byId('zoom-hint').textContent = enlarged ? 'Tap to return' : 'Tap to enlarge'
  }
  document.addEventListener('click', (event) => {
    if (invitation.getAttribute('aria-pressed') === 'true') zoomInvite(false)
    else if (invitation.contains(event.target)) zoomInvite(true)
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') zoomInvite(false)
  })

  function showInvite(code, qr, waiting) {
    if (typeof code !== 'string' || !/^[A-Z2-9]{5}$/.test(code) || !validImage(qr)) {
      invitation.hidden = true
      zoomInvite(false)
      image.removeAttribute('src')
      byId('code').textContent = ''
      return
    }
    if (byId('code').textContent !== code) zoomInvite(false)
    if (image.getAttribute('src') !== qr) image.src = qr
    byId('code').textContent = code
    invitation.classList.toggle('waiting', waiting)
    invitation.hidden = false
  }
  image.onerror = () => showInvite()

  function publish({ game, strokes: snapshot, now, invite, qr, music }) {
    if (!validBoard(snapshot)) return
    const fun = game && game.fun === true
    if (game) {
      const { names, scores, earned } = game
      if (!Array.isArray(names) || !names.every((name) => typeof name === 'string') ||
        ![scores, earned].every((values) => Array.isArray(values) &&
          values.length === names.length && values.every(Number.isSafeInteger))) return
      if (fun) {
        if (names.length || game.rounds !== 0 || game.phase === 'finished' ||
          (game.queue !== undefined && (!Array.isArray(game.queue) || game.queue.length)) ||
          !Number.isSafeInteger(game.turn) || game.turn < 0) return
      } else if (names.length < 2 || names.length > 8) return
    }
    showInvite(fun ? undefined : invite, qr, !game)
    const phase = game && game.phase
    musicInGame = ['handoff', 'choose', 'drawing', 'result'].includes(phase)
    setMusic(music === true)
    const result = phase === 'result'
    const finished = phase === 'finished'
    // Only the correct guesser and the artist earned points this turn.
    const guesser = result && game.correct && !fun
      ? game.earned.findIndex((points, i) => i !== game.turn % game.names.length && points > 0) : -1
    const banner = byId('round-winner')
    if (banner) {
      const name = guesser < 0 ? '' : game.names[guesser]
      banner.hidden = !name
      byId('guesser').textContent = name ? name + ' guessed it!' : ''
      byId('guesser').className = name.length > 10 ? 'long' : ''
      byId('bonus').textContent = name ? '+' + game.earned[guesser] + ' pts' : ''
    }
    const replay = (phase === 'handoff' || phase === 'choose') && game.turn > 0 &&
      snapshot.some(({ color }) => color.toLowerCase() !== '#ffffff')
    const speed = replay && [1, 2, 4, 8, 16].includes(game.replaySpeed) ? game.replaySpeed : 8
    drawing = phase === 'drawing'
    board.style.display = result || drawing || replay ? 'block' : 'none'
    board.setAttribute('aria-label', replay ? 'Last drawing' : 'Live drawing')
    prompt.hidden = result || drawing || replay || (finished && !!celebration)
    byId('turn').classList.toggle('replaying', replay)
    if (replayCue) replayCue.hidden = !replay
    if (celebration) {
      celebration.hidden = !finished
      if (!finished) byId('winner').textContent = byId('winning-score').textContent = ''
    }
    score.hidden = !game || fun
    byId('turn').hidden = !game
    // Keep the clock across handoff, word choice and repeated syncs.
    // A new speed applies immediately, even while the artist is choosing.
    if (!replay || replayTurn !== game.turn || replaySpeed !== speed) {
      clearInterval(replayTimer)
      replayTurn = replay ? game.turn : null
      replaceBoard(result || drawing || replay ? snapshot : [])
      if (replay) {
        replaySpeed = speed
        const label = byId('replay-speed')
        if (label) label.textContent = speed + '× replay'
        replayDrawing(game.drawingMs)
      }
    }

    // Translate the sender's deadline onto the receiver's monotonic clock.
    duration = game && Number.isInteger(game.turnSeconds) && game.turnSeconds > 0 && game.turnSeconds <= 3600
      ? game.turnSeconds : 60
    deadline = drawing && game.deadline > 0
      ? performance.now() + Math.min(duration * 1000, game.deadline - (now || Date.now()))
      : null
    byId('clock').hidden = deadline === null
    byId('turn').classList.toggle('timed', deadline !== null)
    byId('fun-tip').hidden = !fun
    tick()
    byId('answer').textContent = result ? game.word : ''
    score.textContent = ''
    if (!game) {
      byId('round').textContent = ''
      byId('status').textContent = ''
      prompt.textContent = 'Waiting for the players…'
      return
    }
    const outcome = guesser >= 0 || (fun && game.revealed) ? 'The word was' : game.correct ? 'Guessed it!' : 'Time’s up!'
    const next = fun ? (phase === 'choose' ? 'Choosing a secret word…' : 'Pass to the next artist')
      : game.names[game.turn % game.names.length] + ' is picking a word…'
    byId('status').textContent = finished ? 'Final scores' : result ? outcome : drawing ? 'Guess the word!' :
      replay ? next : 'Get ready!'
    prompt.textContent = prompt.hidden ? '' : next
    if (fun) {
      byId('round').textContent = 'Just for fun'
      byId('cue').textContent = drawing ? 'Say it out loud!' : result ? 'Who’s drawing next?' : 'No peeking!'
      return
    }
    const { names, scores } = game
    const artist = game.turn % names.length
    byId('round').textContent = 'Round ' + (Math.floor(game.turn / names.length) + 1) + ' of ' + game.rounds
    const order = names.map((_, i) => i).sort((a, b) => scores[b] - scores[a])
    const high = scores[order[0]]
    if (finished) {
      const leaders = names.filter((_, i) => scores[i] === high)
      const winner = leaders.length === 1 ? leaders[0] + ' wins!'
        : leaders.length === names.length ? 'It’s a tie!'
        : (typeof Intl.ListFormat === 'function' ? new Intl.ListFormat('en').format(leaders) : leaders.join(', ')) + ' tie for first!'
      if (celebration) {
        byId('winner').textContent = winner
        byId('winner').className = winner.length > 55 ? 'long' : winner.length > 19 ? 'medium' : ''
        byId('winning-score').textContent = high + (leaders.length > 1 ? ' points each' : ' points')
        zoomInvite(false)
      } else prompt.textContent = winner
    }
    score.classList.toggle('compact', names.length > 3)
    for (const i of order) {
      const row = document.createElement('div')
      row.className = finished && scores[i] === high ? 'card champion' : !finished && i === artist ? 'card artist' : 'card'
      if (i === guesser) row.classList.add('guesser')
      const label = document.createElement('dt')
      const points = document.createElement('dd')
      const avatar = svg('svg')
      avatar.setAttribute('aria-hidden', 'true')
      avatar.setAttribute('viewBox', '0 0 48 48')
      avatar.style.color = ['#b59bff', '#ff94ab', '#91e5ca', '#ffb46e', '#ffda48', '#a6df79', '#8bc8ff', '#ebb7ff'][i]
      const face = svg('use')
      face.setAttribute('href', i % 2 ? '#cat' : '#buddy')
      avatar.appendChild(face)
      const role = document.createElement('span')
      role.className = 'role'
      role.textContent = finished ? (scores[i] === high ? '★' : '') : result ? '+' + game.earned[i] : i === artist ? 'Draw' : 'Guess'
      label.textContent = names[i]
      points.append(role, document.createTextNode(scores[i] + ' pts'))
      label.append(avatar)
      row.append(label, points)
      score.append(row)
    }
  }

  // The receiver mixes its own score. Only an on/off flag travels with the
  // board. Kids speech and word choices always stay on the phone.
  const audioResumeLimitMs = 700
  let audio = null
  let cue = 0
  let scheduledNotes = 0
  const playing = new Set()
  let musicInGame = false
  let musicEnabled = false
  let musicLoop
  let loadingMusic
  function audioOutput() {
    if (!audio || audio.state === 'closed') {
      audio = new AudioContext()
      audio.onstatechange = () => {
        if (audio.state !== 'running') silence()
      }
    }
    return audio
  }
  function setMusic(enabled) {
    musicEnabled = musicInGame && enabled
    if (!musicEnabled || !window.AudioContext) {
      if (musicLoop) musicLoop.setOutput(undefined, !musicInGame)
      return
    }
    if ((musicLoop && musicLoop.playing) || loadingMusic) return
    try {
      const output = audioOutput()
      if (output.state === 'suspended') unlockAudio()
      if (musicLoop) return musicLoop.setOutput(output)
      loadingMusic = import('./receiver-music.js?v=1').then(({ MusicLoop }) => {
        musicLoop = new MusicLoop()
        if (musicEnabled) musicLoop.setOutput(output)
      }).catch(() => {
        // A failed music download must not interrupt drawing or game cues.
      }).finally(() => { loadingMusic = undefined })
    } catch {
      // A display without audio can still show the board.
    }
  }
  // On touch displays that require a local gesture, a tap can unlock later cues.
  function unlockAudio() {
    if (audio && audio.state === 'suspended') audio.resume().catch(() => {})
  }
  document.addEventListener('click', unlockAudio)
  document.addEventListener('keydown', unlockAudio)

  function silence() {
    cue++
    for (const tone of playing) {
      try {
        tone.disconnect()
        tone.stop()
      } catch {
        // The output may already be closed.
      }
    }
    playing.clear()
  }

  async function sound({ notes, duration }) {
    if (!Array.isArray(notes) || notes.length > 6) return
    if (!notes.length) {
      setMusic(false)
      return silence()
    }
    if (!Number.isFinite(duration) || duration < 0.05 || duration > 0.14 ||
      !notes.every((hz) => Number.isFinite(hz) && hz >= 100 && hz <= 2000) ||
      playing.size + notes.length > 12 || !window.AudioContext) return
    const ticket = ++cue
    const received = performance.now()
    try {
      audioOutput()
      // A receiver can defer resume until a gesture. Never replay queued
      // countdown ticks or a muted game's celebration when it wakes up.
      if (audio.state === 'suspended') await audio.resume()
      if (ticket !== cue || audio.state !== 'running' || performance.now() - received > audioResumeLimitMs) return
      const now = audio.currentTime
      if (musicLoop) musicLoop.duck(notes.length * duration)
      notes.forEach((hz, i) => {
        const start = now + i * duration
        const tone = audio.createOscillator()
        const gain = audio.createGain()
        tone.frequency.value = hz
        gain.gain.setValueAtTime(0.001, start)
        gain.gain.exponentialRampToValueAtTime(0.075, start + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration + 0.045)
        tone.connect(gain).connect(audio.destination)
        tone.onended = () => playing.delete(tone)
        playing.add(tone)
        tone.start(start)
        tone.stop(start + duration + 0.05)
        scheduledNotes++
      })
    } catch {
      // A missing or blocked audio output must never interrupt the board.
      if (ticket === cue) silence()
    }
  }

  const framework = window.cast && window.cast.framework
  if (!framework || !framework.CastReceiverContext) {
    prompt.textContent = 'Open Doodle Dash on your phone and choose Cast to TV.'
    return
  }
  const context = framework.CastReceiverContext.getInstance()
  let buffer = null
  let sender = null
  let stopTimer
  context.addCustomMessageListener(namespace, ({ data, senderId }) => {
    if (!data || (sender && senderId !== sender)) return
    // Report layout and visible geometry to the paired sender without
    // returning names, prompts, scores or the drawing itself.
    if (data.type === 'getDisplayStatus') {
      const { requestId } = data
      if (!sender || !Number.isSafeInteger(requestId)) return
      context.sendCustomMessage(namespace, senderId, {
        type: 'displayStatus',
        requestId,
        ...(data.includeAudio === true && {
          audioRunning: !!audio && audio.state === 'running',
          scheduledNotes,
        }),
        boardVisible: board.style.display !== 'none',
        inkVisible: hasVisibleInk(),
        strokeCount: board.childElementCount,
        timerVisible: !byId('turn').hidden && !!byId('clock').textContent,
        answerVisible: !byId('turn').hidden && !!byId('answer').textContent,
      })
      return
    }
    if (data.type === 'part') {
      if (typeof data.data !== 'string') return
      if (data.start) buffer = { senderId, text: '' }
      if (!buffer || senderId !== buffer.senderId) return
      buffer.text += data.data
      if (buffer.text.length > 4_000_000) {
        buffer = null
        return
      }
      if (!data.end) return
      try {
        data = JSON.parse(buffer.text)
      } catch {
        return
      } finally {
        buffer = null
      }
    }
    if (data && (data.type === 'hello' || data.type === 'publish')) {
      clearTimeout(stopTimer)
      sender = senderId
    }
    if (data && data.type === 'publish') publish(data)
    else if (data && data.type === 'sound' && sender && senderId === sender) void sound(data)
    else if (data && data.type === 'music' && sender && typeof data.enabled === 'boolean') setMusic(data.enabled)
    else if (data && data.type === 'ink') applyInk(data.ink)
    else if (data && data.type === 'board' && drawing && validBoard(data.strokes)) replaceBoard(data.strokes)
  })
  context.addEventListener(framework.system.EventType.SENDER_DISCONNECTED, ({ senderId }) => {
    if (buffer && buffer.senderId === senderId) buffer = null
    if (senderId === sender) {
      sender = null
      buffer = null
      silence()
      scheduledNotes = 0
      publish({ game: null, strokes: [] })
    }
    // Clear the board and sound immediately, but give a reloading or sleeping
    // phone a minute to rejoin. An explicit Stop still ends the Cast session.
    if (context.getSenders().length === 0) {
      clearTimeout(stopTimer)
      stopTimer = setTimeout(() => {
        if (!sender && context.getSenders().length === 0) context.stop()
      }, 60_000)
    }
  })
  context.start({
    uiConfig: { touchScreenOptimizedApp: true },
    customNamespaces: { [namespace]: framework.system.MessageType.JSON },
    disableIdleTimeout: true,
    skipPlayersLoad: true,
  })
})()
