import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const DATASET = 'ids_gameplay_events'
const OUTPUT_HTML = resolve('output/ids-analytics-dashboard.html')

interface CliOptions {
  days: number
  platform: string
  version: string
  demo: boolean
}

interface ReportData {
  generatedAt: string
  mode: 'live' | 'empty' | 'demo'
  days: number
  platformFilter: string
  versionFilter: string
  dailyPulse: { day: string; platform: string; players: number }[]
  funnel: { step: string; label: string; players: number; medianSeconds: number; offlinePct: number }[]
  transcendenceChoice: { system: string; firstPicks: number; totalUnlocks: number }[]
  repeatTranscendence: { run: number; players: number; medianSeconds: number }[]
  challenges: { id: string; starts: number; completes: number; abandons: number; medianSeconds: number }[]
  shattered: { fractures: number; action: string; runs: number; medianAugments: number; medianSeconds: number }[]
  fracturedSkills: { skillId: string; count: number }[]
}

function parseArgs(argv: string[]): CliOptions {
  let days = 30
  let platform = 'all'
  let version = 'all'
  let demo = false
  for (const arg of argv) {
    if (arg === '--demo') demo = true
    else if (arg.startsWith('--days=')) days = Math.max(1, Math.min(90, Number(arg.slice(7)) || 30))
    else if (arg.startsWith('--platform=')) platform = arg.slice(11).trim().toLowerCase() || 'all'
    else if (arg.startsWith('--version=')) version = arg.slice(10).trim() || 'all'
  }
  return { days, platform, version, demo }
}

function sqlLiteral(value: string): string {
  if (!/^[A-Za-z0-9._+-]+$/.test(value)) {
    throw new Error(`Invalid filter value: ${value}`)
  }
  return `'${value}'`
}

async function queryCloudflareSql(accountId: string, token: string, sql: string): Promise<Record<string, unknown>[]> {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/analytics_engine/sql`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: sql,
    },
  )
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Cloudflare SQL API ${response.status}: ${text}`)
  }
  const payload = await response.json() as { data?: Record<string, unknown>[] }
  return payload.data ?? []
}

