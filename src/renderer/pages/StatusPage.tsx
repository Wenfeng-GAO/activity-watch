export type RecentTimelineItem = {
  id: string;
  startCapturedAt: string;
  endCapturedAt: string;
  summary: string;
};

export type StatusPageProps = {
  appName?: string;
  stateLabel: string;
  todaySampleCount: number;
  todayAnalyzedCount: number;
  recentTimeline?: RecentTimelineItem[];
};

type StatusMetricProps = {
  label: string;
  value: string | number;
};

function StatusMetric({ label, value }: StatusMetricProps) {
  return (
    <section aria-label={label}>
      <h2>{label}</h2>
      <p>{value}</p>
    </section>
  );
}

export function StatusPage({
  appName = 'Activity Watch',
  stateLabel,
  todaySampleCount,
  todayAnalyzedCount,
  recentTimeline = [],
}: StatusPageProps) {
  return (
    <main>
      <header>
        <h1>{appName} Status</h1>
        <p>Review the current app state and today&apos;s processing totals.</p>
      </header>
      <StatusMetric label="Current State" value={stateLabel} />
      <StatusMetric label="Samples Today" value={todaySampleCount} />
      <StatusMetric label="Analyzed Today" value={todayAnalyzedCount} />
      <section aria-label="Recent Timeline">
        <h2>Recent Timeline</h2>
        {recentTimeline.length === 0 ? (
          <p>No recent activity yet.</p>
        ) : (
          <ol>
            {recentTimeline.map((item) => (
              <li key={item.id}>
                <strong>{formatTimeRange(item)}</strong>
                <p>{item.summary}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}

function formatTimeRange(item: RecentTimelineItem): string {
  return `${formatUtcTime(item.startCapturedAt)}-${formatUtcTime(item.endCapturedAt)} UTC`;
}

function formatUtcTime(timestamp: string): string {
  const parsed = new Date(timestamp);

  if (Number.isNaN(parsed.getTime())) {
    return 'Invalid time';
  }

  return parsed.toISOString().slice(11, 16);
}
