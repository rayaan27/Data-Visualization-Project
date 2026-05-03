function drawChart3(data) {
  const svg    = d3.select('#main-svg')
  const width  = svg.node().clientWidth  || 600
  const height = svg.node().clientHeight || 500

  svg.selectAll('*').remove()

  const leagues = ['Premier League','La Liga','Bundesliga','Serie A','Ligue 1']
  const leagueColor = {
    'Premier League':'#00d4ff','La Liga':'#ff6b35',
    'Bundesliga':'#22c55e','Serie A':'#a78bfa','Ligue 1':'#fbbf24'
  }

  const outerMargin = {top:72, right:24, bottom:52, left:52}
  const totalW = width  - outerMargin.left - outerMargin.right
  const totalH = height - outerMargin.top  - outerMargin.bottom
  const gapX=24, gapY=28
  const cellW=(totalW-gapX)/2
  const cellH=(totalH-gapY*2)/3

  svg.append('text').attr('x',width/2).attr('y',22).attr('text-anchor','middle')
    .attr('fill',window.CHART_THEME.titleText).attr('font-size',14).attr('font-weight',700)
    .text('Points Distribution by League — 2023/24')
  svg.append('text').attr('x',width/2).attr('y',40).attr('text-anchor','middle')
    .attr('fill','#64748b').attr('font-size',10)
    .text('How competitive is each league from top to bottom?')
  svg.append('text').attr('x',outerMargin.left+totalW/2).attr('y',height-8)
    .attr('text-anchor','middle').attr('fill','#94a3b8').attr('font-size',11)
    .text('Final League Position  (1 = Champion →)')
  svg.append('text').attr('transform','rotate(-90)')
    .attr('x',-(outerMargin.top+totalH/2)).attr('y',13)
    .attr('text-anchor','middle').attr('fill','#94a3b8').attr('font-size',11).text('Points')

  const tooltip = d3.select('#chart-tooltip')

  function buildHTML(d) {
    return `<strong>${d.team}</strong>
            <span style="float:right;font-size:9px;color:#00d4ff;margin-left:6px">click to select</span><br>
            ${d.league}<br>Position: ${d.position}<br>Points: ${d.points}<br>Goals: ${d.goals_for}`
  }

  leagues.forEach((league, idx) => {
    let cellX, cellY
    if (idx < 4) {
      cellX = outerMargin.left + (idx%2)*(cellW+gapX)
      cellY = outerMargin.top  + Math.floor(idx/2)*(cellH+gapY)
    } else {
      cellX = outerMargin.left + (totalW-cellW)/2
      cellY = outerMargin.top  + 2*(cellH+gapY)
    }

    const leagueData = data.filter(d=>d.league===league).sort((a,b)=>a.position-b.position)
    if (!leagueData.length) return

    const im = {top:36, right:16, bottom:28, left:36}
    const iW = cellW-im.left-im.right
    const iH = cellH-im.top-im.bottom

    const x = d3.scaleLinear().domain([1,leagueData.length]).range([0,iW])
    const y = d3.scaleLinear().domain([0,d3.max(data,d=>d.points)+8]).range([iH,0])

    svg.append('rect').attr('x',cellX).attr('y',cellY)
      .attr('width',cellW).attr('height',cellH)
      .attr('fill',window.CHART_THEME.cellBg).attr('stroke',window.CHART_THEME.domainLine).attr('rx',8)

    const g = svg.append('g').attr('transform',`translate(${cellX+im.left},${cellY+im.top})`)

    g.append('g').attr('class','grid')
      .call(d3.axisLeft(y).ticks(4).tickSize(-iW).tickFormat(''))
      .call(ax=>ax.select('.domain').remove())
      .call(ax=>ax.selectAll('line').attr('stroke',window.CHART_THEME.gridLine).attr('stroke-dasharray','3,3'))

    g.append('path').datum(leagueData)
      .attr('fill',leagueColor[league]).attr('opacity',0.1)
      .attr('d',d3.area().x(d=>x(d.position)).y0(iH).y1(d=>y(d.points)).curve(d3.curveCatmullRom))

    const path = g.append('path').datum(leagueData)
      .attr('fill','none').attr('stroke',leagueColor[league]).attr('stroke-width',2.5)
      .attr('d',d3.line().x(d=>x(d.position)).y(d=>y(d.points)).curve(d3.curveCatmullRom))
    const tl = path.node().getTotalLength()
    path.attr('stroke-dasharray',tl).attr('stroke-dashoffset',tl)
      .transition().duration(900).delay(idx*130).attr('stroke-dashoffset',0)

    // invisible hit circles for interaction
    g.selectAll(`.hit3-${idx}`).data(leagueData).enter()
      .append('circle').attr('class',`hit3-${idx}`)
      .attr('data-team', d => d.team)
      .attr('cx',d=>x(d.position)).attr('cy',d=>y(d.points))
      .attr('r',10).attr('fill','transparent').style('cursor','pointer')
      .on('mousemove', (event,d) => {
        // block tooltip when any selection is active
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
          // show tooltip on THIS chart at click point
          tooltip.style('opacity',1)
            .style('left',(event.clientX+14)+'px').style('top',(event.clientY-30)+'px')
            .html(buildHTML(d))
          window.selectTeam(d.team)
        }
      })

    // visible dots — pointer-events none
    g.selectAll(`.dot3-${idx}`).data(leagueData).enter()
      .append('circle').attr('class',`dot3-${idx}`)
      .attr('data-team', d => d.team)
      .attr('cx',d=>x(d.position)).attr('cy',d=>y(d.points))
      .attr('r',d=>d.position===1?7:3.5)
      .attr('fill',d=>d.position===1?leagueColor[league]:window.CHART_THEME.dotBg)
      .attr('stroke',leagueColor[league]).attr('stroke-width',1.5).attr('opacity',0)
      .style('pointer-events','none')
      .transition().delay(idx*130+900).duration(300).attr('opacity',1)

    g.append('g').attr('class','axis').attr('transform',`translate(0,${iH})`)
      .call(d3.axisBottom(x).ticks(Math.min(leagueData.length,6)).tickFormat(d=>d))
      .call(ax=>ax.select('.domain').attr('stroke',window.CHART_THEME.domainLine))
      .call(ax=>ax.selectAll('text').attr('fill',window.CHART_THEME.axisText).attr('font-size',9))
    g.append('g').attr('class','axis').call(d3.axisLeft(y).ticks(4))
      .call(ax=>ax.select('.domain').attr('stroke',window.CHART_THEME.domainLine))
      .call(ax=>ax.selectAll('text').attr('fill',window.CHART_THEME.axisText).attr('font-size',9))

    svg.append('text').attr('x',cellX+12).attr('y',cellY+18)
      .attr('fill',leagueColor[league]).attr('font-size',11).attr('font-weight',700).text(league)

    const spread = leagueData[0].points - leagueData[leagueData.length-1].points
    svg.append('text').attr('x',cellX+cellW-10).attr('y',cellY+18)
      .attr('text-anchor','end').attr('fill','#64748b').attr('font-size',9)
      .text(`Spread: ${spread} pts`)

    const champion = leagueData[0]
    const champCY  = cellY+im.top+y(champion.points)
    const labelY   = Math.min(champCY+18, cellY+cellH-8)
    const labelX   = cellX+im.left+x(1)+10
    const nameLen  = champion.team.length*5.8
    svg.append('rect').attr('x',labelX-4).attr('y',labelY-10)
      .attr('width',nameLen+8).attr('height',14)
      .attr('fill',window.CHART_THEME.pillBg).attr('stroke',leagueColor[league])
      .attr('stroke-width',0.8).attr('rx',3).attr('opacity',0.92)
    svg.append('text').attr('x',labelX).attr('y',labelY)
      .attr('fill',leagueColor[league]).attr('font-size',9).attr('font-weight',700)
      .text(champion.team)
  })

  svg.on('click', () => window.clearTeamSelection())

  // highlight functions — only visual dimming, NO tooltip
  window.applyHighlight_chart3 = function(team) {
    tooltip.style('opacity',0).classed('pinned',false)
    leagues.forEach((league, idx) => {
      svg.selectAll(`.dot3-${idx}`)
        .attr('opacity', function(d) { return (!d || d.team===team) ? 1 : 0.08 })
        .attr('r', function(d) {
          if (!d) return 3.5
          if (d.team === team) return 10          // make selected dot much larger
          return d.position === 1 ? 7 : 3.5
        })
        .attr('stroke', function(d) {
          if (!d) return leagueColor[league]||'#64748b'
          return d.team === team ? '#ffffff' : leagueColor[league]
        })
        .attr('stroke-width', function(d) {
          if (!d) return 1.5
          return d.team === team ? 2.5 : 1.5
        })
      svg.selectAll(`.hit3-${idx}`)
        .attr('opacity', function(d) { return (!d || d.team===team) ? 1 : 0.08 })
    })
  }

  window.clearHighlight_chart3 = function() {
    tooltip.style('opacity',0).classed('pinned',false)
    leagues.forEach((league, idx) => {
      svg.selectAll(`.dot3-${idx}`)
        .attr('opacity', 1)
        .attr('r', function(d) { return (!d || d.position===1) ? 7 : 3.5 })
        .attr('stroke', leagueColor[league]||'#64748b')
        .attr('stroke-width', 1.5)
      svg.selectAll(`.hit3-${idx}`).attr('opacity',1)
    })
  }

  if (state.selectedTeam) window.applyHighlight_chart3(state.selectedTeam)
}