async function loadLiveReport(options: CliOptions): Promise<ReportData> {
  const token = process.env.CLOUDFLARE_API_TOKEN
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  if (!token || !accountId) {
    throw new Error('CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are required for live queries (or pass --demo to preview the dashboard).')
  }

  const tables = await queryCloudflareSql(accountId, token, 'SHOW TABLES')
  const exists = tables.some((row) => row.dataset === DATASET)
  const base: ReportData = {
    generatedAt: new Date().toISOString(),
    mode: exists ? 'live' : 'empty',
    days: options.days,
    platformFilter: options.platform,
    versionFilter: options.version,
    dailyPulse: [],
    funnel: [],
    transcendenceChoice: [],
    repeatTranscendence: [],
    challenges: [],
    shattered: [],
    fracturedSkills: [],
  }
  if (!exists) return base

  const filters = [`timestamp >= NOW() - INTERVAL '${options.days}' DAY`, `blob7 != 'debug'`]
  if (options.platform !== 'all') filters.push(`blob2 = ${sqlLiteral(options.platform)}`)
  if (options.version !== 'all') filters.push(`blob3 = ${sqlLiteral(options.version)}`)
  const where = filters.join(' AND ')

  const [pulseRows, goalRows, milestoneRows, choiceRows, repeatRows, challengeRows, fractureRows, shatteredRows] = await Promise.all([
    queryCloudflareSql(accountId, token, `
      SELECT toStartOfDay(timestamp) AS day, blob2 AS platform, COUNT(DISTINCT blob4) AS players
      FROM ${DATASET}
      WHERE ${where} AND blob1 = 'session_start'
      GROUP BY day, platform
      ORDER BY day ASC
    `),
    queryCloudflareSql(accountId, token, `
      SELECT blob5 AS step, COUNT(DISTINCT blob4) AS players,
        quantileExactWeighted(0.5)(double1, 1) AS median_s,
        AVG(IF(double3 > 0, 1, 0)) AS offline_pct
      FROM ${DATASET}
      WHERE ${where} AND blob1 = 'goal_reached'
      GROUP BY step
    `),
    queryCloudflareSql(accountId, token, `
      SELECT blob5 AS step, COUNT(DISTINCT blob4) AS players,
        quantileExactWeighted(0.5)(double1, 1) AS median_s,
        AVG(IF(double3 > 0, 1, 0)) AS offline_pct
      FROM ${DATASET}
      WHERE ${where} AND blob1 = 'milestone' AND blob5 != 'transcendence_repeat'
      GROUP BY step
    `),
    queryCloudflareSql(accountId, token, `
      SELECT blob5 AS system,
        SUM(IF(double2 = 1, 1, 0)) AS first_picks,
        COUNT(DISTINCT blob4) AS total_unlocks
      FROM ${DATASET}
      WHERE ${where} AND blob1 = 'transcendence_purchase' AND blob6 = 'unlock'
      GROUP BY system
    `),
    queryCloudflareSql(accountId, token, `
      SELECT round(double2) AS run_num, COUNT(DISTINCT blob4) AS players,
        quantileExactWeighted(0.5)(double1, 1) AS median_s
      FROM ${DATASET}
      WHERE ${where} AND blob1 = 'milestone' AND blob5 = 'transcendence_repeat'
      GROUP BY run_num
      ORDER BY run_num ASC
      LIMIT 15
    `),
    queryCloudflareSql(accountId, token, `
      SELECT blob5 AS id,
        SUM(IF(blob6 = 'start', 1, 0)) AS starts,
        SUM(IF(blob6 = 'complete', 1, 0)) AS completes,
        SUM(IF(blob6 = 'abandon', 1, 0)) AS abandons,
        quantileExactWeighted(0.5)(double1, IF(blob6 = 'complete', 1, 0)) AS median_s
      FROM ${DATASET}
      WHERE ${where} AND blob1 = 'challenge_event'
      GROUP BY id
      ORDER BY starts DESC
    `),
    queryCloudflareSql(accountId, token, `
      SELECT blob5 AS skill_id, COUNT() AS count
      FROM ${DATASET}
      WHERE ${where} AND blob1 = 'skill_fracture'
      GROUP BY skill_id
      ORDER BY count DESC
      LIMIT 15
    `),
    queryCloudflareSql(accountId, token, `
      SELECT round(double2) AS fractures, blob6 AS action, COUNT() AS runs,
        quantileExactWeighted(0.5)(double4, 1) AS median_augments,
        quantileExactWeighted(0.5)(double1, 1) AS median_s
      FROM ${DATASET}
      WHERE ${where} AND blob1 = 'challenge_event' AND blob5 = 'shattered'
      GROUP BY fractures, action
      ORDER BY fractures ASC, action ASC
    `),
  ])

  const funnelOrder: [string, string][] = [
    ['goal_1', 'Goal 1'],
    ['goal_5', 'Goal 5'],
    ['goal_10', 'Goal 10 (Beginnings)'],
    ['firstInfinity', 'First Infinity'],
    ['firstQuantumLeap', 'First Quantum Leap'],
    ['reality', 'Reality Unlocked'],
    ['firstTranscendence', 'First Transcendence'],
  ]
  const funnelMap = new Map<string, Record<string, unknown>>()
  for (const row of [...goalRows, ...milestoneRows]) funnelMap.set(String(row.step), row)

  return {
    ...base,
    dailyPulse: pulseRows.map((row) => ({
      day: String(row.day ?? '').slice(0, 10),
      platform: String(row.platform ?? 'unknown'),
      players: Number(row.players ?? 0),
    })),
    funnel: funnelOrder.map(([step, label]) => {
      const row = funnelMap.get(step)
      return {
        step,
        label,
        players: Number(row?.players ?? 0),
        medianSeconds: Number(row?.median_s ?? 0),
        offlinePct: Math.round(Number(row?.offline_pct ?? 0) * 100),
      }
    }),
    transcendenceChoice: choiceRows.map((row) => ({
      system: String(row.system ?? ''),
      firstPicks: Number(row.first_picks ?? 0),
      totalUnlocks: Number(row.total_unlocks ?? 0),
    })),
    repeatTranscendence: repeatRows.map((row) => ({
      run: Number(row.run_num ?? 0),
      players: Number(row.players ?? 0),
      medianSeconds: Number(row.median_s ?? 0),
    })),
    challenges: challengeRows.map((row) => ({
      id: String(row.id ?? ''),
      starts: Number(row.starts ?? 0),
      completes: Number(row.completes ?? 0),
      abandons: Number(row.abandons ?? 0),
      medianSeconds: Number(row.median_s ?? 0),
    })),
    shattered: shatteredRows.map(row => ({
      fractures: Number(row.fractures),
      action: String(row.action),
      runs: Number(row.runs),
      medianAugments: Number(row.median_augments),
      medianSeconds: Number(row.median_s),
    })),
    fracturedSkills: fractureRows.map((row) => ({
      skillId: String(row.skill_id ?? ''),
      count: Number(row.count ?? 0),
    })),
  }
}

