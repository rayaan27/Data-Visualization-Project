const state = {
  data:         null,
  historyData:  null,
  currentStep:  0,
  isLight:      false,
  selectedTeam: null
}

window.CHART_THEME = {
  cellBg:    '#0f172a',
  dotBg:     '#1e293b',
  gridLine:  '#1e2d42',
  axisText:  '#64748b',
  titleText: '#ffffff',
  subText:   '#64748b',
  domainLine:'#1f2d45',
  pillBg:    '#0a0e1a',
}

function applyChartTheme(isLight) {
  if (isLight) {
    window.CHART_THEME = {
      cellBg:    '#ffffff',
      dotBg:     '#e2e8f0',
      gridLine:  '#e2e8f0',
      axisText:  '#475569',
      titleText: '#0f172a',
      subText:   '#94a3b8',
      domainLine:'#cbd5e1',
      pillBg:    '#f0f4f8',
    }
  } else {
    window.CHART_THEME = {
      cellBg:    '#0f172a',
      dotBg:     '#1e293b',
      gridLine:  '#1e2d42',
      axisText:  '#64748b',
      titleText: '#ffffff',
      subText:   '#64748b',
      domainLine:'#1f2d45',
      pillBg:    '#0a0e1a',
    }
  }
}

// ── GLOBAL TEAM SELECTION ─────────────────────────────────
window.selectTeam = function(team) {
  if (state.selectedTeam === team) {
    state.selectedTeam = null
    ;[1,2,3,4].forEach(i => window[`clearHighlight_chart${i}`]?.())
    updateBanner(null)
  } else {
    state.selectedTeam = team
    // apply highlight to ALL charts but skip the one that originated the click
    // — it already shows its own tooltip from the click handler
    ;[1,2,3,4].forEach(i => window[`applyHighlight_chart${i}`]?.(team))
    updateBanner(team)
  }
}

window.clearTeamSelection = function() {
  state.selectedTeam = null
  ;[1,2,3,4].forEach(i => window[`clearHighlight_chart${i}`]?.())
  d3.select('#chart-tooltip').style('opacity',0).classed('pinned',false)
  updateBanner(null)
}

function updateBanner(team) {
  const banner = document.getElementById('selected-team-banner')
  if (!banner) return
  if (team) {
    banner.textContent = `📌 ${team} — selected across all charts · click any empty area to clear`
    banner.style.opacity = 1
  } else {
    banner.style.opacity = 0
  }
}

// ── HERO CANVAS ───────────────────────────────────────────
function initHeroCanvas() {
  const canvas = document.getElementById('hero-canvas')
  const ctx    = canvas.getContext('2d')

  function resize() {
    canvas.width  = canvas.offsetWidth
    canvas.height = canvas.offsetHeight
  }
  resize()
  window.addEventListener('resize', resize)

  const particles = Array.from({ length: 60 }, () => ({
    x:     Math.random() * canvas.width,
    y:     Math.random() * canvas.height,
    r:     Math.random() * 3 + 1,
    dx:    (Math.random() - 0.5) * 0.4,
    dy:    (Math.random() - 0.5) * 0.4,
    color: ['#00d4ff','#ff6b35','#22c55e','#a78bfa','#fbbf24']
            [Math.floor(Math.random() * 5)],
    alpha: Math.random() * 0.5 + 0.1
  }))

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    particles.forEach((p, i) => {
      particles.slice(i + 1).forEach(q => {
        const dist = Math.hypot(p.x - q.x, p.y - q.y)
        if (dist < 120) {
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(q.x, q.y)
          ctx.strokeStyle = `rgba(0,212,255,${0.06 * (1 - dist / 120)})`
          ctx.lineWidth   = 0.8
          ctx.stroke()
        }
      })
    })
    particles.forEach(p => {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fillStyle = p.color.replace(')', `,${p.alpha})`).replace('rgb','rgba')
      ctx.fill()
      p.x += p.dx; p.y += p.dy
      if (p.x < 0 || p.x > canvas.width)  p.dx *= -1
      if (p.y < 0 || p.y > canvas.height) p.dy *= -1
    })
    requestAnimationFrame(draw)
  }
  draw()
}

// ── PROGRESS BAR ──────────────────────────────────────────
function initProgressBar() {
  const fill = document.getElementById('progress-fill')
  window.addEventListener('scroll', () => {
    const pct = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
    fill.style.width = pct + '%'
  })
}

// ── STEP DOTS ─────────────────────────────────────────────
function updateStepDots(index) {
  document.querySelectorAll('.step-dot').forEach((dot, i) => {
    dot.classList.toggle('active', i === index)
  })
}

