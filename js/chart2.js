function drawChart2(data) {
  const svg    = d3.select('#main-svg')
  const width  = svg.node().clientWidth  || 600
  const height = svg.node().clientHeight || 500
  const margin = { top: 70, right: 40, bottom: 100, left: 65 }
  const W = width  - margin.left - margin.right
  const H = height - margin.top  - margin.bottom

  svg.selectAll('*').remove()

  const sorted  = [...data].sort((a,b) => b.attack_overperformance - a.attack_overperformance)
  const display = [...sorted.slice(0,8), ...sorted.slice(-8)]

  const g = svg.append('g').attr('transform',`translate(${margin.left},${margin.top})`)

  const x = d3.scaleBand().domain(display.map(d=>d.team)).range([0,W]).padding(0.25)
  const yExt = d3.extent(display, d => d.attack_overperformance)
  const y = d3.scaleLinear().domain([yExt[0]-2, yExt[1]+2]).range([H,0])

  g.append('g').attr('class','grid').call(d3.axisLeft(y).tickSize(-W).tickFormat(''))
  g.append('line').attr('x1',0).attr('y1',y(0)).attr('x2',W).attr('y2',y(0))
    .attr('stroke','#475569').attr('stroke-width',1.5)

  g.append('g').attr('class','axis').attr('transform',`translate(0,${H})`)
    .call(d3.axisBottom(x)).selectAll('text')
    .attr('transform','rotate(-40)').style('text-anchor','end')
    .attr('fill','#94a3b8').attr('font-size',10)

  g.append('g').attr('class','axis').call(d3.axisLeft(y).ticks(6))
  g.append('text').attr('transform','rotate(-90)').attr('x',-H/2).attr('y',-50)
    .attr('text-anchor','middle').attr('fill','#94a3b8').attr('font-size',12)
    .text('Goals above / below xG')

  svg.append('text').attr('x',margin.left).attr('y',28)
    .attr('fill',window.CHART_THEME.titleText).attr('font-size',15).attr('font-weight',700)
    .text('Attack Overperformance: Goals vs xG — 2023/24')
  svg.append('text').attr('x',margin.left).attr('y',50)
    .attr('fill','#64748b').attr('font-size',11)
    .text('Top 8 over-performers and bottom 8 under-performers')

  const tooltip     = d3.select('#chart-tooltip')
  const isLiverpool = d => d.team === 'Liverpool'
  const isHero      = d => ['Real Madrid','Leverkusen','Girona','Manchester City'].includes(d.team)

  function barColor(d) {
    if (isLiverpool(d)) return '#ef4444'
    if (isHero(d))      return '#22c55e'
    return d.attack_overperformance >= 0 ? '#00d4ff' : '#475569'
  }

  function buildHTML(d) {
    return `<strong>${d.team}</strong>
            <span style="float:right;font-size:9px;color:#00d4ff;margin-left:6px">click to select</span><br>
            ${d.league}<br>Goals: ${d.squad_goals}<br>xG: ${d.squad_xG.toFixed(1)}<br>
            Difference: <span style="color:${d.attack_overperformance>=0?'#22c55e':'#ef4444'}">
            ${d.attack_overperformance>=0?'+':''}${d.attack_overperformance.toFixed(1)}</span>`
  }

  const bars = g.selectAll('rect.bar').data(display).enter()
    .append('rect').attr('class','bar')
    .attr('data-team', d => d.team)
    .attr('x',d=>x(d.team)).attr('width',x.bandwidth())
    .attr('y',y(0)).attr('height',0)
    .attr('fill',d=>barColor(d)).attr('rx',3).attr('opacity',0.85)
    .style('cursor','pointer')
    .on('mousemove', (event,d) => {
      if (state.selectedTeam) return
      tooltip.style('opacity',1)
        .style('left',(event.clientX+14)+'px').style('top',(event.clientY-30)+'px')
        .html(buildHTML(d))
    })
    .on('mouseleave', () => {
      if (state.selectedTeam) return
      tooltip.style('opacity',0)
    })
    .on('click', (event,d) => {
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

  svg.on('click', () => window.clearTeamSelection())

  bars.transition().duration(700).delay((d,i)=>i*40)
    .attr('y', d => d.attack_overperformance>=0 ? y(d.attack_overperformance) : y(0))
    .attr('height', d => Math.abs(y(d.attack_overperformance)-y(0)))

  g.selectAll('.bar-label').data(display).enter()
    .append('text').attr('class','bar-label')
    .attr('x', d => x(d.team)+x.bandwidth()/2)
    .attr('y', d => d.attack_overperformance>=0 ? y(d.attack_overperformance)-4 : y(d.attack_overperformance)+14)
    .attr('text-anchor','middle').attr('fill',window.CHART_THEME.titleText)
    .attr('font-size',9).attr('opacity',0).style('pointer-events','none')
    .text(d=>`${d.attack_overperformance>=0?'+':''}${d.attack_overperformance.toFixed(1)}`)
    .transition().delay(800).duration(300).attr('opacity',1)

  const liv = display.find(d=>d.team==='Liverpool')
  if (liv) {
    const lx = x('Liverpool')+x.bandwidth()/2, ly = y(liv.attack_overperformance)-10
    g.append('text').attr('x',lx).attr('y',ly-28).attr('text-anchor','middle')
      .attr('fill','#ef4444').attr('font-size',10).attr('font-weight',700)
      .attr('opacity',0).style('pointer-events','none').text('Highest xG in Europe')
      .transition().delay(1000).duration(400).attr('opacity',1)
    g.append('text').attr('x',lx).attr('y',ly-14).attr('text-anchor','middle')
      .attr('fill','#ef4444').attr('font-size',10).attr('opacity',0).style('pointer-events','none')
      .text('yet finished 3rd ↓').transition().delay(1100).duration(400).attr('opacity',1)
  }

  const legendData = [
    {color:'#22c55e',label:'Champion overperformers'},
    {color:'#00d4ff',label:'Over xG'},
    {color:'#475569',label:'Under xG'},
    {color:'#ef4444',label:'Liverpool paradox'},
  ]
  const leg = svg.append('g').attr('transform',`translate(${margin.left+10},${height-16})`)
  legendData.forEach((item,i) => {
    leg.append('rect').attr('x',i*165).attr('y',0).attr('width',12).attr('height',12)
      .attr('fill',item.color).attr('rx',2)
    leg.append('text').attr('x',i*165+16).attr('y',10).attr('fill','#94a3b8').attr('font-size',10).text(item.label)
  })

  // zoom
  const zoom2 = d3.zoom().scaleExtent([0.5,8])
    .on('zoom', e => g.attr('transform',
      `translate(${margin.left+e.transform.x},${margin.top+e.transform.y}) scale(${e.transform.k})`))
  svg.call(zoom2)
  svg.call(zoom2.transform, d3.zoomIdentity)
  window.chartZoom = a => {
    if (a==='in')    svg.transition().duration(300).call(zoom2.scaleBy,1.5)
    if (a==='out')   svg.transition().duration(300).call(zoom2.scaleBy,0.67)
    if (a==='reset') svg.transition().duration(400).call(zoom2.transform,d3.zoomIdentity)
  }

  // highlight functions — no tooltip here
  window.applyHighlight_chart2 = function(team) {
    bars.attr('opacity', d => d.team===team ? 1 : 0.08)
  }

  window.clearHighlight_chart2 = function() {
    tooltip.style('opacity',0).classed('pinned',false)
    bars.attr('opacity', 0.85)
  }

  if (state.selectedTeam) window.applyHighlight_chart2(state.selectedTeam)
}