function buildDemoReport(options: CliOptions): ReportData {
  return {
    generatedAt: new Date().toISOString(),
    mode: 'demo',
    days: options.days,
    platformFilter: options.platform,
    versionFilter: options.version,
    dailyPulse: [
      { day: '2026-11-28', platform: 'android', players: 1240 },
      { day: '2026-11-28', platform: 'ios', players: 310 },
      { day: '2026-11-28', platform: 'steam', players: 195 },
      { day: '2026-11-30', platform: 'android', players: 1410 },
      { day: '2026-11-30', platform: 'ios', players: 345 },
      { day: '2026-11-30', platform: 'steam', players: 220 },
      { day: '2026-12-02', platform: 'android', players: 1580 },
      { day: '2026-12-02', platform: 'ios', players: 390 },
      { day: '2026-12-02', platform: 'steam', players: 245 },
      { day: '2026-12-04', platform: 'android', players: 1720 },
      { day: '2026-12-04', platform: 'ios', players: 415 },
      { day: '2026-12-04', platform: 'steam', players: 265 },
    ],
    funnel: [
      { step: 'goal_1', label: 'Goal 1', players: 1850, medianSeconds: 95, offlinePct: 0 },
      { step: 'goal_5', label: 'Goal 5', players: 1390, medianSeconds: 780, offlinePct: 8 },
      { step: 'goal_10', label: 'Goal 10 (Beginnings)', players: 1020, medianSeconds: 2940, offlinePct: 22 },
      { step: 'firstInfinity', label: 'First Infinity', players: 760, medianSeconds: 8400, offlinePct: 39 },
      { step: 'firstQuantumLeap', label: 'First Quantum Leap', players: 430, medianSeconds: 61200, offlinePct: 61 },
      { step: 'reality', label: 'Reality Unlocked', players: 315, medianSeconds: 118800, offlinePct: 72 },
      { step: 'firstTranscendence', label: 'First Transcendence', players: 148, medianSeconds: 312000, offlinePct: 84 },
    ],
    transcendenceChoice: [
      { system: 'discovery', firstPicks: 86, totalUnlocks: 134 },
      { system: 'reality', firstPicks: 62, totalUnlocks: 118 },
    ],
    repeatTranscendence: [
      { run: 2, players: 112, medianSeconds: 46800 },
      { run: 3, players: 89, medianSeconds: 25200 },
      { run: 5, players: 54, medianSeconds: 11400 },
      { run: 10, players: 23, medianSeconds: 4200 },
    ],
    challenges: [
      { id: 'blank-slate', starts: 610, completes: 540, abandons: 58, medianSeconds: 420 },
      { id: 'trial-and-error', starts: 520, completes: 465, abandons: 42, medianSeconds: 610 },
      { id: 'no-science', starts: 310, completes: 262, abandons: 39, medianSeconds: 2880 },
      { id: 'short-circuit', starts: 280, completes: 245, abandons: 28, medianSeconds: 1920 },
      { id: 'grounded', starts: 265, completes: 218, abandons: 41, medianSeconds: 3420 },
      { id: 'built-by-hand', starts: 240, completes: 164, abandons: 68, medianSeconds: 5100 },
      { id: 'hands-off', starts: 230, completes: 196, abandons: 29, medianSeconds: 2640 },
      { id: 'commitment-issues', starts: 225, completes: 205, abandons: 16, medianSeconds: 1500 },
      { id: 'supply-shortage', starts: 215, completes: 172, abandons: 37, medianSeconds: 3900 },
    ],
    shattered: [
      { fractures: 0, action: 'start', runs: 18, medianAugments: 0, medianSeconds: 0 },
      { fractures: 3, action: 'start', runs: 40, medianAugments: 2, medianSeconds: 0 },
      { fractures: 3, action: 'complete', runs: 22, medianAugments: 5, medianSeconds: 5400 },
    ],
    fracturedSkills: [
      { skillId: 'manualLabour', count: 482 },
      { skillId: 'startHereTree', count: 435 },
      { skillId: 'superRadiantScattering', count: 398 },
      { skillId: 'superSwarm', count: 364 },
      { skillId: 'productionScaling', count: 329 },
      { skillId: 'stellarSacrifices', count: 291 },
      { skillId: 'megaSwarm', count: 268 },
      { skillId: 'ultimateSwarm', count: 240 },
      { skillId: 'pocketDimensions', count: 174 },
      { skillId: 'purityOfMind', count: 152 },
    ],
  }
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—'
  if (seconds < 60) return `${Math.round(seconds)}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`
  const hours = seconds / 3600
  if (hours < 48) return `${hours.toFixed(1)}h`
  return `${(hours / 24).toFixed(1)}d`
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!)
}

