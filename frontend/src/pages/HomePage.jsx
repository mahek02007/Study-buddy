import { ArrowDown, GraduationCap, School, Trophy, Sparkles } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar.jsx';
import { Footer } from '../components/layout/Footer.jsx';
import { PageContainer } from '../components/layout/PageContainer.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { StudyMascot } from '../components/illustrations/StudyMascot.jsx';
import { SystemStatusSection } from '../components/home/SystemStatusSection.jsx';
import { RoadmapSection } from '../components/home/RoadmapSection.jsx';
import { useHealthCheck } from '../hooks/useHealthCheck.js';

const AUDIENCE_TAGS = [
  { label: 'School Students', icon: School, color: 'mint' },
  { label: 'College Learners', icon: GraduationCap, color: 'lavender' },
  { label: 'Competitive Exams', icon: Trophy, color: 'peach' },
];

export const HomePage = () => {
  const { data: health, loading, error, refresh } = useHealthCheck();

  const navStatusState = loading
    ? 'loading'
    : !health
      ? 'offline'
      : health.status === 'ok'
        ? 'connected'
        : 'degraded';

  const navStatusLabel = loading
    ? 'Checking API...'
    : !health
      ? 'API Offline'
      : health.status === 'ok'
        ? 'API & DB Ready'
        : 'API Online · Setup Pending';

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar statusState={navStatusState} statusLabel={navStatusLabel} />

      <main className="flex-1">
        <section id="overview" className="py-12 sm:py-16 lg:py-20">
          <PageContainer>
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7 text-center lg:text-left">
                <Badge color="lavender" className="mb-5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Project Foundation Ready
                </Badge>

                <h1 className="font-display text-4xl font-extrabold leading-tight text-ink-900 sm:text-5xl lg:text-[3.4rem]">
                  Meet <span className="text-lavender-600">Study Buddy</span>, your calm & smart AI
                  learning companion.
                </h1>

                <p className="mx-auto mt-5 max-w-xl text-base font-medium leading-relaxed text-ink-700 sm:text-lg lg:mx-0">
                  Built on a clean React + Vite + Tailwind CSS frontend and an Express + Prisma +
                  PostgreSQL backend. This foundation gives every student a welcoming, scalable
                  home before we add AI tutoring, authentication, notes, and analytics.
                </p>

                <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
                  {AUDIENCE_TAGS.map(({ label, icon: Icon, color }) => (
                    <Badge key={label} color={color} className="px-3.5 py-1.5 text-xs">
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </Badge>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                  <a href="#system-status">
                    <Button variant="primary" size="lg">
                      Inspect Live Status
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                  </a>
                  <a href="#roadmap">
                    <Button variant="secondary" size="lg">
                      Explore Roadmap
                    </Button>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-[2.25rem] border border-white bg-white/70 p-4 sm:p-6 shadow-float backdrop-blur-sm">
                  <StudyMascot />
                </div>
              </div>
            </div>
          </PageContainer>
        </section>

        <PageContainer>
          <SystemStatusSection
            health={health}
            loading={loading}
            error={error}
            onRefresh={refresh}
          />
          <RoadmapSection />
        </PageContainer>
      </main>

      <Footer />
    </div>
  );
};