function initStepDotNavigation() {
  document.querySelectorAll('.step-dot').forEach((dot, i) => {
    dot.style.cursor = 'pointer'
    dot.addEventListener('click', () => {
      const steps = document.querySelectorAll('.step')
      if (!steps[i]) return

      // scroll the step into view centered on screen
      steps[i].scrollIntoView({ behavior: 'smooth', block: 'center' })

      // manually fire the chart draw immediately without waiting for scrollama
      updateStepDots(i)
      d3.selectAll('.step').classed('is-active', false)
      d3.select(steps[i]).classed('is-active', true)
      state.currentStep = i + 1
      d3.select('#chart-tooltip').style('opacity', 0).classed('pinned', false)
      updateZoomVisibility(state.currentStep)

      switch (state.currentStep) {
        case 1: drawChart1(state.data);        break
        case 2: drawChart2(state.data);        break
        case 3: drawChart3(state.data);        break
        case 4: drawChart4(state.data);        break
        case 5: drawChart5(state.historyData); break
      }
    })
  })
}

// ── LOAD DATA ─────────────────────────────────────────────
Promise.all([
  d3.csv('data/master.csv', d => ({
    team:                   d.team_normalized,
    league:                 d.league,
    country:                d.country,
    position:               +d.position,
    points:                 +d.points,
    goals_for:              +d.goals_for,
    goals_against:          +d.goals_against,
    wins:                   +d.wins,
    draws:                  +d.draws,
    losses:                 +d.losses,
    games_played:           +d.games_played,
    goal_diff:              +d.goal_diff,
    squad_goals:            +d.squad_goals,
    squad_xG:               +d.squad_xG,
    squad_assists:          +d.squad_assists,
    attack_overperformance: +d.attack_overperformance,
    dominance_score:        +d.dominance_score,
    points_per_game:        +d.points_per_game,
    goals_conceded_per_game:+d.goals_conceded_per_game,
    squad_size:             +d.squad_size,
    avg_age:                +d.avg_age,
  })),
  d3.csv('data/player_history.csv', d => ({
    player_name:    d.player_name,
    season:         d.season,
    league:         d.league,
    goals:          +d.goals,
    assists:        +d.assists,
    minutes_played: +d.minutes_played,
    appearances:    +d.appearances,
    goals_per90:    +d.goals_per90,
  }))
]).then(([masterData, histData]) => {
  state.data        = masterData
  state.historyData = histData
  initHeroCanvas()
  initProgressBar()
  drawChart1(masterData)
  initScrollama()
  initExplorer(masterData)
  initThemeToggle()
  initZoomControls()
  initStepDotNavigation()
  updateZoomVisibility(1)
  updateStepDots(0)
})

// ── SCROLLAMA ─────────────────────────────────────────────
function initScrollama() {
  const scroller = scrollama()
  scroller
    .setup({ step: '.step', offset: 0.5, debug: false })
    .onStepEnter(({ index }) => {
      d3.selectAll('.step').classed('is-active', false)
      d3.selectAll('.step').filter((d, i) => i === index).classed('is-active', true)
      state.currentStep = index + 1
      updateStepDots(index)
      updateZoomVisibility(state.currentStep)
       d3.select('#chart-tooltip').style('opacity', 0).classed('pinned', false)
      switch (state.currentStep) {
        case 1: drawChart1(state.data);        break
        case 2: drawChart2(state.data);        break
        case 3: drawChart3(state.data);        break
        case 4: drawChart4(state.data);        break
        case 5: drawChart5(state.historyData); break
      }
    })
  window.addEventListener('resize', scroller.resize)
}

// ── THEME TOGGLE ──────────────────────────────────────────
function initThemeToggle() {
  document.getElementById('theme-toggle').addEventListener('click', () => {
    state.isLight = !state.isLight
    document.body.classList.toggle('light', state.isLight)
    applyChartTheme(state.isLight)
    redrawCurrentChart()
    initExplorer(state.data)
  })
}

function redrawCurrentChart() {
  if (!state.data) return
  switch (state.currentStep) {
    case 0:
    case 1: drawChart1(state.data);        break
    case 2: drawChart2(state.data);        break
    case 3: drawChart3(state.data);        break
    case 4: drawChart4(state.data);        break
    case 5: drawChart5(state.historyData); break
  }
}
// ── ZOOM CONTROLS ─────────────────────────────────────────
function initZoomControls() {
  document.getElementById('zoom-in')
    .addEventListener('click', () => window.chartZoom?.('in'))
  document.getElementById('zoom-out')
    .addEventListener('click', () => window.chartZoom?.('out'))
  document.getElementById('zoom-reset')
    .addEventListener('click', () => window.chartZoom?.('reset'))
}

function updateZoomVisibility(step) {
  const controls = document.getElementById('zoom-controls')
  // show for charts 1,2,4,5 — hide for chart 3
  controls.classList.toggle('hidden', step === 3)
}