import './style.css'

const app = document.querySelector('#app')

app.innerHTML = `
  <main class="game-shell">
    <section class="hud-panel">
      <div>
        <p class="eyebrow">Pixel presents</p>
        <h1>Sky Skipper</h1>
        <p class="subtitle">A dreamy flappy-like where a paper plane threads stormgates over a neon sea.</p>
      </div>
      <div class="hud-stats">
        <div class="stat">
          <span class="label">Score</span>
          <strong id="score">0</strong>
        </div>
        <div class="stat">
          <span class="label">Best</span>
          <strong id="best">0</strong>
        </div>
      </div>
    </section>

    <section class="play-area">
      <div class="sun"></div>
      <div class="stars"></div>
      <div class="mountains mountains-back"></div>
      <div class="mountains mountains-front"></div>
      <div class="ocean"></div>
      <div class="game-over hidden" id="overlay">
        <p class="overlay-kicker">Flight interrupted</p>
        <h2 id="overlay-title">Tap to launch</h2>
        <p id="overlay-text">Press space, click, or tap to keep the little plane airborne.</p>
      </div>
      <div class="plane" id="plane" aria-hidden="true">
        <div class="plane-core"></div>
      </div>
      <div id="pipes"></div>
    </section>

    <section class="controls-panel">
      <div>
        <h2>How to play</h2>
        <ul>
          <li>Press <strong>Space</strong>, <strong>W</strong>, or click/tap to flap</li>
          <li>Thread the glowing stormgates</li>
          <li>Don’t kiss the mountains or the sea</li>
        </ul>
      </div>
      <button id="restart" class="restart">Restart run</button>
    </section>
  </main>
`

const playArea = document.querySelector('.play-area')
const planeEl = document.querySelector('#plane')
const pipesEl = document.querySelector('#pipes')
const scoreEl = document.querySelector('#score')
const bestEl = document.querySelector('#best')
const overlayEl = document.querySelector('#overlay')
const overlayTitleEl = document.querySelector('#overlay-title')
const overlayTextEl = document.querySelector('#overlay-text')
const restartBtn = document.querySelector('#restart')

const GAME_HEIGHT = 640
const GAME_WIDTH = 420
const PLANE_X = 96
const PIPE_WIDTH = 72
const PIPE_GAP = 190
const PIPE_SPACING = 280
const PIPE_SPEED = 1.95
const FIRST_PIPE_OFFSET = 220
const GRAVITY = 0.36
const FLAP = -6.6
const MAX_DROP = 8

const bestScoreKey = 'sky-skipper-best'
let bestScore = Number(localStorage.getItem(bestScoreKey) || 0)
bestEl.textContent = String(bestScore)

let state
let lastTime = 0

function createInitialState() {
  return {
    planeY: GAME_HEIGHT * 0.45,
    velocity: 0,
    pipes: [],
    score: 0,
    running: false,
    gameOver: false,
    started: false,
  }
}

function seedOpeningPipes() {
  state.pipes = []
  spawnPipe(GAME_WIDTH + FIRST_PIPE_OFFSET)
}

function resetGame() {
  state = createInitialState()
  seedOpeningPipes()
  renderPlane()
  renderPipes()
  updateScore()
  showOverlay('Tap to launch', 'Press space, click, or tap to keep the little plane airborne.')
}

function startGame() {
  if (state.gameOver) {
    resetGame()
  }
  if (!state.running) {
    state.running = true
    state.started = true
    flap()
    hideOverlay()
  }
}

function flap() {
  if (!state.started) {
    startGame()
    return
  }
  if (state.gameOver) {
    resetGame()
    startGame()
    return
  }
  state.velocity = FLAP
}

function endGame() {
  state.running = false
  state.gameOver = true
  if (state.score > bestScore) {
    bestScore = state.score
    localStorage.setItem(bestScoreKey, String(bestScore))
    bestEl.textContent = String(bestScore)
  }
  showOverlay('Storm got you', `You cleared ${state.score} gate${state.score === 1 ? '' : 's'}. Tap or press restart for another run.`)
}

function maybeSpawnPipe() {
  const lastPipe = state.pipes[state.pipes.length - 1]
  if (!lastPipe) {
    spawnPipe(GAME_WIDTH + FIRST_PIPE_OFFSET)
    return
  }

  if (lastPipe.x <= GAME_WIDTH + PIPE_WIDTH - PIPE_SPACING) {
    spawnPipe()
  }
}

function update(delta) {
  if (!state.running) return

  state.velocity = Math.min(state.velocity + GRAVITY * delta, MAX_DROP)
  state.planeY += state.velocity * delta

  state.pipes.forEach((pipe) => {
    pipe.x -= PIPE_SPEED * delta * 16

    if (!pipe.passed && pipe.x + PIPE_WIDTH < PLANE_X) {
      pipe.passed = true
      state.score += 1
      updateScore()
    }
  })

  maybeSpawnPipe()
  state.pipes = state.pipes.filter((pipe) => pipe.x + PIPE_WIDTH > -20)

  checkCollisions()
  renderPlane()
  renderPipes()
}

function spawnPipe(x = GAME_WIDTH + PIPE_WIDTH) {
  const margin = 90
  const gapTop = margin + Math.random() * (GAME_HEIGHT - 220 - PIPE_GAP)
  state.pipes.push({
    x,
    gapTop,
    passed: false,
  })
}

function checkCollisions() {
  const planeTop = state.planeY
  const planeBottom = state.planeY + 34
  const planeLeft = PLANE_X
  const planeRight = PLANE_X + 52

  if (planeTop <= 0 || planeBottom >= GAME_HEIGHT) {
    endGame()
    return
  }

  for (const pipe of state.pipes) {
    const overlapsX = planeRight > pipe.x && planeLeft < pipe.x + PIPE_WIDTH
    const insideGap = planeTop > pipe.gapTop && planeBottom < pipe.gapTop + PIPE_GAP

    if (overlapsX && !insideGap) {
      endGame()
      return
    }
  }
}

function renderPlane() {
  const tilt = Math.max(-25, Math.min(55, state.velocity * 4.5))
  planeEl.style.transform = `translate(${PLANE_X}px, ${state.planeY}px) rotate(${tilt}deg)`
}

function renderPipes() {
  pipesEl.innerHTML = state.pipes
    .map((pipe) => {
      const topHeight = pipe.gapTop
      const bottomY = pipe.gapTop + PIPE_GAP
      const bottomHeight = GAME_HEIGHT - bottomY

      return `
        <div class="pipe pipe-top" style="left:${pipe.x}px;height:${topHeight}px"></div>
        <div class="pipe pipe-bottom" style="left:${pipe.x}px;height:${bottomHeight}px;top:${bottomY}px"></div>
      `
    })
    .join('')
}

function updateScore() {
  scoreEl.textContent = String(state.score)
}

function showOverlay(title, text) {
  overlayEl.classList.remove('hidden')
  overlayTitleEl.textContent = title
  overlayTextEl.textContent = text
}

function hideOverlay() {
  overlayEl.classList.add('hidden')
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp
  const delta = Math.min((timestamp - lastTime) / 16.666, 1.8)
  lastTime = timestamp
  update(delta)
  requestAnimationFrame(loop)
}

function handleInput(event) {
  if (event.type === 'keydown' && !['Space', 'KeyW', 'ArrowUp'].includes(event.code)) {
    return
  }
  event.preventDefault()
  flap()
}

window.addEventListener('keydown', handleInput)
playArea.addEventListener('pointerdown', handleInput)
restartBtn.addEventListener('click', () => {
  resetGame()
  startGame()
})

resetGame()
requestAnimationFrame(loop)
