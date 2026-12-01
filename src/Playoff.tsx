import { useEffect, useMemo, useState } from 'react'
import { TEAM_CONFERENCE } from './fbs'
import { Logo } from './Logo'
import type { EspnTeam } from './Top25'

/* ------------------------------------------------------------------ */
/* Playoff builder: turns Seth's Top 25 into a playoff field + bracket. */
/*  Presets follow the real CFP rules:                                  */
/*   12 teams (2026): 4 Power 4 champs + top Group of 6 champ get       */
/*     automatic bids, 7 at-large, straight seeding, seeds 1-4 byes.    */
/*   24 teams (2027 format): same 5 auto bids + 19 at-large, 1-8 byes.  */
/*  Byes = (next power of two) - field size, so any size works.         */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = 'ssb-playoff-v1'
const POWER4 = ['Big Ten', 'SEC', 'ACC', 'Big 12']
const GROUP6 = ['American', 'Mountain West', 'Sun Belt', 'MAC', 'CUSA', 'Pac-12']
const ALL_CONFS = [...POWER4, ...GROUP6]

type AutoRule = 'p4g6' | 'all' | 'none'
type Seeding = 'straight' | 'champs'

interface Format {
  key: string
  label: string
  size: number
  rule: AutoRule
  seeding: Seeding
  note: string
}

const PRESETS: Format[] = [
  { key: '4', label: '4 teams', size: 4, rule: 'none', seeding: 'straight', note: 'The old four-team playoff: top four in your rankings, 1 v 4 and 2 v 3.' },
  { key: '12', label: '12 teams', size: 12, rule: 'p4g6', seeding: 'straight', note: 'The 2026 CFP: four Power 4 champs and the top Group of 6 champ get in automatically, plus seven at-large. Seeds 1–4 get byes.' },
  { key: '16', label: '16 teams', size: 16, rule: 'p4g6', seeding: 'straight', note: 'Sixteen teams, no byes. Same five automatic bids, eleven at-large.' },
  { key: '24', label: '24 teams', size: 24, rule: 'p4g6', seeding: 'straight', note: 'The approved 2027 format: five automatic bids plus 19 at-large. Seeds 1–8 get byes.' },
]

const RULE_LABEL: Record<AutoRule, string> = {
  p4g6: 'Power 4 champs + best Group of 6 champ',
  all: 'Every conference champ',
  none: 'No automatic bids (straight top N)',
}

interface Saved {
  formatKey: string
  customSize: number
  customRule: AutoRule
  customSeeding: Seeding
  champs: Record<string, string>
  picks: Record<string, string>
}

function loadSaved(): Partial<Saved> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

function confOf(t: EspnTeam): string {
  return TEAM_CONFERENCE[t.id] ?? t.conference
}

function nextPow2(n: number): number {
  let p = 1
  while (p < n) p *= 2
  return p
}

/** Standard bracket order: 1 v P, then the slots that keep top seeds apart. */
function bracketOrder(p: number): number[] {
  let order = [1]
  while (order.length < p) {
    const n = order.length * 2
    order = order.flatMap((s) => [s, n + 1 - s])
  }
  return order
}

interface Seeded {
  seed: number
  team: EspnTeam
  auto: string | null // conference name if an automatic bid
}

type Slot =
  | { kind: 'team'; s: Seeded; bye?: boolean }
  | { kind: 'tbd'; label: string }
  | { kind: 'empty' }

interface Match {
  id: string
  a: Slot
  b: Slot
  winner: Seeded | null
  isBye: boolean
}

function slotLabel(slot: Slot): string {
  if (slot.kind === 'team') return String(slot.s.seed)
  if (slot.kind === 'tbd') return slot.label
  return ''
}

