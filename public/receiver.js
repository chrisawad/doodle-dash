// A standalone Google Cast Web Receiver. It needs no API, room credentials,
// WebSocket or video server. Only the sender can advance a turn.
(() => {
  const namespace = 'urn:x-cast:com.doodledash.display'
  const byId = (id) => document.getElementById(id)
  const canvas = document.querySelector('canvas')
  const board = canvas.getContext('2d')
  const prompt = byId('prompt')
  const score = document.querySelector('dl')
  let drawing = false
  let deadline = 0
  let strokes = []
  let scheduled = false

  // Use the same midpoint curves and coordinates as the phone. Cache completed
  // strokes so a long drawing only needs to repaint the active stroke.
  const background = document.createElement('canvas')
  background.width = canvas.width
  background.height = canvas.height
  const ink = background.getContext('2d')
  let painted = 0
  function stroke(ctx, { points, color, width }) {
    ctx.beginPath()
    if (points.length === 2) {
      ctx.arc(points[0], points[1], width / 2, 0, 2 * Math.PI)
      ctx.fillStyle = color
      ctx.fill()
      return
    }
    ctx.strokeStyle = color
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = width
    ctx.moveTo(points[0], points[1])
    for (let i = 2; i < points.length - 2; i += 2) {
      const x = points[i], y = points[i + 1]
      ctx.quadraticCurveTo(x, y, (x + points[i + 2]) / 2, (y + points[i + 3]) / 2)
    }
    ctx.lineTo(points[points.length - 2], points[points.length - 1])
    ctx.stroke()
  }

  function repaint(reset) {
    if (reset) {
      painted = 0
      ink.fillStyle = 'white'
      ink.fillRect(0, 0, background.width, background.height)
    }
    if (scheduled) return
    scheduled = true
    requestAnimationFrame(() => {
      scheduled = false
      while (painted < strokes.length - 1) stroke(ink, strokes[painted++])
      board.drawImage(background, 0, 0)
      if (strokes.length) stroke(board, strokes[strokes.length - 1])
    })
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
    } else if (change.type === 'extend' && last && points(change.points)) {
      if (last.points.length + change.points.length > 120000) return
      for (const value of change.points) last.points.push(value)
    } else if (change.type === 'clear') strokes = []
    else if (change.type === 'undo') strokes.pop()
    else return
    repaint(change.type === 'clear' || change.type === 'undo')
  }

  function tick() {
    const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000))
    const value = drawing ? Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0') : ''
    if (byId('clock').textContent !== value) byId('clock').textContent = value
    byId('turn').classList.toggle('urgent', drawing && remaining <= 10)
  }
  setInterval(tick, 200)

  function publish({ game, strokes: snapshot, now }) {
    if (!Array.isArray(snapshot) || snapshot.length > 3000 || !snapshot.every(validStroke)) return
    if (game && (!Array.isArray(game.names) || !Array.isArray(game.scores) || !Array.isArray(game.earned))) return
    const phase = game && game.phase
    const result = phase === 'result'
    const finished = phase === 'finished'
    drawing = phase === 'drawing'
    canvas.hidden = !(result || drawing)
    prompt.hidden = !canvas.hidden
    score.hidden = byId('turn').hidden = !game
    strokes = canvas.hidden ? [] : snapshot
    repaint(true)

    // Translate the sender's deadline onto the receiver's monotonic clock.
    deadline = performance.now() + (drawing ? Math.min(60000, game.deadline - (now || Date.now())) : 0)
    tick()
    byId('answer').textContent = result ? game.word : ''
    byId('round').textContent = game ? 'Round ' + (Math.floor(game.turn / 2) + 1) + ' of ' + game.rounds : ''
    if (!game) {
      prompt.textContent = 'Waiting for the players…'
      return
    }
    const { names, scores } = game
    const artist = game.turn % 2
    const winner = scores[0] === scores[1] ? 'It’s a tie!' : names[scores[0] > scores[1] ? 0 : 1] + ' wins!'
    prompt.textContent = finished ? winner : names[artist] + ' is picking a word…'
    byId('status').textContent = finished ? 'Final scores' : result ? (game.correct ? 'Guessed it!' : 'Time’s up!')
      : drawing ? 'Guess the word!' : 'Get ready!'
    for (let i = 0; i < 2; i++) {
      const role = i === artist ? 'Draw' : 'Guess'
      const prefix = finished ? '' : (result ? '+' + game.earned[i] : role) + ' · '
      score.children[i].querySelector('dt').textContent = names[i]
      score.children[i].querySelector('dd').textContent = prefix + scores[i] + ' pts'
    }
  }

  const framework = window.cast && window.cast.framework
  if (!framework || !framework.CastReceiverContext) {
    prompt.textContent = 'Open Doodle Dash on your phone and choose Cast to TV.'
    return
  }
  const context = framework.CastReceiverContext.getInstance()
  let buffer = ''
  let sender = null
  context.addCustomMessageListener(namespace, ({ data, senderId }) => {
    if (!data || (sender && senderId !== sender)) return
    // A paired sender can verify the receiver after a paint without sending
    // any names, prompts, scores or drawing data back over the connection.
    if (data.type === 'getDisplayStatus') {
      const { requestId } = data
      if (!sender || !Number.isSafeInteger(requestId)) return
      requestAnimationFrame(() => {
        if (sender !== senderId) return
        context.sendCustomMessage(namespace, senderId, {
          type: 'displayStatus',
          requestId,
          boardVisible: !canvas.hidden,
          strokeCount: strokes.length,
          timerVisible: !byId('turn').hidden && !!byId('clock').textContent,
          answerVisible: !byId('turn').hidden && !!byId('answer').textContent,
        })
      })
      return
    }
    if (data.type === 'hello' || data.type === 'publish') sender = senderId
    if (data.type === 'part') {
      if (typeof data.data !== 'string') return
      if (data.start) buffer = ''
      buffer += data.data
      if (buffer.length > 4_000_000) buffer = ''
      if (!data.end) return
      try {
        data = JSON.parse(buffer)
      } catch {
        return
      } finally {
        buffer = ''
      }
    }
    if (data && data.type === 'publish') publish(data)
    else if (data && data.type === 'ink') applyInk(data.ink)
  })
  context.addEventListener(framework.system.EventType.SENDER_DISCONNECTED, ({ senderId }) => {
    if (senderId === sender) {
      sender = null
      buffer = ''
      publish({ game: null, strokes: [] })
    }
    if (context.getSenders().length === 0) context.stop()
  })
  context.start({
    customNamespaces: { [namespace]: framework.system.MessageType.JSON },
    disableIdleTimeout: true,
    skipPlayersLoad: true,
  })
})()
