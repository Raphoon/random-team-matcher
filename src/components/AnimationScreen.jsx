import { useState, useEffect, useRef, useMemo } from 'react'

const FAST_TICK   = 65    // ms per name change during fast spin
const SLOW_STEPS  = 9     // number of slow name changes
const SLOW_BASE   = 80    // ms for first slow step (increases)
const LOCK_PAUSE  = 300   // ms after name locks before flying
const FLY_DUR     = 520   // ms for fly animation
const AFTER_PLACE = 80    // ms gap before next person

function balancedOrder(arr) {
  const buckets = new Map()
  arr.forEach(item => {
    if (!buckets.has(item.groupIndex)) buckets.set(item.groupIndex, [])
    buckets.get(item.groupIndex).push(item)
  })
  const keys = [...buckets.keys()]
  const result = []
  while (keys.some(k => buckets.get(k).length > 0)) {
    const round = shuffle(keys.filter(k => buckets.get(k).length > 0))
    for (const k of round) result.push(buckets.get(k).shift())
  }
  return result
}

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function FlyingLabel({ name, startX, startY, endX, endY }) {
  const [active, setActive] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setActive(true)))
    return () => cancelAnimationFrame(id)
  }, [])
  return (
    <div
      className="flying-label"
      style={{
        left: active ? endX : startX,
        top: active ? endY : startY,
        transition: `left ${FLY_DUR}ms cubic-bezier(0.4,0,0.2,1), top ${FLY_DUR}ms cubic-bezier(0.4,0,0.2,1)`,
      }}
    >
      {name}
    </div>
  )
}

const INTRO_MESSAGES = [
  '지금부터 조 짜기를 시작합니다!',
  '싫어하는 사람과 같은 조가 돼도\n표정 관리 부탁드리고',
  '이 기회에 더 친해지세요!!',
  '준비되셨나요?',
  '회식 조짜기, 시작!',
]
const INTRO_DELAYS = [1850, 2100, 1800, 1850, 1700]

