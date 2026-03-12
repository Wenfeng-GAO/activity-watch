export type StatusPageProps = {
  appName?: string;
  stateLabel: string;
  todaySampleCount: number;
  todayAnalyzedCount: number;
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
    </main>
  );
}
