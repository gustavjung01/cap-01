import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useClerk } from '@clerk/clerk-react';
import { ArrowRight, BadgeCheck, BookOpen, KeyRound, Laptop, Sparkles, ShieldCheck, Users } from 'lucide-react';

type FeatureCard = {
  title: string;
  desc: string;
  icon: ReactNode;
};

type StepCard = {
  no: string;
  title: string;
  desc: string;
};

const features: FeatureCard[] = [
  {
    title: 'Bám sát chương trình',
    desc: 'Nội dung được tổ chức theo lớp, theo môn, dễ theo dõi cho phụ huynh và học sinh.',
    icon: <BookOpen className="h-5 w-5" />,
  },
  {
    title: 'Dễ hiểu, dễ nhớ',
    desc: 'Giải thích gọn gàng, trực quan, phù hợp với học sinh tiểu học.',
    icon: <Sparkles className="h-5 w-5" />,
  },
  {
    title: 'An toàn cho trẻ',
    desc: 'Trang chào mừng sạch, ít nhiễu, tập trung vào việc học và kích hoạt.',
    icon: <ShieldCheck className="h-5 w-5" />,
  },
];

const steps: StepCard[] = [
  {
    no: '1',
    title: 'Đăng nhập tài khoản',
    desc: 'Dùng Clerk để vào khu học tập và đồng bộ trạng thái cá nhân.',
  },
  {
    no: '2',
    title: 'Dùng thử hoặc xem gói AI',
    desc: 'Có thể xem trước, rồi mua gói phù hợp khi cần mở đầy đủ tính năng AI.',
  },
  {
    no: '3',
    title: 'Bắt đầu học ngay',
    desc: 'Chọn lớp, chọn môn, rồi vào luồng học quen thuộc của Học Hứng Khởi.',
  },
];

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-sky-600" />
        <p className="text-sm font-medium text-slate-500">Đang tải trang chào mừng...</p>
      </div>
    </div>
  );
}

function LandingButton({
  children,
  onClick,
  variant = 'primary',
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
}) {
  const base =
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition duration-200 focus:outline-none focus-visible:ring-4';
  const primary =
    'bg-slate-950 text-white shadow-[0_14px_32px_rgba(15,23,42,0.22)] hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:ring-slate-300';
  const secondary =
    'border border-slate-200 bg-white text-slate-900 shadow-[0_12px_28px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 hover:border-slate-300 focus-visible:ring-slate-200';

  return (
    <button onClick={onClick} className={`${base} ${variant === 'primary' ? primary : secondary}`}>
      {children}
    </button>
  );
}