export function Playoff({ ranked, rv, bank }: { ranked: EspnTeam[]; rv: EspnTeam[]; bank: EspnTeam[] }) {
  const saved = useMemo(loadSaved, [])
  const [formatKey, setFormatKey] = useState(saved.formatKey ?? '12')
  const [customSize, setCustomSize] = useState(saved.customSize ?? 8)
  const [customRule, setCustomRule] = useState<AutoRule>(saved.customRule ?? 'p4g6')
  const [customSeeding, setCustomSeeding] = useState<Seeding>(saved.customSeeding ?? 'straight')
  const [champs, setChamps] = useState<Record<string, string>>(saved.champs ?? {})
  const [picks, setPicks] = useState<Record<string, string>>(saved.picks ?? {})

  useEffect(() => {
    const data: Saved = { formatKey, customSize, customRule, customSeeding, champs, picks }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      /* storage full or blocked — not worth bothering anyone about */
    }
  }, [formatKey, customSize, customRule, customSeeding, champs, picks])

  const format: Format =
    PRESETS.find((p) => p.key === formatKey) ?? {
      key: 'custom',
      label: 'Custom',
      size: Math.max(2, Math.min(32, customSize)),
      rule: customRule,
      seeding: customSeeding,
      note: '',
    }

  /** Every team in rank order: your Top 25, then receiving votes, then the rest. */
  const pool = useMemo(() => {
    const seen = new Set<string>()
    const out: EspnTeam[] = []
    for (const t of [...ranked, ...rv, ...bank]) {
      if (seen.has(t.id)) continue
      seen.add(t.id)
      out.push(t)
    }
    return out
  }, [ranked, rv, bank])

  const rankOf = useMemo(() => {
    const m = new Map<string, number>()
    pool.forEach((t, i) => m.set(t.id, i))
    return m
  }, [pool])

  const myRank = useMemo(() => {
    const m = new Map<string, number>()
    ranked.forEach((t, i) => m.set(t.id, i + 1))
    return m
  }, [ranked])

  const byConf = useMemo(() => {
    const m = new Map<string, EspnTeam[]>()
    for (const t of pool) {
      const c = confOf(t)
      if (!m.has(c)) m.set(c, [])
      m.get(c)!.push(t)
    }
    return m
  }, [pool])

  /** Champion per conference: your pick, else your highest-ranked team there. */
  const champOf = (conf: string): EspnTeam | undefined => {
    const teams = byConf.get(conf) ?? []
    return teams.find((t) => t.id === champs[conf]) ?? teams[0]
  }

  const pickerConfs = format.rule === 'none' ? [] : ALL_CONFS

  const { field, autoBids, nextOut } = useMemo(() => {
    const autos: { team: EspnTeam; conf: string }[] = []
    if (format.rule !== 'none') {
      for (const c of POWER4) {
        const t = champOf(c)
        if (t) autos.push({ team: t, conf: c })
      }
      const g6 = GROUP6.map((c) => ({ team: champOf(c), conf: c }))
        .filter((x): x is { team: EspnTeam; conf: string } => !!x.team)
        .sort((x, y) => (rankOf.get(x.team.id) ?? 999) - (rankOf.get(y.team.id) ?? 999))
      if (format.rule === 'p4g6') {
        if (g6[0]) autos.push(g6[0])
      } else {
        autos.push(...g6)
      }
    }
    const size = format.size
    const autoList = autos.slice(0, size)
    const autoIds = new Set(autoList.map((a) => a.team.id))
    const atLargeCount = size - autoList.length
    const atLarge: EspnTeam[] = []
    const out: EspnTeam[] = []
    for (const t of pool) {
      if (autoIds.has(t.id)) continue
      if (atLarge.length < atLargeCount) atLarge.push(t)
      else if (out.length < 4) out.push(t)
      else break
    }
    const autoConf = new Map(autoList.map((a) => [a.team.id, a.conf]))
    const all = [...autoList.map((a) => a.team), ...atLarge].sort(
      (x, y) => (rankOf.get(x.id) ?? 999) - (rankOf.get(y.id) ?? 999),
    )
    let ordered = all
    if (format.seeding === 'champs') {
      const byes = nextPow2(size) - size
      const champsFirst = all.filter((t) => autoConf.has(t.id)).slice(0, byes)
      const ids = new Set(champsFirst.map((t) => t.id))
      ordered = [...champsFirst, ...all.filter((t) => !ids.has(t.id))]
    }
    const seeded: Seeded[] = ordered.map((team, i) => ({ seed: i + 1, team, auto: autoConf.get(team.id) ?? null }))
    return { field: seeded, autoBids: seeded.filter((s) => s.auto), nextOut: out }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format.size, format.rule, format.seeding, pool, rankOf, champs, byConf])

  /** Build every round. A bye auto-advances; a game advances your pick. */
  const rounds = useMemo(() => {
    const n = field.length
    if (n < 2) return [] as Match[][]
    const p = nextPow2(n)
    const order = bracketOrder(p)
    let slots: Slot[] = order.map((seed) => (seed <= n ? { kind: 'team', s: field[seed - 1] } : { kind: 'empty' }))
    const out: Match[][] = []
    let r = 0
    while (slots.length > 1) {
      const matches: Match[] = []
      const nextSlots: Slot[] = []
      for (let i = 0; i < slots.length; i += 2) {
        const a = slots[i]
        const b = slots[i + 1]
        const id = `r${r}m${i / 2}`
        let winner: Seeded | null = null
        let isBye = false
        if (a.kind === 'team' && b.kind === 'empty') {
          winner = a.s
          isBye = true
        } else if (b.kind === 'team' && a.kind === 'empty') {
          winner = b.s
          isBye = true
        } else if (a.kind === 'team' && b.kind === 'team') {
          const pick = picks[id]
          if (pick === a.s.team.id) winner = a.s
          else if (pick === b.s.team.id) winner = b.s
        }
        matches.push({ id, a, b, winner, isBye })
        if (winner) nextSlots.push({ kind: 'team', s: winner, bye: isBye })
        else if (a.kind === 'team' && b.kind === 'team')
          nextSlots.push({ kind: 'tbd', label: `Winner of ${slotLabel(a)} v ${slotLabel(b)}` })
        else nextSlots.push({ kind: 'tbd', label: 'TBD' })
      }
      out.push(matches)
      slots = nextSlots
      r++
    }
    return out
  }, [field, picks])

  const champion = rounds.length ? rounds[rounds.length - 1][0].winner : null

  const roundName = (i: number): string => {
    const fromEnd = rounds.length - 1 - i
    if (fromEnd === 0) return 'National Championship'
    if (fromEnd === 1) return 'Semifinals'
    if (fromEnd === 2) return 'Quarterfinals'
    return ['First round', 'Second round', 'Third round'][i] ?? `Round ${i + 1}`
  }

  const pick = (m: Match, s: Seeded) => {
    setPicks((prev) => {
      const next = { ...prev }
      if (next[m.id] === s.team.id) delete next[m.id]
      else next[m.id] = s.team.id
      return next
    })
  }

  const chalk = () => {
    // Higher seed wins everything, round by round.
    const n = field.length
    if (n < 2) return
    const p = nextPow2(n)
    let slots: (Seeded | null)[] = bracketOrder(p).map((seed) => (seed <= n ? field[seed - 1] : null))
    const next: Record<string, string> = {}
    let r = 0
    while (slots.length > 1) {
      const ns: (Seeded | null)[] = []
      for (let i = 0; i < slots.length; i += 2) {
        const a = slots[i]
        const b = slots[i + 1]
        const w = !a ? b : !b ? a : a.seed < b.seed ? a : b
        if (a && b && w) next[`r${r}m${i / 2}`] = w.team.id
        ns.push(w)
      }
      slots = ns
      r++
    }
    setPicks(next)
  }

  const byes = nextPow2(format.size) - format.size

  const renderSlot = (m: Match, slot: Slot) => {
    if (slot.kind === 'empty') return null
    if (slot.kind === 'tbd') return <div className="bk-slot bk-tbd">{slot.label}</div>
    const s = slot.s
    const won = m.winner?.team.id === s.team.id
    const lost = !!m.winner && !won && !m.isBye
    return (
      <button
        className={`bk-slot${won && !m.isBye ? ' bk-won' : ''}${lost ? ' bk-lost' : ''}`}
        onClick={() => !m.isBye && pick(m, s)}
        disabled={m.isBye}
        aria-pressed={won}
        title={m.isBye ? undefined : `Pick ${s.team.displayName}`}
      >
        <span className="bk-seed">{s.seed}</span>
        <Logo src={s.team.logo} label={s.team.displayName} size={20} fallbackBg={`#${s.team.color}`} fallbackColor="#fff" />
        <span className="bk-name">{s.team.displayName}</span>
        {slot.bye && <span className="bk-tag">bye</span>}
      </button>
    )
  }

  return (
    <section className="panel panel-dark playoff-panel" aria-label="Playoff builder">
      <div className="panel-head">
        <h2>Playoff builder</h2>
        <span className="count">From your Top 25</span>
      </div>

      <div className="po-formats" role="radiogroup" aria-label="Playoff format">
        {[...PRESETS, { key: 'custom', label: 'Custom' }].map((p) => (
          <button
            key={p.key}
            role="radio"
            aria-checked={formatKey === p.key}
            className={formatKey === p.key ? 'chip chip-dark chip-gold-active' : 'chip chip-dark'}
            onClick={() => {
              if (p.key !== formatKey) setPicks({})
              setFormatKey(p.key)
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {format.key === 'custom' ? (
        <div className="po-custom">
          <label>
            Teams
            <input
              type="number"
              min={2}
              max={32}
              value={customSize}
              onChange={(e) => setCustomSize(Number(e.target.value) || 2)}
            />
          </label>
          <label>
            Automatic bids
            <select value={customRule} onChange={(e) => setCustomRule(e.target.value as AutoRule)}>
              {(Object.keys(RULE_LABEL) as AutoRule[]).map((k) => (
                <option key={k} value={k}>
                  {RULE_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Byes go to
            <select value={customSeeding} onChange={(e) => setCustomSeeding(e.target.value as Seeding)}>
              <option value="straight">Top seeds (straight seeding)</option>
              <option value="champs">Top-ranked conference champs</option>
            </select>
          </label>
        </div>
      ) : (
        <p className="po-note">{format.note}</p>
      )}
      <p className="po-meta">
        {format.size} teams · {autoBids.length} automatic, {format.size - autoBids.length} at-large ·{' '}
        {byes ? `seeds 1–${byes} get byes` : 'no byes'}
      </p>

      {pickerConfs.length > 0 && (
        <details className="po-champs" open={format.key === 'custom'}>
          <summary>Conference champions</summary>
          <p className="po-hint">Defaults to your highest-ranked team in each league. Change one if the title game went the other way.</p>
          <div className="po-champ-grid">
            {pickerConfs.map((c) => {
              const teams = byConf.get(c) ?? []
              const cur = champOf(c)
              return (
                <label key={c}>
                  <span>{c}</span>
                  <select
                    value={cur?.id ?? ''}
                    onChange={(e) => setChamps((prev) => ({ ...prev, [c]: e.target.value }))}
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {myRank.has(t.id) ? `#${myRank.get(t.id)} ` : ''}
                        {t.displayName}
                      </option>
                    ))}
                  </select>
                </label>
              )
            })}
          </div>
        </details>
      )}

      <div className="po-field">
        <div>
          <h3>Seeds</h3>
          <ol className="po-seeds">
            {field.map((s) => (
              <li key={s.team.id}>
                <span className="bk-seed">{s.seed}</span>
                <Logo src={s.team.logo} label={s.team.displayName} size={20} fallbackBg={`#${s.team.color}`} fallbackColor="#fff" />
                <span className="po-team">{s.team.displayName}</span>
                <span className="po-why">
                  {s.auto ? `${s.auto} champ` : 'At-large'}
                  {myRank.has(s.team.id) ? ` · #${myRank.get(s.team.id)}` : ' · unranked'}
                </span>
              </li>
            ))}
          </ol>
        </div>
        {nextOut.length > 0 && (
          <div>
            <h3>First teams out</h3>
            <ol className="po-seeds po-out">
              {nextOut.map((t) => (
                <li key={t.id}>
                  <Logo src={t.logo} label={t.displayName} size={20} fallbackBg={`#${t.color}`} fallbackColor="#fff" />
                  <span className="po-team">{t.displayName}</span>
                  <span className="po-why">{myRank.has(t.id) ? `#${myRank.get(t.id)}` : 'unranked'}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <div className="po-bracket-head">
        <h3>Bracket</h3>
        <div className="po-actions">
          <button className="btn btn-ghost-light btn-small" onClick={chalk}>
            Advance higher seeds
          </button>
          <button className="btn btn-ghost-light btn-small" onClick={() => setPicks({})}>
            Clear picks
          </button>
        </div>
      </div>
      <p className="po-hint">Tap a team to send it to the next round.</p>

      <div className="bracket" style={{ ['--rows' as string]: rounds[0]?.length ?? 1 }}>
        {rounds.map((matches, i) => (
          <div className="bk-round" key={i}>
            <div className="bk-round-name">{roundName(i)}</div>
            <div className="bk-matches">
              {matches.map((m) =>
                m.isBye && i === 0 ? (
                  <div className="bk-match bk-byematch" key={m.id}>
                    {renderSlot(m, m.a.kind === 'team' ? m.a : m.b)}
                    <div className="bk-slot bk-tbd">Bye</div>
                  </div>
                ) : (
                  <div className="bk-match" key={m.id}>
                    {renderSlot(m, m.a)}
                    {renderSlot(m, m.b)}
                  </div>
                ),
              )}
            </div>
          </div>
        ))}
        <div className="bk-round bk-champ-col">
          <div className="bk-round-name">Champion</div>
          <div className="bk-matches">
            <div className={champion ? 'bk-champ' : 'bk-champ bk-champ-empty'}>
              {champion ? (
                <>
                  <Logo
                    src={champion.team.logo}
                    label={champion.team.displayName}
                    size={44}
                    fallbackBg={`#${champion.team.color}`}
                    fallbackColor="#fff"
                  />
                  <strong>{champion.team.displayName}</strong>
                  <span>No. {champion.seed} seed</span>
                </>
              ) : (
                <span>Pick the title game</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
