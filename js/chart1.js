function drawChart1(data) {
  const svg    = d3.select('#main-svg')
  const width  = svg.node().clientWidth  || 600
  const height = svg.node().clientHeight || 500
  const margin = { top: 60, right: 40, bottom: 60, left: 65 }
  const W = width  - margin.left - margin.right
  const H = height - margin.top  - margin.bottom

  svg.selectAll('*').remove()

  const g = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)

  const xExt = d3.extent(data, d => d.squad_xG)
  const yExt = d3.extent(data, d => d.squad_goals)

  const x = d3.scaleLinear().domain([xExt[0]-5, xExt[1]+5]).range([0, W])
  const y = d3.scaleLinear().domain([yExt[0]-5, yExt[1]+5]).range([H, 0])

  g.append('g').attr('class','grid').call(d3.axisLeft(y).tickSize(-W).tickFormat(''))
  g.append('line')
    .attr('x1',x(xExt[0]-5)).attr('y1',y(xExt[0]-5))
    .attr('x2',x(xExt[1]+5)).attr('y2',y(xExt[1]+5))
    .attr('stroke','#334155').attr('stroke-dasharray','6,4').attr('stroke-width',1.5)
  g.append('text').attr('x',x(80)).attr('y',y(83)).attr('fill','#475569').attr('font-size',10)
    .attr('transform',`rotate(-40,${x(80)},${y(83)})`).text('xG = Goals')

  g.append('g').attr('class','axis').attr('transform',`translate(0,${H})`).call(d3.axisBottom(x).ticks(6))
  g.append('g').attr('class','axis').call(d3.axisLeft(y).ticks(6))
  g.append('text').attr('x',W/2).attr('y',H+48).attr('text-anchor','middle')
    .attr('fill','#94a3b8').attr('font-size',12).text('Expected Goals (xG)')
  g.append('text').attr('transform','rotate(-90)').attr('x',-H/2).attr('y',-50)
    .attr('text-anchor','middle').attr('fill','#94a3b8').attr('font-size',12).text('Actual Goals Scored')

  svg.append('text').attr('x',margin.left).attr('y',30)
    .attr('fill',window.CHART_THEME.titleText).attr('font-size',15).attr('font-weight',700)
    .text('Goals Scored vs Expected Goals (xG) — 2023/24')

  const leagueColor = {
    'Premier League':'#00d4ff','La Liga':'#ff6b35',
    'Bundesliga':'#22c55e','Serie A':'#a78bfa','Ligue 1':'#fbbf24'
  }
  const highlight = ['Real Madrid','Liverpool','Leverkusen','Manchester City','Girona','Barcelona']
  const tooltip   = d3.select('#chart-tooltip')

  function buildHTML(d) {
    return `<strong>${d.team}</strong>
            <span style="float:right;font-size:9px;color:#00d4ff;margin-left:6px">click to select</span><br>
            ${d.league}<br>Goals: ${d.squad_goals}<br>xG: ${d.squad_xG.toFixed(1)}<br>
            Overperformance: <span style="color:${d.attack_overperformance>=0?'#22c55e':'#ef4444'}">
            ${d.attack_overperformance>=0?'+':''}${d.attack_overperformance.toFixed(1)}</span>`
  }

  const dots = g.selectAll('circle.dot1').data(data).enter()
    .append('circle').attr('class','dot1')
    .attr('data-team', d => d.team)
    .attr('cx', d => x(d.squad_xG)).attr('cy', H)
    .attr('r',  d => highlight.includes(d.team) ? 8 : 5)
    .attr('fill',    d => leagueColor[d.league]||'#64748b')
    .attr('opacity', d => highlight.includes(d.team) ? 1 : 0.5)
    .attr('stroke',  d => highlight.includes(d.team) ? '#fff' : 'none')
    .attr('stroke-width',1.5).style('cursor','pointer')

  dots.transition().duration(800).delay((d,i)=>i*8).attr('cy', d => y(d.squad_goals))

  dots
    .on('mousemove', (event, d) => {
      if (state.selectedTeam) return
      tooltip.style('opacity',1)
        .style('left',(event.clientX+14)+'px').style('top',(event.clientY-30)+'px')
        .html(buildHTML(d))
    })
    .on('mouseleave', () => {
      if (state.selectedTeam) return
      tooltip.style('opacity',0)
    })
    .on('click', (event, d) => {
      event.stopPropagation()
      if (state.selectedTeam === d.team) {
        window.clearTeamSelection()
      } else {
        // show info on this chart only before broadcasting
        tooltip.style('opacity',1)
          .style('left',(event.clientX+14)+'px').style('top',(event.clientY-30)+'px')
          .html(buildHTML(d))
        window.selectTeam(d.team)
      }
    })

  svg.on('click', () => window.clearTeamSelection())

  // annotations
  highlight.forEach(name => {
    const d = data.find(r => r.team === name); if (!d) return
    const cx = x(d.squad_xG), cy = y(d.squad_goals)
    const above = d.attack_overperformance >= 0
    g.append('line')
      .attr('x1',cx).attr('y1',cy).attr('x2',cx+18).attr('y2',cy+(above?-22:22))
      .attr('stroke','#00d4ff').attr('stroke-width',1).attr('opacity',0)
      .style('pointer-events','none')
      .transition().delay(900).duration(400).attr('opacity',0.7)
    g.append('text')
      .attr('x',cx+22).attr('y',cy+(above?-24:26))
      .attr('fill',window.CHART_THEME.titleText).attr('font-size',10).attr('font-weight',600)
      .attr('opacity',0).style('pointer-events','none').text(name)
      .transition().delay(900).duration(400).attr('opacity',1)
  })

  // legend
  const leagues  = Object.keys(leagueColor)
  const legendX  = margin.left+8, legendY = margin.top+8
  svg.append('rect')
    .attr('x',legendX-8).attr('y',legendY-8).attr('width',146).attr('height',leagues.length*22+12)
    .attr('fill',window.CHART_THEME.cellBg).attr('stroke',window.CHART_THEME.domainLine).attr('rx',6)
  const leg = svg.append('g').attr('transform',`translate(${legendX},${legendY})`)
  leagues.forEach((l,i) => {
    leg.append('circle').attr('cx',6).attr('cy',i*22+4).attr('r',5).attr('fill',leagueColor[l])
    leg.append('text').attr('x',18).attr('y',i*22+8).attr('fill','#94a3b8').attr('font-size',10).text(l)
  })

  // zoom
  const zoom1 = d3.zoom().scaleExtent([0.5,8])
    .on('zoom', e => g.attr('transform',
      `translate(${margin.left+e.transform.x},${margin.top+e.transform.y}) scale(${e.transform.k})`))
  svg.call(zoom1)
  svg.call(zoom1.transform, d3.zoomIdentity)
  window.chartZoom = a => {
    if (a==='in')    svg.transition().duration(300).call(zoom1.scaleBy,1.5)
    if (a==='out')   svg.transition().duration(300).call(zoom1.scaleBy,0.67)
    if (a==='reset') svg.transition().duration(400).call(zoom1.transform,d3.zoomIdentity)
  }

  // highlight functions — NO tooltip logic here, tooltip stays on origin chart
  window.applyHighlight_chart1 = function(team) {
    dots.attr('opacity', d => d.team===team ? 1 : 0.08)
        .attr('stroke',  d => d.team===team ? '#fff' : 'none')
        .attr('r', d => d.team===team
          ? (highlight.includes(d.team)?11:8)
          : (highlight.includes(d.team)?8:5))
  }

  window.clearHighlight_chart1 = function() {
    tooltip.style('opacity',0).classed('pinned',false)
    dots.attr('opacity', d => highlight.includes(d.team)?1:0.5)
        .attr('stroke',  d => highlight.includes(d.team)?'#fff':'none')
        .attr('r',       d => highlight.includes(d.team)?8:5)
  }

  if (state.selectedTeam) window.applyHighlight_chart1(state.selectedTeam)
}