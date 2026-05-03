// BEAT 5 — Interactive Explorer
function initExplorer(data) {
  let activeLeague = 'all'
  let activeMetric = 'attack_overperformance'

  const metricLabels = {
    attack_overperformance: 'Goals above / below xG',
    points:                 'Points',
    goals_for:              'Goals Scored',
    dominance_score:        'Points above league average'
  }

  const leagueColor = {
    'Premier League': '#00d4ff',
    'La Liga'       : '#ff6b35',
    'Bundesliga'    : '#22c55e',
    'Serie A'       : '#a78bfa',
    'Ligue 1'       : '#fbbf24'
  }

  // ── FILTER BUTTONS ───────────────────────────────────────
  d3.selectAll('#league-filter .filter-btn').on('click', function () {
    d3.selectAll('#league-filter .filter-btn').classed('active', false)
    d3.select(this).classed('active', true)
    activeLeague = this.dataset.value
    render()
  })

  d3.selectAll('#metric-filter .filter-btn').on('click', function () {
    d3.selectAll('#metric-filter .filter-btn').classed('active', false)
    d3.select(this).classed('active', true)
    activeMetric = this.dataset.value
    render()
  })

  // ── RENDER ───────────────────────────────────────────────
  function render() {
    const container = d3.select('#explorer-chart')
    container.selectAll('*').remove()

    const filtered = activeLeague === 'all'
      ? data
      : data.filter(d => d.league === activeLeague)

    const sorted = [...filtered]
      .sort((a, b) => b[activeMetric] - a[activeMetric])

    const containerWidth = container.node().clientWidth || 900
    const margin = { top: 20, right: 30, bottom: 120, left: 65 }
    const height = 380
    const W = containerWidth - margin.left - margin.right
    const H = height - margin.top - margin.bottom

    const svg = container.append('svg')
      .attr('width',  containerWidth)
      .attr('height', height)

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    const x = d3.scaleBand()
      .domain(sorted.map(d => d.team))
      .range([0, W]).padding(0.2)

    const allVals  = sorted.map(d => d[activeMetric])
    const minVal   = d3.min(allVals)
    const maxVal   = d3.max(allVals)
    const domainLo = minVal < 0 ? minVal - 2 : 0
    const domainHi = maxVal + 2

    const y = d3.scaleLinear()
      .domain([domainLo, domainHi]).range([H, 0])

    // ── GRID ────────────────────────────────────────────────
    g.append('g').attr('class', 'grid')
      .call(d3.axisLeft(y).tickSize(-W).tickFormat(''))

    if (domainLo < 0) {
      g.append('line')
        .attr('x1', 0).attr('y1', y(0))
        .attr('x2', W).attr('y2', y(0))
        .attr('stroke', '#475569').attr('stroke-width', 1.5)
    }

    // ── AXES ────────────────────────────────────────────────
    g.append('g').attr('class', 'axis')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(x))
      .selectAll('text')
      .attr('transform', 'rotate(-45)')
      .style('text-anchor', 'end')
      .attr('fill', window.CHART_THEME.axisText)
      .attr('font-size', 9)

    g.append('g').attr('class', 'axis')
      .call(d3.axisLeft(y).ticks(6))

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -H / 2).attr('y', -52)
      .attr('text-anchor', 'middle')
      .attr('fill', '#94a3b8').attr('font-size', 11)
      .text(metricLabels[activeMetric])

    const tooltip = d3.select('#chart-tooltip')

    // ── BARS ────────────────────────────────────────────────
    g.selectAll('rect')
      .data(sorted).enter()
      .append('rect')
      .attr('x',      d => x(d.team))
      .attr('width',  x.bandwidth())
      .attr('y',      y(Math.max(0, domainLo)))
      .attr('height', 0)
      .attr('fill',   d => leagueColor[d.league] || '#64748b')
      .attr('opacity', 0.8)
      .attr('rx', 3)
      .style('cursor', 'pointer')
      .on('mousemove', (event, d) => {
        tooltip
          .style('opacity', 1)
          .style('left',  (event.clientX + 14) + 'px')
          .style('top',   (event.clientY - 30) + 'px')
          .html(`<strong>${d.team}</strong><br>
                 ${d.league}<br>
                 Position: ${d.position}<br>
                 Points: ${d.points}<br>
                 ${metricLabels[activeMetric]}:
                 <strong>${typeof d[activeMetric] === 'number'
                   ? d[activeMetric].toFixed(1)
                   : d[activeMetric]}</strong>`)
      })
      .on('mouseleave', () => tooltip.style('opacity', 0))
      .transition().duration(500).delay((d, i) => i * 15)
      .attr('y', d => {
        const val = d[activeMetric]
        return val >= 0 ? y(val) : y(0)
      })
      .attr('height', d => {
        const val = d[activeMetric]
        return Math.abs(y(val) - y(Math.max(0, domainLo < 0 ? 0 : domainLo)))
      })

    // ── LEGEND ──────────────────────────────────────────────
    const leagues     = [...new Set(filtered.map(d => d.league))]
    const legendGroup = svg.append('g')
      .attr('transform', `translate(${margin.left}, ${height - 16})`)

    leagues.forEach((l, i) => {
      legendGroup.append('rect')
        .attr('x', i * 145).attr('y', 0)
        .attr('width', 10).attr('height', 10)
        .attr('fill', leagueColor[l]).attr('rx', 2)

      legendGroup.append('text')
        .attr('x', i * 145 + 14).attr('y', 9)
        .attr('fill', '#94a3b8').attr('font-size', 10)
        .text(l)
    })
  }

  render()
}