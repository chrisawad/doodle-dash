// A standalone Google Cast Web Receiver. Only the sender can advance a turn.
// Invite images are generated on the sender. No QR service sees room codes.
(() => {
  const namespace = 'urn:x-cast:com.doodledash.display'
  const byId = (id) => document.getElementById(id)
  const canvas = document.querySelector('canvas')
  const board = canvas.getContext('2d')
  const prompt = byId('prompt')
  const score = document.querySelector('dl')
  const invitation = byId('invite')
  const image = byId('qr')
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

  function publish({ game, strokes: snapshot, now, invite, qr }) {
    if (!Array.isArray(snapshot) || snapshot.length > 3000 || !snapshot.every(validStroke)) return
    if (game && (!Array.isArray(game.names) || game.names.length < 2 || game.names.length > 8 ||
      !game.names.every((name) => typeof name === 'string') ||
      ![game.scores, game.earned].every((values) => Array.isArray(values) &&
        values.length === game.names.length && values.every(Number.isSafeInteger)))) return
    showInvite(invite, qr, !game)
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
    score.textContent = ''
    if (!game) {
      byId('round').textContent = ''
      byId('status').textContent = ''
      prompt.textContent = 'Waiting for the players…'
      return
    }
    const { names, scores } = game
    const artist = game.turn % names.length
    byId('round').textContent = 'Round ' + (Math.floor(game.turn / names.length) + 1) + ' of ' + game.rounds
    const order = names.map((_, i) => i).sort((a, b) => scores[b] - scores[a])
    const winner = scores[order[0]] === scores[order[1]] ? 'It’s a tie!' : names[order[0]] + ' wins!'
    prompt.textContent = finished ? winner : names[artist] + ' is picking a word…'
    byId('status').textContent = finished ? 'Final scores' : result ? (game.correct ? 'Guessed it!' : 'Time’s up!')
      : drawing ? 'Guess the word!' : 'Get ready!'
    score.classList.toggle('compact', names.length > 3)
    for (const i of order) {
      const role = i === artist ? 'Draw' : 'Guess'
      const prefix = finished ? '' : (result ? '+' + game.earned[i] : role) + ' · '
      const row = document.createElement('div')
      row.className = !finished && i === artist ? 'card artist' : 'card'
      const label = document.createElement('dt')
      const points = document.createElement('dd')
      label.textContent = names[i]
      points.textContent = prefix + scores[i] + ' pts'
      row.append(label, points)
      score.append(row)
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
    if (data && (data.type === 'hello' || data.type === 'publish')) sender = senderId
    if (data && data.type === 'publish') publish(data)
    else if (data && data.type === 'ink') applyInk(data.ink)
  })
  context.addEventListener(framework.system.EventType.SENDER_DISCONNECTED, ({ senderId }) => {
    if (buffer && buffer.senderId === senderId) buffer = null
    if (senderId === sender) {
      sender = null
      buffer = null
      publish({ game: null, strokes: [] })
    }
    if (context.getSenders().length === 0) context.stop()
  })
  context.start({
    uiConfig: { touchScreenOptimizedApp: true },
    customNamespaces: { [namespace]: framework.system.MessageType.JSON },
    disableIdleTimeout: true,
    skipPlayersLoad: true,
  })
})()
