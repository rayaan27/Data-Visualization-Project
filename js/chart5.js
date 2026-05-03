function drawChart5(data) {
  const svg    = d3.select('#main-svg')
  const width  = svg.node().clientWidth  || 600
  const height = svg.node().clientHeight || 500
  const margin = { top: 70, right: 40, bottom: 90, left: 70 }
  const W = width  - margin.left - margin.right
  const H = height - margin.top  - margin.bottom

  svg.selectAll('*').remove()

  const leagueColor = {
    'Premier League':'#00d4ff','La Liga':'#ff6b35',
    'Bundesliga':'#22c55e','Serie A':'#a78bfa','Ligue 1':'#fbbf24'
  }
  const leagues = Object.keys(leagueColor)

  const aggregated = d3.rollups(
    data.filter(d => leagues.includes(d.league) && d.goals > 0),
    v  => d3.sum(v, d => d.goals),
    d  => d.league,
    d  => d.season
  ).map(([league, seasons]) => ({
    league,
    values: seasons
      .map(([season, goals]) => ({ season, goals, league }))
      .sort((a,b) => a.season.localeCompare(b.season))
  }))

  if (!aggregated.length) {
    svg.append('text').attr('x',width/2).attr('y',height/2)
      .attr('text-anchor','middle').attr('fill',window.CHART_THEME.titleText)
      .text('No historical data available')
    return
  }

  const allSeasons = [...new Set(aggregated.flatMap(d=>d.values.map(v=>v.season)))].sort()
  const allGoals   = aggregated.flatMap(d=>d.values.map(v=>v.goals))

  const x = d3.scalePoint().domain(allSeasons).range([0,W]).padding(0.3)
  const y = d3.scaleLinear().domain([0,d3.max(allGoals)*1.1]).range([H,0])

  const g = svg.append('g').attr('transform',`translate(${margin.left},${margin.top})`)

  g.append('g').attr('class','grid')
    .call(d3.axisLeft(y).ticks(5).tickSize(-W).tickFormat(''))
    .call(ax=>ax.select('.domain').remove())

  g.append('g').attr('class','axis').attr('transform',`translate(0,${H})`)
    .call(d3.axisBottom(x)).selectAll('text')
    .attr('transform','rotate(-35)').style('text-anchor','end')
    .attr('fill',window.CHART_THEME.axisText).attr('font-size',10)

  g.append('g').attr('class','axis').call(d3.axisLeft(y).ticks(5))

  g.append('text').attr('x',W/2).attr('y',H+62).attr('text-anchor','middle')
    .attr('fill','#94a3b8').attr('font-size',12).text('Season')
  g.append('text').attr('transform','rotate(-90)').attr('x',-H/2).attr('y',-55)
    .attr('text-anchor','middle').attr('fill','#94a3b8').attr('font-size',12).text('Total Goals Scored')

  svg.append('text').attr('x',margin.left).attr('y',28)
    .attr('fill',window.CHART_THEME.titleText).attr('font-size',15).attr('font-weight',700)
    .text('A Decade of Goals — Top 5 Leagues (2014–2023)')
  svg.append('text').attr('x',margin.left).attr('y',50)
    .attr('fill','#64748b').attr('font-size',11)
    .text('Is European football becoming more or less prolific over time?')

  const tooltip = d3.select('#chart-tooltip')

  // areas (bottom layer)
  aggregated.forEach(ld => {
    const vals = ld.values.filter(v => x(v.season) !== undefined)
    if (vals.length < 2) return
    g.append('path').datum(vals)
      .attr('fill',leagueColor[ld.league]).attr('opacity',0.05)
      .attr('d',d3.area().x(d=>x(d.season)).y0(H).y1(d=>y(d.goals)).curve(d3.curveCatmullRom))
  })

  // lines
  aggregated.forEach((ld,li) => {
    const vals = ld.values.filter(v => x(v.season) !== undefined)
    if (vals.length < 2) return
    const path = g.append('path').datum(vals)
      .attr('fill','none').attr('stroke',leagueColor[ld.league]).attr('stroke-width',2.5)
      .attr('d',d3.line().x(d=>x(d.season)).y(d=>y(d.goals)).curve(d3.curveCatmullRom))
    const tl = path.node().getTotalLength()
    path.attr('stroke-dasharray',tl).attr('stroke-dashoffset',tl)
      .transition().duration(1000).delay(li*150).attr('stroke-dashoffset',0)

    const last = vals[vals.length-1]
    if (last) {
      g.append('text').attr('x',x(last.season)+8).attr('y',y(last.goals)+4)
        .attr('fill',leagueColor[ld.league]).attr('font-size',10).attr('font-weight',600)
        .attr('opacity',0).style('pointer-events','none').text(ld.league)
        .transition().delay(li*150+1100).duration(400).attr('opacity',1)
    }
  })

  // visible dots — no pointer events
  aggregated.forEach((ld,li) => {
    const vals = ld.values.filter(v => x(v.season) !== undefined)
    g.selectAll(`.dot5-${li}`).data(vals).enter()
      .append('circle').attr('class',`dot5-${li}`)
      .attr('cx',d=>x(d.season)).attr('cy',d=>y(d.goals))
      .attr('r',4).attr('fill',leagueColor[ld.league])
      .attr('stroke',window.CHART_THEME.cellBg).attr('stroke-width',1.5)
      .attr('opacity',0).style('pointer-events','none')
      .transition().delay(li*150+1000).duration(300).attr('opacity',1)
  })

  // pin state for season columns
  let pinnedSeason = null

  const seasonMap = {}
  aggregated.forEach(ld => {
    ld.values.forEach(v => {
      if (!seasonMap[v.season]) seasonMap[v.season] = []
      seasonMap[v.season].push({ league: ld.league, goals: v.goals })
    })
  })

  function buildSeasonRows(entries) {
    return entries.sort((a,b)=>b.goals-a.goals)
      .map(e=>`<span style="color:${leagueColor[e.league]}">●</span> ${e.league}: <strong>${e.goals}</strong>`)
      .join('<br>')
  }

  function buildSeasonHTML(season, rows, pinned=false) {
    const pin = pinned
      ? `<span style="float:right;font-size:9px;color:#00d4ff;border:1px solid #00d4ff;border-radius:3px;padding:1px 4px;margin-left:6px">PINNED · click to unpin</span>`
      : `<span style="float:right;font-size:9px;color:#475569;margin-left:6px">click to pin</span>`
    return `<strong style="display:block;margin-bottom:4px">${season}${pin}</strong>${rows}`
  }

  // vertical hover lines (one per season, hidden by default)
  allSeasons.forEach(season => {
    const sx = x(season)
    if (sx === undefined) return
    g.append('line').attr('class',`vline-${season.replace('/','-')}`)
      .attr('x1',sx).attr('y1',0).attr('x2',sx).attr('y2',H)
      .attr('stroke','#334155').attr('stroke-width',1)
      .attr('stroke-dasharray','4,3').attr('opacity',0).style('pointer-events','none')
  })

  // hit rects — one per season column, top layer
  allSeasons.forEach(season => {
    const sx = x(season)
    if (sx === undefined) return

    g.append('rect')
      .attr('x',sx-(x.step()*0.45)).attr('y',0)
      .attr('width',x.step()*0.9).attr('height',H)
      .attr('fill','transparent').style('cursor','crosshair')
      .on('mousemove', (event) => {
        if (pinnedSeason) return
        const rows = buildSeasonRows(seasonMap[season]||[])
        tooltip.style('opacity',1)
          .style('left',(event.clientX+16)+'px').style('top',(event.clientY-40)+'px')
          .html(buildSeasonHTML(season, rows))
        g.select(`.vline-${season.replace('/','-')}`).attr('opacity',0.5)
      })
      .on('mouseleave', () => {
        if (pinnedSeason) return
        tooltip.style('opacity',0)
        g.select(`.vline-${season.replace('/','-')}`).attr('opacity',0)
      })
      .on('click', (event) => {
        event.stopPropagation()
        if (pinnedSeason === season) {
          // unpin
          pinnedSeason = null
          tooltip.style('opacity',0).classed('pinned',false)
          g.selectAll('.pin-vline').remove()
        } else {
          // pin this season
          pinnedSeason = season
          const rows = buildSeasonRows(seasonMap[season]||[])
          tooltip.style('opacity',1)
            .style('left',(event.clientX+16)+'px').style('top',(event.clientY-40)+'px')
            .html(buildSeasonHTML(season, rows, true)).classed('pinned',true)
          g.selectAll('.pin-vline').remove()
          g.append('line').attr('class','pin-vline')
            .attr('x1',sx).attr('y1',0).attr('x2',sx).attr('y2',H)
            .attr('stroke','#00d4ff').attr('stroke-width',1.5)
            .attr('stroke-dasharray','5,3').style('pointer-events','none')
          g.append('circle').attr('class','pin-vline')
            .attr('cx',sx).attr('cy',4).attr('r',4)
            .attr('fill','#00d4ff').style('pointer-events','none')
        }
      })
  })

  // click empty area to unpin
  svg.on('click', () => {
    pinnedSeason = null
    tooltip.style('opacity',0).classed('pinned',false)
    g.selectAll('.pin-vline').remove()
  })

  // legend bottom row
  const leg = svg.append('g').attr('transform',`translate(${margin.left},${height-18})`)
  leagues.forEach((l,i) => {
    leg.append('circle').attr('cx',i*118+6).attr('cy',0).attr('r',5).attr('fill',leagueColor[l])
    leg.append('text').attr('x',i*118+16).attr('y',4).attr('fill','#94a3b8').attr('font-size',10).text(l)
  })

  // zoom
  const zoom5 = d3.zoom().scaleExtent([0.5,8])
    .on('zoom', e => g.attr('transform',
      `translate(${margin.left+e.transform.x},${margin.top+e.transform.y}) scale(${e.transform.k})`))
  svg.call(zoom5)
  svg.call(zoom5.transform, d3.zoomIdentity)
  window.chartZoom = a => {
    if (a==='in')    svg.transition().duration(300).call(zoom5.scaleBy,1.5)
    if (a==='out')   svg.transition().duration(300).call(zoom5.scaleBy,0.67)
    if (a==='reset') svg.transition().duration(400).call(zoom5.transform,d3.zoomIdentity)
  }
}