function renderHtml(data: ReportData): string {
  const pulseTotals = new Map<string, number>()
  const platformTotals = new Map<string, number>()
  for (const row of data.dailyPulse) {
    pulseTotals.set(row.day, (pulseTotals.get(row.day) ?? 0) + row.players)
    platformTotals.set(row.platform, (platformTotals.get(row.platform) ?? 0) + row.players)
  }
  const latestDay = [...pulseTotals.keys()].sort().at(-1)
  const latestTotal = latestDay ? pulseTotals.get(latestDay) ?? 0 : 0
  const maxFunnel = Math.max(1, ...data.funnel.map((f) => f.players))
  const maxFracture = Math.max(1, ...data.fracturedSkills.map((s) => s.count))
  const totalFirstPicks = Math.max(1, data.transcendenceChoice.reduce((s, c) => s + c.firstPicks, 0))

  const banner = data.mode === 'demo'
    ? '<div class="banner banner--demo">Demo preview — sample data showing how the dashboard looks once players send events.</div>'
    : data.mode === 'empty'
      ? '<div class="banner">Connected to Cloudflare Analytics Engine — waiting for the first live events from players.</div>'
      : ''

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Idle Dyson Swarm — Gameplay Analytics</title>
<style>
  :root { --bg:#120d1d; --panel:#1d1530; --raised:#2a1f45; --border:#4a3970; --accent:#cdbcf5; --bar:#7e57c2; --text:#f4effb; --muted:#bfb4d4; --good:#91dd8f; --warn:#f3b562; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--text); padding:1.25rem; line-height:1.4; }
  .wrap { max-width:1100px; margin:0 auto; display:grid; gap:1rem; }
  header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:.5rem; border-bottom:1px solid var(--border); padding-bottom:.75rem; }
  h1 { margin:0; font-size:1.35rem; }
  .meta { color:var(--muted); font-size:.85rem; }
  .banner { background:var(--raised); border:1px solid var(--accent); border-radius:8px; padding:.65rem .9rem; color:var(--accent); font-weight:600; font-size:.9rem; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(310px,1fr)); gap:1rem; }
  .card { background:var(--panel); border:1px solid var(--border); border-radius:10px; padding:1rem; display:grid; gap:.75rem; align-content:start; }
  .card--wide { grid-column:1 / -1; }
  h2 { margin:0; font-size:1rem; color:var(--accent); }
  .kpis { display:flex; flex-wrap:wrap; gap:1rem; }
  .kpi { background:var(--raised); border-radius:8px; padding:.6rem .9rem; min-width:110px; }
  .kpi strong { display:block; font-size:1.3rem; font-variant-numeric:tabular-nums; }
  .kpi span { font-size:.78rem; color:var(--muted); text-transform:capitalize; }
  table { width:100%; border-collapse:collapse; font-size:.86rem; font-variant-numeric:tabular-nums; }
  th, td { text-align:left; padding:.45rem .4rem; border-bottom:1px solid rgba(255,255,255,.08); }
  th { color:var(--muted); font-weight:600; font-size:.78rem; }
  td.num, th.num { text-align:right; }
  .bar-wrap { background:#0e0a17; border-radius:4px; height:10px; overflow:hidden; min-width:90px; }
  .bar { background:linear-gradient(90deg,var(--bar),var(--accent)); height:100%; }
  .empty { color:var(--muted); font-size:.88rem; margin:0; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>Idle Dyson Swarm — Gameplay Analytics</h1>
    <span class="meta">Last ${data.days} days · Platform: ${escapeHtml(data.platformFilter)} · Version: ${escapeHtml(data.versionFilter)} · Updated ${escapeHtml(data.generatedAt.slice(0, 16).replace('T', ' '))} UTC</span>
  </header>
  ${banner}
  <section class="card card--wide">
    <h2>1. Daily Pulse</h2>
    ${latestDay ? `<div class="kpis">
      <div class="kpi"><strong>${latestTotal.toLocaleString()}</strong><span>Latest day (${escapeHtml(latestDay)})</span></div>
      ${[...platformTotals.entries()].map(([p, count]) => `<div class="kpi"><strong>${count.toLocaleString()}</strong><span>${escapeHtml(p)} sessions</span></div>`).join('')}
    </div>` : '<p class="empty">No session pings yet.</p>'}
  </section>
  <section class="card card--wide">
    <h2>2. Progression Funnel &amp; Median Timing</h2>
    ${data.funnel.some((f) => f.players > 0) ? `<table>
      <thead><tr><th>Milestone</th><th class="num">Players</th><th class="num">Reach %</th><th>Funnel</th><th class="num">Median Time</th><th class="num">Used Offline Time</th></tr></thead>
      <tbody>${data.funnel.map((f) => `<tr>
        <td>${escapeHtml(f.label)}</td>
        <td class="num">${f.players.toLocaleString()}</td>
        <td class="num">${Math.round((f.players / maxFunnel) * 100)}%</td>
        <td><div class="bar-wrap"><div class="bar" style="width:${Math.round((f.players / maxFunnel) * 100)}%"></div></div></td>
        <td class="num">${formatDuration(f.medianSeconds)}</td>
        <td class="num">${f.offlinePct}%</td>
      </tr>`).join('')}</tbody>
    </table>` : '<p class="empty">No progression milestones yet.</p>'}
  </section>
  <div class="grid">
    <section class="card">
      <h2>3. Transcendence Choices &amp; Repeat Pace</h2>
      ${data.transcendenceChoice.length > 0 ? `<table>
        <thead><tr><th>System</th><th class="num">First Pick</th><th class="num">Share</th><th class="num">Total Unlocks</th></tr></thead>
        <tbody>${data.transcendenceChoice.map((c) => `<tr>
          <td style="text-transform:capitalize">${escapeHtml(c.system)}</td>
          <td class="num">${c.firstPicks.toLocaleString()}</td>
          <td class="num">${Math.round((c.firstPicks / totalFirstPicks) * 100)}%</td>
          <td class="num">${c.totalUnlocks.toLocaleString()}</td>
        </tr>`).join('')}</tbody>
      </table>` : '<p class="empty">No Transcendence purchases yet.</p>'}
      ${data.repeatTranscendence.length > 0 ? `<table>
        <thead><tr><th>Transcendence #</th><th class="num">Players</th><th class="num">Median Run Time</th></tr></thead>
        <tbody>${data.repeatTranscendence.map((r) => `<tr>
          <td>Run #${r.run}</td>
          <td class="num">${r.players.toLocaleString()}</td>
          <td class="num">${formatDuration(r.medianSeconds)}</td>
        </tr>`).join('')}</tbody>
      </table>` : ''}
    </section>
    <section class="card">
      <h2>5. Top Fractured Skills (Catalysts)</h2>
      ${data.fracturedSkills.length > 0 ? `<table>
        <thead><tr><th>Skill</th><th class="num">Fractures</th><th>Share</th></tr></thead>
        <tbody>${data.fracturedSkills.map((s) => `<tr>
          <td>${escapeHtml(s.skillId)}</td>
          <td class="num">${s.count.toLocaleString()}</td>
          <td><div class="bar-wrap"><div class="bar" style="width:${Math.round((s.count / maxFracture) * 100)}%"></div></div></td>
        </tr>`).join('')}</tbody>
      </table>` : '<p class="empty">No Fractured skills recorded yet.</p>'}
    </section>
  </div>
  <section class="card card--wide">
    <h2>4. Challenges Scorecard</h2>
    ${data.challenges.length > 0 ? `<table>
      <thead><tr><th>Challenge</th><th class="num">Starts</th><th class="num">Completed</th><th class="num">Complete %</th><th class="num">Abandon %</th><th class="num">Median Clear</th></tr></thead>
      <tbody>${data.challenges.map((c) => {
        const clearPct = c.starts > 0 && c.completes <= c.starts ? `${Math.round((c.completes / c.starts) * 100)}%` : '—'
        const abandonPct = c.starts > 0 ? `${Math.round((c.abandons / c.starts) * 100)}%` : '—'
        return `<tr>
          <td>${escapeHtml(c.id)}</td>
          <td class="num">${c.starts.toLocaleString()}</td>
          <td class="num">${c.completes.toLocaleString()}</td>
          <td class="num">${clearPct}</td>
          <td class="num">${abandonPct}</td>
          <td class="num">${formatDuration(c.medianSeconds)}</td>
        </tr>`
      }).join('')}</tbody>
    </table>` : '<p class="empty">No challenge runs recorded yet.</p>'}
    <h3>Shattered preparation and results</h3>
    ${data.shattered.length > 0 ? `<table>
      <thead><tr><th>Fractured bases</th><th>Event</th><th class="num">Runs</th><th class="num">Median augments</th><th class="num">Median time</th></tr></thead>
      <tbody>${data.shattered.map(row => `<tr>
        <td>${row.fractures} / 7</td><td>${escapeHtml(row.action)}</td><td class="num">${row.runs.toLocaleString()}</td>
        <td class="num">${row.medianAugments}</td>
        <td class="num">${row.action === 'start' ? '—' : formatDuration(row.medianSeconds)}</td>
      </tr>`).join('')}</tbody>
    </table><p class="empty">Counts reflect the moment before each reset. Players can change Fractures and assignments during a run. Includes replays.</p>`
      : '<p class="empty">No Shattered runs recorded yet.</p>'}
  </section>
</div>
</body>
</html>`
}

function printMarkdownSummary(data: ReportData): void {
  console.log(`# IDS Gameplay Analytics (${data.mode.toUpperCase()} · last ${data.days}d · platform=${data.platformFilter} · version=${data.versionFilter})`)
  if (data.mode === 'empty') {
    console.log('\nConnected to Cloudflare Analytics Engine. Dataset `ids_gameplay_events` has no events yet.')
  } else {
    console.log('\n## Progression Funnel')
    for (const row of data.funnel) {
      console.log(`- ${row.label}: ${row.players} players | median ${formatDuration(row.medianSeconds)} | offline ${row.offlinePct}%`)
    }
    console.log('\n## Transcendence First Pick')
    for (const row of data.transcendenceChoice) {
      console.log(`- ${row.system}: ${row.firstPicks} first picks (${row.totalUnlocks} total unlocks)`)
    }
    console.log('\n## Challenges')
    for (const row of data.challenges) {
      console.log(`- ${row.id}: ${row.completes} completes | ${row.starts} starts | ${row.abandons} abandons | median ${formatDuration(row.medianSeconds)}`)
    }
    if (data.shattered.length) console.log('\n## Shattered by Fractured bases at each event')
    for (const row of data.shattered) {
      const time = row.action === 'start' ? '' : ` | median ${formatDuration(row.medianSeconds)}`
      console.log(`- ${row.fractures}/7 | ${row.action} × ${row.runs} | median ${row.medianAugments} augments${time}`)
    }
    console.log('\n## Top Fractured Skills')
    for (const row of data.fracturedSkills.slice(0, 8)) {
      console.log(`- ${row.skillId}: ${row.count}`)
    }
  }
  console.log(`\nVisual dashboard written to: ${OUTPUT_HTML}`)
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const data = options.demo ? buildDemoReport(options) : await loadLiveReport(options)
  mkdirSync(resolve('output'), { recursive: true })
  writeFileSync(OUTPUT_HTML, renderHtml(data), 'utf8')
  printMarkdownSummary(data)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
