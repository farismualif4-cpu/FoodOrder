import { Activity, Database, Layers, RefreshCw, Shield } from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { ErrorState } from '../components/common/ErrorState';
import { useApiHealth } from '../hooks/useApiHealth';

export function HomePage() {
  const { health, loading, error, refresh } = useApiHealth();

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-orange-100 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
          Stage 1 · Project Setup & Database Foundation
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
          Welcome to FoodOrder Platform
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-navy-muted sm:text-base">
          Multi-role online food ordering platform built with React 19, Vite, Tailwind CSS,
          Express.js, Prisma ORM, and PostgreSQL.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary-light p-2.5 text-primary">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-navy">Modular Architecture</h2>
              <p className="text-xs text-navy-muted">Separated frontend, backend & docs</p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary-light p-2.5 text-primary">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-navy">PostgreSQL + Prisma</h2>
              <p className="text-xs text-navy-muted">10 relational models with Decimal pricing</p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary-light p-2.5 text-primary">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-navy">Security-First Design</h2>
              <p className="text-xs text-navy-muted">Helmet, CORS, rate limit & Zod ready</p>
            </div>
          </div>
        </Card>
      </section>

      <section>
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Activity className="h-5 w-5 text-primary" />
              <h2 className="text-base font-bold text-navy">Backend API Health Status</h2>
            </div>
            <Button variant="secondary" onClick={refresh} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Check Again
            </Button>
          </div>

          {loading && <LoadingSkeleton rows={2} />}

          {!loading && error && (
            <ErrorState
              title="Backend API Unavailable"
              message={error}
              onRetry={refresh}
            />
          )}

          {!loading && !error && health && (
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-cream p-3.5">
                <p className="text-xs text-navy-muted">Service</p>
                <p className="mt-1 text-sm font-bold text-navy">{health.service}</p>
              </div>
              <div className="rounded-xl bg-cream p-3.5">
                <p className="text-xs text-navy-muted">API Status</p>
                <p className="mt-1 text-sm font-bold uppercase text-primary-dark">
                  {health.status}
                </p>
              </div>
              <div className="rounded-xl bg-cream p-3.5">
                <p className="text-xs text-navy-muted">Database</p>
                <p className="mt-1 text-sm font-bold uppercase text-navy">
                  {health.database}
                </p>
              </div>
              <div className="rounded-xl bg-cream p-3.5">
                <p className="text-xs text-navy-muted">Environment</p>
                <p className="mt-1 text-sm font-bold uppercase text-navy">
                  {health.environment}
                </p>
              </div>
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
