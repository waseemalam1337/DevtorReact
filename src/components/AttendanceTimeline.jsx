import { fmtDur, fmtTime } from '../utils/attendanceTimeline'

function TimelineItem({ children, dotClass, dotStyle }) {
  return (
    <div className="tl-item">
      <div className={`tl-dot ${dotClass ?? ''}`} style={dotStyle} />
      {children}
    </div>
  )
}

export default function AttendanceTimeline({ events }) {
  if (!events.length) {
    return <p className="text-muted text-sm" style={{ padding: '8px 0' }}>No clock-in recorded for this day.</p>
  }

  return (
    <div className="tl-wrap">
      <div className="tl-track" aria-hidden="true" />
      {events.map((seg, index) => {
        if (seg.type === 'added') {
          return (
            <TimelineItem key={`added-${index}`} dotClass="added">
              <div className="tl-added-box">
                <div className="tl-added-head">
                  <span className="tl-label tl-label-primary">Added Work #{seg.idx + 1}</span>
                  <span className="tl-added-badge">
                    <i className="fa-solid fa-user-pen" aria-hidden="true" /> By HR/Admin
                  </span>
                  {seg.ap.added_by_name && (
                    <span className="text-muted text-sm">by {seg.ap.added_by_name}</span>
                  )}
                  {seg.isOutside ? (
                    <span className="tl-counted-badge">+ Counted</span>
                  ) : (
                    <span className="tl-overlap-badge">Overlaps session</span>
                  )}
                </div>
                <div className="tl-times">
                  {fmtTime(seg.from)} → {fmtTime(seg.to)}
                  <span className="tl-dur">{fmtDur(seg.sec)}</span>
                </div>
                {seg.displayNote && (
                  <div className="tl-quote-note">
                    <i className="fa-solid fa-quote-left" aria-hidden="true" /> {seg.displayNote}
                  </div>
                )}
                {seg.ts && <div className="tl-meta">Added {seg.ts}</div>}
              </div>
            </TimelineItem>
          )
        }

        if (seg.type === 'work') {
          return (
            <TimelineItem key={`work-${seg.num}-${index}`} dotClass="work">
              <div className={seg.isForced ? 'tl-work-forced' : undefined}>
                <div className="tl-label tl-label-success">
                  Work Session #{seg.num}
                  {seg.isForced && (
                    <span className="tl-forced-tag">
                      <i className="fa-solid fa-right-from-bracket" aria-hidden="true" /> HR forced
                    </span>
                  )}
                </div>
                <div className="tl-times">
                  {fmtTime(seg.from)} →{' '}
                  {seg.isActive ? (
                    <span className="cal-active">Active</span>
                  ) : (
                    fmtTime(seg.displayTo)
                  )}
                  {seg.displayTo && <span className="tl-dur">{fmtDur(seg.sec)}</span>}
                </div>
              </div>
            </TimelineItem>
          )
        }

        if (seg.type === 'away') {
          return (
            <TimelineItem key={`away-${index}`} dotClass="away">
              <div className="tl-away-box">
                <div className="tl-label tl-label-muted">
                  <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" /> Away Gap
                </div>
                <div className="tl-times">
                  {fmtTime(seg.from)} → {fmtTime(seg.to)}
                  <span className="tl-dur">{fmtDur(seg.sec)}</span>
                </div>
                <div className="tl-away-hint">
                  <i className="fa-solid fa-circle-plus" aria-hidden="true" /> Time entry can be added here
                </div>
              </div>
            </TimelineItem>
          )
        }

        if (seg.type === 'forced') {
          return (
            <TimelineItem
              key={`forced-${index}`}
              dotStyle={{ background: '#f59e0b', borderColor: '#fff' }}
            >
              <div className="tl-forced-box">
                <div className="tl-forced-title">
                  <i className="fa-solid fa-right-from-bracket" aria-hidden="true" /> Clock-Out Force-Set by HR/Admin
                </div>
                <div className="tl-forced-time">Time set to {fmtTime(seg.from)}</div>
                {seg.note && <div className="tl-forced-note">&quot;{seg.note}&quot;</div>}
                {seg.fe.added_by_name && (
                  <div className="tl-forced-by">
                    <i className="fa-solid fa-user" aria-hidden="true" /> Set by: {seg.fe.added_by_name}
                  </div>
                )}
                {seg.ts && <div className="tl-forced-ts">{seg.ts}</div>}
              </div>
            </TimelineItem>
          )
        }

        if (seg.type === 'brk') {
          return (
            <TimelineItem key={`brk-${seg.id ?? index}`} dotClass="brk">
              <div className="tl-brk-box">
                <div className="tl-label tl-label-warning">
                  {seg.label} Break
                  {seg.isAdmin && <span className="tl-hr-badge">HR</span>}
                  <span className={`tl-deduct-label${seg.isDeductible ? ' deducted' : ''}`}>
                    {seg.isDeductible ? 'deducted' : 'not deducted'}
                  </span>
                </div>
                <div className="tl-times">
                  {fmtTime(seg.from)} → {fmtTime(seg.to)}
                  <span className="tl-dur">{fmtDur(seg.sec)}</span>
                </div>
                {seg.note && <div className="tl-brk-note">&quot;{seg.note}&quot;</div>}
              </div>
            </TimelineItem>
          )
        }

        return null
      })}
    </div>
  )
}