export function RootLandingPage() {
  const navigate = useNavigate();
  const { isLoaded, isSignedIn } = useAuth();
  const { openSignIn } = useClerk();

  if (!isLoaded) {
    return <LoadingScreen />;
  }

  if (isSignedIn) {
    navigate('/home', { replace: true });
    return null;
  }

  const openLogin = () => {
    openSignIn({
      afterSignInUrl: `${window.location.origin}/cap-01/#/home`,
    });
  };

  return (
    <main className="root-landing-page root-landing-simple relative min-h-screen overflow-y-auto bg-slate-50 font-sans text-slate-950">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.18),transparent_52%)]" />

      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-4 sm:px-6 lg:px-8 lg:py-5">
        <header className="flex items-center justify-between rounded-[28px] border border-white/70 bg-white/90 px-4 py-3 shadow-card backdrop-blur-sm sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-[0_10px_24px_rgba(15,23,42,0.18)]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-sky-700">Học Cấp 01</p>
              <p className="truncate text-sm font-semibold text-slate-900">Học Hứng Khởi</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/pricing')}
              className="hidden rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950 sm:inline-flex"
            >
              Mua AI
            </button>
            <LandingButton onClick={openLogin}>Đăng nhập</LandingButton>
          </div>
        </header>

        <section className="grid gap-8 py-7 lg:grid-cols-[1.04fr_0.96fr] lg:items-start lg:py-9">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-1.5 text-xs font-bold text-sky-700 shadow-sm">
              <BadgeCheck className="h-3.5 w-3.5" />
              Dành cho phụ huynh đồng hành cùng con
            </div>

            <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              Một trang học gọn gàng, rõ ràng và dễ bắt đầu hơn.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              Học Hứng Khởi giúp phụ huynh và học sinh tiểu học đi vào bài học nhanh hơn, với giao diện sạch,
              nội dung bám sát chương trình và luồng kích hoạt rõ ràng.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <LandingButton onClick={openLogin}>
                Bắt đầu ngay
                <ArrowRight className="h-4 w-4" />
              </LandingButton>
              <LandingButton onClick={() => navigate('/pricing')} variant="secondary">
                <KeyRound className="h-4 w-4" />
                Xem gói AI
              </LandingButton>
            </div>

            <div className="mt-7 flex flex-wrap gap-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 shadow-sm ring-1 ring-slate-100">
                <Laptop className="h-4 w-4 text-sky-600" />
                Học trên web và desktop
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 shadow-sm ring-1 ring-slate-100">
                <Users className="h-4 w-4 text-emerald-600" />
                Phụ huynh dễ theo dõi
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-4 top-10 h-32 w-32 rounded-full bg-sky-200/35 blur-3xl" />
            <div className="absolute -bottom-6 right-0 h-28 w-28 rounded-full bg-amber-200/40 blur-3xl" />

            <div className="relative overflow-hidden rounded-[32px] border border-white/70 bg-white p-4 shadow-card">
              <div className="mb-4 flex items-center justify-between gap-3 rounded-[24px] bg-slate-950 px-4 py-3 text-white">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-sky-200">Trang chào mừng</p>
                  <p className="mt-1 text-sm font-semibold">Từ đây vào luồng học chỉ còn một chạm</p>
                </div>
                <div className="rounded-2xl bg-white/10 px-3 py-2 text-xs font-bold text-sky-100 ring-1 ring-white/15">
                  2026
                </div>
              </div>

              <img
                src={`${import.meta.env.BASE_URL}image/landing-hero.jpg`}
                alt="Phụ huynh đồng hành cùng con học tiểu học"
                className="aspect-[4/3] w-full rounded-[24px] object-cover"
                loading="eager"
                decoding="async"
              />

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {features.slice(0, 2).map((item) => (
                  <article
                    key={item.title}
                    className="rounded-[20px] border border-slate-100 bg-slate-50 p-4 shadow-[0_8px_20px_rgba(15,23,42,0.04)]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-sky-700 shadow-sm ring-1 ring-slate-100">
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold text-slate-900">{item.title}</h2>
                        <p className="mt-1 text-xs leading-5 text-slate-600">{item.desc}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 pb-8 md:grid-cols-3">
          {features.map((item) => (
            <article
              key={item.title}
              className="rounded-[24px] border border-white/80 bg-white/95 p-5 shadow-card backdrop-blur-sm"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 ring-1 ring-sky-100">
                {item.icon}
              </div>
              <h3 className="mt-4 text-[15px] font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.desc}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-4 pb-8 lg:grid-cols-3">
          {steps.map((step) => (
            <article
              key={step.no}
              className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-card"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-950 text-sm font-black text-white">
                  {step.no}
                </div>
                <h3 className="text-[15px] font-bold text-slate-900">{step.title}</h3>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">{step.desc}</p>
            </article>
          ))}
        </section>

        <section className="pb-3">
          <div className="overflow-hidden rounded-[32px] bg-gradient-to-br from-slate-950 via-slate-900 to-sky-900 px-5 py-6 text-white shadow-[0_18px_40px_rgba(15,23,42,0.24)] sm:px-7 sm:py-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.28em] text-sky-200">Sẵn sàng bắt đầu</p>
                <h2 className="mt-3 text-2xl font-black leading-tight sm:text-3xl">
                  Vào lớp học của bạn bằng một trang mở đầu gọn hơn, sạch hơn.
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
                  Nếu cần xem gói AI hoặc mua Dopi, đi sang trang gói AI trên web chủ. Nếu muốn vào học ngay, đăng nhập là xong.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <LandingButton onClick={openLogin}>
                  Vào học ngay
                  <ArrowRight className="h-4 w-4" />
                </LandingButton>
                <LandingButton onClick={() => navigate('/pricing')} variant="secondary">
                  <KeyRound className="h-4 w-4" />
                  Mở trang gói AI
                </LandingButton>
              </div>
            </div>
          </div>
        </section>

        <footer className="flex flex-col gap-2 py-6 text-center text-xs text-slate-500">
          <p>Học Hứng Khởi 2026</p>
          <p>Trang chào mừng dành cho phụ huynh và học sinh tiểu học.</p>
        </footer>
      </div>
    </main>
  );
}