export default function AnimationScreen({ groups, groupNames, onComplete }) {
  const allNames = useMemo(() => groups.flat(), [groups])

  // Shuffle the order names are revealed (group assignments stay fixed)
  const assignments = useMemo(() => {
    const shuffled = shuffle(groups.flatMap((group, gi) => group.map(name => ({ name, groupIndex: gi }))))
    return balancedOrder(shuffled)
  }, [])

  const [introStep, setIntroStep]        = useState(0) // 0-4 = message index, -1 = main
  const [placedGroups, setPlacedGroups] = useState(() => groups.map(() => []))
  const [reelName, setReelName]         = useState(allNames[0] ?? '')
  const [reelGroup, setReelGroup]       = useState(groupNames[0] ?? '')
  const [reelState, setReelState]       = useState('idle') // idle|fast|slow|locked
  const [flyState, setFlyState]         = useState(null)
  const [targetIdx, setTargetIdx]       = useState(null)
  const [progress, setProgress]         = useState(0)

  const reelRef       = useRef(null)
  const cardRefs      = useRef(groups.map(() => null))
  const cancelledRef  = useRef(false)
  const timerIds      = useRef([])

  const sleep = (ms) => new Promise((res, rej) => {
    if (cancelledRef.current) { rej(new Error('cancelled')); return }
    const id = setTimeout(() => {
      cancelledRef.current ? rej(new Error('cancelled')) : res()
    }, ms)
    timerIds.current.push(id)
  })

  const flyTo = (target) => new Promise((res) => {
    const reel  = reelRef.current
    const card  = cardRefs.current[target.groupIndex]
    if (!reel || !card) { res(); return }

    const rr = reel.getBoundingClientRect()
    const cr = card.getBoundingClientRect()

    setTargetIdx(target.groupIndex)
    setFlyState({
      name: target.name,
      startX: rr.left + rr.width  / 2,
      startY: rr.top  + rr.height / 2,
      endX:   cr.left + cr.width  / 2,
      endY:   cr.top  + cr.height / 2,
    })

    setTimeout(() => {
      setFlyState(null)
      setTargetIdx(null)
      res()
    }, FLY_DUR + 60)
  })

  useEffect(() => {
    // StrictMode runs effects twice in dev — reset so the second run isn't cancelled
    cancelledRef.current = false
    timerIds.current = []
    let fastInterval = null

    const run = async () => {
      try {
        for (let i = 0; i < INTRO_MESSAGES.length; i++) {
          setIntroStep(i)
          await sleep(INTRO_DELAYS[i])
        }
        setIntroStep(-1)
        await sleep(400)

        for (let i = 0; i < assignments.length; i++) {
          const target = assignments[i]

          // Fast spin — short burst before deceleration
          const fastDur = 200 + Math.floor(Math.random() * 250) // 200~450ms
          setReelState('fast')
          fastInterval = setInterval(() => {
            setReelName(allNames[Math.floor(Math.random() * allNames.length)])
            setReelGroup(groupNames[Math.floor(Math.random() * groupNames.length)])
          }, FAST_TICK)

          await sleep(fastDur)
          clearInterval(fastInterval)
          fastInterval = null

          // Slow down — last step lands on the actual target
          setReelState('slow')
          for (let s = 0; s < SLOW_STEPS; s++) {
            if (s === SLOW_STEPS - 1) {
              setReelName(target.name)
              setReelGroup(groupNames[target.groupIndex])
            } else {
              setReelName(allNames[Math.floor(Math.random() * allNames.length)])
              setReelGroup(groupNames[Math.floor(Math.random() * groupNames.length)])
            }
            await sleep(SLOW_BASE + s * 38)
          }

          setReelState('locked')
          await sleep(LOCK_PAUSE)

          // Fly to group card
          await flyTo(target)

          // Place in card
          setPlacedGroups(prev => {
            const next = prev.map(g => [...g])
            next[target.groupIndex] = [...next[target.groupIndex], target.name]
            return next
          })
          setReelState('idle')
          setProgress(i + 1)

          await sleep(AFTER_PLACE)
        }

        await sleep(700)
        if (!cancelledRef.current) onComplete()
      } catch (e) {
        if (e.message !== 'cancelled') throw e
      }
    }

    run()

    return () => {
      cancelledRef.current = true
      if (fastInterval) clearInterval(fastInterval)
      timerIds.current.forEach(clearTimeout)
    }
  }, [])

  const handleSkip = () => {
    cancelledRef.current = true
    timerIds.current.forEach(clearTimeout)
    onComplete()
  }

  const total = assignments.length

  return (
    <div className="anim-screen">
      <div className="anim-bg" />

      {introStep >= 0 ? (
        <span
          key={introStep}
          className={introStep === INTRO_MESSAGES.length - 1 ? 'intro-text' : 'intro-msg'}
        >
          {INTRO_MESSAGES[introStep]}
        </span>
      ) : (
        <>
          <div className="anim-progress">{progress} / {total}</div>

          <div className="anim-groups">
            {groups.map((_, gi) => (
              <div
                key={gi}
                className={`anim-card${targetIdx === gi ? ' target' : ''}`}
                ref={el => { cardRefs.current[gi] = el }}
              >
                <div className="anim-card-title">{groupNames[gi]}</div>
                <div className="anim-card-count">{placedGroups[gi].length}명</div>
                <div className="anim-card-members">
                  {placedGroups[gi].map((name, j) => (
                    <span
                      key={j}
                      className={`anim-member${j === placedGroups[gi].length - 1 ? ' landed' : ''}`}
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="anim-reel-wrap">
            <div className="anim-reel-label">지금 뽑는 중</div>
            <div className="anim-reels-row">
              <div ref={reelRef} className={`anim-reel reel-${reelState}`}>
                <span className="reel-sublabel">닉네임</span>
                <span className="reel-name">
                  {reelState === 'idle' ? '· · ·' : reelName}
                </span>
              </div>
              <div className="reel-connector">→</div>
              <div className={`anim-reel anim-reel-group reel-${reelState}`}>
                <span className="reel-sublabel">배정 조</span>
                <span className="reel-name">
                  {reelState === 'idle' ? '· · ·' : reelGroup}
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {flyState && <FlyingLabel {...flyState} />}

      <button className="skip-btn" onClick={handleSkip}>건너뛰기 →</button>
    </div>
  )
}
