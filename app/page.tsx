import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  GraduationCap,
  School,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

const workspaces = [
  {
    href: "/student",
    label: "For students",
    title: "Build a profile that tells your story.",
    description:
      "Keep your progress, interests, and achievements together in one place.",
    action: "Explore the student page",
    icon: GraduationCap,
    className: "bg-secondary text-primary",
  },
  {
    href: "/teacher",
    label: "For teachers",
    title: "See the student beyond the score.",
    description:
      "Bring learning progress and personal milestones into a fuller picture.",
    action: "Explore the teacher page",
    icon: School,
    className: "bg-accent text-accent-foreground",
  },
];

export default function Home() {
  return (
    <main>
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-36 -top-44 size-[30rem] rounded-full bg-primary/5 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-6 pb-16 pt-16 sm:px-10 sm:pb-20 sm:pt-20 lg:px-12 lg:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-medium text-muted-foreground shadow-sm">
              <Sparkles aria-hidden="true" className="size-4 text-primary" />
              A shared space for the school community
            </div>
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.05em] text-foreground sm:text-6xl">
              Student progress, seen from{" "}
              <span className="text-primary">every side.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
              Smart Student Profile Management brings learning, strengths, and
              achievements into a profile that can grow with every student.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:mt-16 md:grid-cols-2">
            {workspaces.map((workspace) => {
              const Icon = workspace.icon;
              return (
                <article
                  key={workspace.href}
                  className="group rounded-[1.75rem] border border-border bg-card p-7 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg sm:p-9"
                >
                  <div className="flex items-start justify-between gap-5">
                    <span
                      className={`flex size-14 items-center justify-center rounded-2xl ${workspace.className}`}
                    >
                      <Icon aria-hidden="true" className="size-7" />
                    </span>
                    <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
                      {workspace.label}
                    </span>
                  </div>
                  <h2 className="mt-8 max-w-md text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-3xl">
                    {workspace.title}
                  </h2>
                  <p className="mt-3 max-w-lg leading-7 text-muted-foreground">
                    {workspace.description}
                  </p>
                  <Link
                    href={workspace.href}
                    className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary"
                  >
                    {workspace.action}
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 transition-transform group-hover:translate-x-1"
                    />
                  </Link>
                </article>
              );
            })}
          </div>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground sm:flex-row">
            <UsersRound aria-hidden="true" className="size-5 text-primary" />
            <p>
              Designed for students and teachers, with administrators supporting
              the school community.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 sm:px-10 md:grid-cols-3 lg:px-12">
          <div className="flex items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              <BookOpenCheck aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="font-semibold text-foreground">A fuller profile</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Dream big, work hard, achieve it.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              <UsersRound aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="font-semibold text-foreground">A shared view</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Support each other throughout your journey.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              <Sparkles aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="font-semibold text-foreground">Room to grow</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Work hard in silence, let your success make noise.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-8 text-sm text-muted-foreground sm:px-10 md:flex-row md:items-center md:justify-between lg:px-12">
        <p>
          <span className="font-semibold text-foreground">SSPM</span> · Smart
          Student Profile Management
        </p>
        <Link
          href="/teacher"
          className={buttonVariants({
            variant: "link",
            size: "sm",
            className: "h-auto w-fit p-0 text-muted-foreground",
          })}
        >
          Teacher workspace
        </Link>
      </footer>
    </main>
  );
}
