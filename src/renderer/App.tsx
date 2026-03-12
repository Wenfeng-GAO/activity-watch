import { StatusPage, type StatusPageProps } from './pages/StatusPage';

const appName = 'Activity Watch';

const defaultStatusPageProps: StatusPageProps = {
  appName,
  stateLabel: 'Running',
  todaySampleCount: 0,
  todayAnalyzedCount: 0,
};

export function App() {
  return <StatusPage {...defaultStatusPageProps} />;
}
