function drawChart4(data) {
  const svg    = d3.select('#main-svg')
  const width  = svg.node().clientWidth  || 600
  const height = svg.node().clientHeight || 500
  const margin = {top:70, right:60, bottom:60, left:70}
  const W = width-margin.left-margin.right
  const H = height-margin.top-margin.bottom

  svg.selectAll('*').remove()

  const g = svg.append('g').attr('transform',`translate(${margin.left},${margin.top})`)

  const leagueColor = {
    'Premier League':'#00d4ff','La Liga':'#ff6b35',
    'Bundesliga':'#22c55e','Serie A':'#a78bfa','Ligue 1':'#fbbf24'
  }

  const x = d3.scaleLinear()
    .domain([d3.min(data,d=>d.dominance_score)-3, d3.max(data,d=>d.dominance_score)+3]).range([0,W])
  const y = d3.scaleLinear()
    .domain([d3.max(data,d=>d.position)+1, 0]).range([H,0])
  const r = d3.scaleSqrt()
    .domain([0,d3.max(data,d=>d.goals_for)]).range([3,20])

  g.append('g').attr('class','grid').call(d3.axisLeft(y).tickSize(-W).tickFormat(''))
  g.append('g').attr('class','grid').attr('transform',`translate(0,${H})`)
    .call(d3.axisBottom(x).tickSize(-H).tickFormat(''))

  g.append('line').attr('x1',x(0)).attr('y1',0).attr('x2',x(0)).attr('y2',H)
    .attr('stroke','#475569').attr('stroke-dasharray','5,4').attr('stroke-width',1.5)
  g.append('text').attr('x',x(0)+4).attr('y',10)
    .attr('fill','#475569').attr('font-size',9).text('League average')

  g.append('g').attr('class','axis').attr('transform',`translate(0,${H})`).call(d3.axisBottom(x).ticks(6))
  g.append('g').attr('class','axis').call(d3.axisLeft(y).ticks(8).tickFormat(d=>d===0?'':d))

  g.append('text').attr('x',W/2).attr('y',H+48).attr('text-anchor','middle')
    .attr('fill','#94a3b8').attr('font-size',12)
    .text('Points above / below league average (Dominance Score)')
  g.append('text').attr('transform','rotate(-90)').attr('x',-H/2).attr('y',-55)
    .attr('text-anchor','middle').attr('fill','#94a3b8').attr('font-size',12).text('Final League Position')

  svg.append('text').attr('x',margin.left).attr('y',28)
    .attr('fill',window.CHART_THEME.titleText).attr('font-size',15).attr('font-weight',700)
    .text('League Dominance vs Final Position — 2023/24')
  svg.append('text').attr('x',margin.left).attr('y',50)
    .attr('fill','#64748b').attr('font-size',11)
    .text('Bubble size = goals scored · Highlighted = overachievers')

  const highlight = ['Girona','Leverkusen','Monaco','Bologna','Brest','Aston Villa']
  const tooltip   = d3.select('#chart-tooltip')

  function buildHTML(d) {
    return `<strong>${d.team}</strong>
            <span style="float:right;font-size:9px;color:#00d4ff;margin-left:6px">click to select</span><br>
            ${d.league}<br>Position: ${d.position}<br>Points: ${d.points}<br>
            Goals: ${d.goals_for}<br>
            Dominance: ${d.dominance_score>=0?'+':''}${d.dominance_score.toFixed(1)}`
  }

  const bubbles = g.selectAll('circle.bubble').data(data).enter()
    .append('circle').attr('class','bubble')
    .attr('data-team', d => d.team)
    .attr('cx',d=>x(d.dominance_score)).attr('cy',d=>y(d.position)).attr('r',0)
    .attr('fill',d=>leagueColor[d.league]||'#64748b')
    .attr('opacity',d=>highlight.includes(d.team)?0.9:0.35)
    .attr('stroke',d=>highlight.includes(d.team)?'#fff':'none')
    .attr('stroke-width',1.5).style('cursor','pointer')
    .on('mousemove',(event,d) => {
      if (state.selectedTeam) return
      tooltip.style('opacity',1)
        .style('left',(event.clientX+14)+'px').style('top',(event.clientY-30)+'px')
        .html(buildHTML(d))
    })
    .on('mouseleave',() => {
      if (state.selectedTeam) return
      tooltip.style('opacity',0)
    })
    .on('click',(event,d) => {
      event.stopPropagation()
      if (state.selectedTeam === d.team) {
        window.clearTeamSelection()
      } else {
        tooltip.style('opacity',1)
          .style('left',(event.clientX+14)+'px').style('top',(event.clientY-30)+'px')
          .html(buildHTML(d))
        window.selectTeam(d.team)
      }
    })

  bubbles.transition().duration(700).delay((d,i)=>i*10).attr('r',d=>r(d.goals_for))

  svg.on('click', () => window.clearTeamSelection())

  highlight.forEach(name => {
    const d = data.find(r=>r.team===name); if (!d) return
    g.append('text')
      .attr('x',x(d.dominance_score)+r(d.goals_for)+4).attr('y',y(d.position)+4)
      .attr('fill',window.CHART_THEME.titleText).attr('font-size',9).attr('font-weight',600)
      .attr('opacity',0).style('pointer-events','none').text(name)
      .transition().delay(900).duration(400).attr('opacity',1)
  })

  const leagues = Object.keys(leagueColor)
  const leg = svg.append('g').attr('transform',`translate(${margin.left+10},${margin.top+10})`)
  leagues.forEach((l,i) => {
    leg.append('circle').attr('cx',6).attr('cy',i*18).attr('r',5).attr('fill',leagueColor[l])
    leg.append('text').attr('x',16).attr('y',i*18+4).attr('fill','#94a3b8').attr('font-size',10).text(l)
  })

  // zoom
  const zoom4 = d3.zoom().scaleExtent([0.5,8])
    .on('zoom', e => g.attr('transform',
      `translate(${margin.left+e.transform.x},${margin.top+e.transform.y}) scale(${e.transform.k})`))
  svg.call(zoom4)
  svg.call(zoom4.transform, d3.zoomIdentity)
  window.chartZoom = a => {
    if (a==='in')    svg.transition().duration(300).call(zoom4.scaleBy,1.5)
    if (a==='out')   svg.transition().duration(300).call(zoom4.scaleBy,0.67)
    if (a==='reset') svg.transition().duration(400).call(zoom4.transform,d3.zoomIdentity)
  }

  // highlight functions — only visual dimming, NO tooltip
  window.applyHighlight_chart4 = function(team) {
    bubbles.attr('opacity', d => d.team===team ? 1 : 0.06)
           .attr('stroke',  d => d.team===team ? '#fff' : 'none')
  }

  window.clearHighlight_chart4 = function() {
    tooltip.style('opacity',0).classed('pinned',false)
    bubbles.attr('opacity', d => highlight.includes(d.team)?0.9:0.35)
           .attr('stroke',  d => highlight.includes(d.team)?'#fff':'none')
  }

  if (state.selectedTeam) window.applyHighlight_chart4(state.selectedTeam)
}