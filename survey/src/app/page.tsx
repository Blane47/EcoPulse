import SurveyForm from "./survey-form";

export default function Home() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
            </svg>
          </div>
          <div>
            <p className="font-display text-lg font-bold leading-tight">EcoPulse</p>
            <p className="text-sm text-body">Smart waste management for Buea</p>
          </div>
        </div>
      </header>
      <SurveyForm />
      <footer className="mx-auto max-w-3xl px-5 pb-10 text-sm text-body">
        A B.Tech Software Engineering final-year project, College of Technology, University of Buea.
        Answers are anonymous and used only for this academic project.
      </footer>
    </main>
  );
}
