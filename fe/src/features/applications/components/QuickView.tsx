import { useQuery } from '@tanstack/react-query'
import { ErrorState } from '@/components/shared'
import { Sheet, Skeleton } from '@/components/ui'
import { INTERVIEW_STATUS, useApplicationInterviews } from '@/features/interviews'
import { formatDate, formatDateTime } from '@/lib/utils'
import { links } from '@/routes/paths'
import { APPLICATION_SOURCE, type MatchLevel } from '../constants'
import { applicationQueries } from '../hooks/use-applications'
import type { ReviewState } from '../hooks/use-review-navigation'
import { MatchIndicator, ScoreMeter } from './Score'
import { AiStatusBadge, ScoreFlags, StatusPill } from './StatusBadges'

interface QuickViewProps {
  id: string | null
  listQuery: string
  hideScore?: boolean
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
}

// DL-16 · P5-D10b: xem nhanh chỉ đọc cho mọi vai
export function QuickView({ id, listQuery, hideScore, onClose, onPrev, onNext }: QuickViewProps) {
  const query = useQuery({ ...applicationQueries.detail(id ?? ''), enabled: !!id })
  const app = query.data

  return (
    <Sheet
      open={!!id}
      onOpenChange={(open) => !open && onClose()}
      title={app?.candidate.fullName ?? 'Hồ sơ'}
      detailHref={id ? links.applicationDetail(id) : ''}
      detailState={{ listQuery } satisfies ReviewState}
      prev={onPrev && { label: 'Hồ sơ trước', onSelect: onPrev }}
      next={onNext && { label: 'Hồ sơ sau', onSelect: onNext }}
    >
      {query.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : query.isError && !query.data ? (
        <ErrorState error={query.error} onRetry={query.refetch} />
      ) : (
        app && (
          <div className="space-y-5">
            <p className="type-caption">
              {app.job.title} · nộp {formatDate(app.createdAt)}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <StatusPill status={app.status} />
              <AiStatusBadge status={app.aiStatus} />
              {app.source && (
                <span className="type-caption">{APPLICATION_SOURCE[app.source].phrase}</span>
              )}
            </div>
            <p className="type-caption">
              {app.candidate.email}
              {app.candidate.phone && ` · ${app.candidate.phone}`}
            </p>

            {hideScore && <InterviewSummary applicationId={app.id} />}

            {!hideScore && app.aiStatus === 'DONE' && app.score !== null && (
              <section>
                <h3 className="type-heading mb-2">Mức phù hợp</h3>
                <ScoreMeter
                  compact
                  score={app.score}
                  requirements={app.requirements}
                  matches={Object.fromEntries(app.breakdown.map((b) => [b.requirementId, b.match]))}
                />
                <div className="mt-2">
                  <ScoreFlags flags={app.flags} />
                </div>
                <ul className="divide-line-soft mt-4 divide-y">
                  {app.requirements.map((r, i) => {
                    const b = app.breakdown.find((x) => x.requirementId === r.id)
                    return (
                      <li key={r.id} className="py-2.5">
                        <p className="type-subheading">
                          <span className="text-ink-muted num mr-1.5 font-normal">{i + 1}</span>
                          {r.label}
                        </p>
                        <MatchIndicator
                          level={(b?.match ?? 0) as MatchLevel}
                          rejected={!!b?.rejectedEvidence}
                        />
                        {b?.evidence && (
                          <p className="type-body font-quote text-small mt-0.5">
                            “<span className="mark-evidence">{b.evidence}</span>”
                          </p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}
            <p className="type-caption">Để chuyển trạng thái, mở chi tiết hồ sơ.</p>
          </div>
        )
      )}
    </Sheet>
  )
}

function InterviewSummary({ applicationId }: { applicationId: string }) {
  const interviews = useApplicationInterviews(applicationId)
  return (
    <section>
      <h3 className="type-heading mb-2">Phỏng vấn</h3>
      {interviews.isPending ? (
        <Skeleton className="h-12 w-full" />
      ) : !interviews.data?.length ? (
        <p className="type-caption">Chưa có lịch phỏng vấn.</p>
      ) : (
        <ul className="divide-line-soft divide-y">
          {interviews.data.map((i) => (
            <li key={i.id} className="py-2">
              <p className="type-subheading">
                {i.stage?.name ?? `Vòng ${i.round}`} · {INTERVIEW_STATUS[i.status].label}
              </p>
              <p className="type-caption">
                {formatDateTime(i.scheduledAt)} · {i.location}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
