import { RefreshCw, Server, Database, ShieldCheck, Sparkles } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Button } from '../common/Button.jsx';
import { StatusPill } from '../common/StatusPill.jsx';

const StatusRow = ({ icon: Icon, title, subtitle, pillState, pillLabel, toneClass }) => (
  <div className="flex flex-col gap-3 rounded-2xl border border-lavender-100 bg-white/90 p-4 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex items-start gap-3">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneClass}`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h3 className="font-display text-sm font-bold text-ink-900">{title}</h3>
        <p className="mt-0.5 text-xs font-medium text-ink-500">{subtitle}</p>
      </div>
    </div>
    <StatusPill state={pillState} label={pillLabel} className="self-start sm:self-center shrink-0" />
  </div>
);

export const SystemStatusSection = ({ health, loading, error, onRefresh }) => {
  const apiState = loading ? 'loading' : health ? 'connected' : 'offline';
  const apiLabel = loading ? 'Checking...' : health ? 'Online' : 'Unreachable';

  const dbStatus = health?.checks?.database?.status;
  const dbState = loading
    ? 'loading'
    : !health
      ? 'offline'
      : dbStatus === 'connected'
        ? 'connected'
        : 'degraded';
  const dbLabel = loading
    ? 'Checking...'
    : !health
      ? 'Unknown'
      : dbStatus === 'connected'
        ? `Connected (${health.checks.database.latencyMs} ms)`
        : dbStatus === 'unconfigured'
          ? 'Not Configured'
          : 'Disconnected';

  const authConfigured = health?.checks?.auth?.configured;
  const aiConfigured = health?.checks?.ai?.configured;

  return (
    <section id="system-status" className="scroll-mt-24 py-10">
      <Card tone="white" className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-lavender-600">
              Live Environment Check
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink-900">
              Foundation System Status
            </h2>
            <p className="mt-1 text-sm font-medium text-ink-500">
              Real-time status reported directly from the Express backend at{' '}
              <code className="rounded-md bg-lavender-50 px-1.5 py-0.5 text-xs font-semibold text-lavender-600">
                GET /api/health
              </code>
              .
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            disabled={loading}
            className="self-start sm:self-center"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Status
          </Button>
        </div>

        {error && (
          <div className="mt-5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-sm font-medium text-ink-700">
            <strong className="text-peach-500">Backend offline:</strong> {error} Start the API
            server with <code className="rounded bg-white px-1.5 py-0.5 text-xs">npm run dev:backend</code>.
          </div>
        )}

        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <StatusRow
            icon={Server}
            title="Express API Server"
            subtitle={
              health
                ? `Environment: ${health.environment} · Uptime: ${health.uptimeSeconds}s`
                : 'Node.js & Express backend service'
            }
            pillState={apiState}
            pillLabel={apiLabel}
            toneClass="bg-lavender-100 text-lavender-600"
          />

          <StatusRow
            icon={Database}
            title="PostgreSQL & Prisma"
            subtitle={
              health?.checks?.database?.message ||
              'Database connectivity check via Prisma ORM'
            }
            pillState={dbState}
            pillLabel={dbLabel}
            toneClass="bg-mint-100 text-mint-600"
          />

          <StatusRow
            icon={ShieldCheck}
            title="Auth Configuration (JWT)"
            subtitle="Checks whether JWT_SECRET is set in backend/.env"
            pillState={loading ? 'loading' : !health ? 'offline' : authConfigured ? 'connected' : 'degraded'}
            pillLabel={loading ? 'Checking...' : !health ? 'Unknown' : authConfigured ? 'Configured' : 'Pending .env'}
            toneClass="bg-peach-100 text-peach-500"
          />

          <StatusRow
            icon={Sparkles}
            title="AI Integration (Backend LLM)"
            subtitle="API keys remain strictly on the backend server"
            pillState={loading ? 'loading' : !health ? 'offline' : aiConfigured ? 'connected' : 'degraded'}
            pillLabel={loading ? 'Checking...' : !health ? 'Unknown' : aiConfigured ? 'Configured' : 'Pending .env'}
            toneClass="bg-cream-100 text-ink-700"
          />
        </div>
      </Card>
    </section>
  );
};
