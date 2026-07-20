export default function Home() {
  return (
    <main className="min-h-screen bg-sky-900 text-white">
      <section className="mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center px-6 py-20 text-center">
        {/* Badge */}
        <span className="mb-6 rounded-full border border-red-500/40 bg-red-600/10 px-4 py-2 text-sm font-medium text-red-400">
          EvaSUE Ethiopia • Staff ID Management System
        </span>

        {/* Title */}
        <h1 className="max-w-4xl text-5xl font-extrabold leading-tight md:text-6xl">
          Staff ID
          <span className="text-red-500"> Management </span>
          System
        </h1>

        {/* Description */}
        <p className="mt-8 max-w-4xl text-lg leading-8 text-slate-300">
          EvaSUE Ethiopia (Evangelical Students' and Graduates' Union of
          Ethiopia) is a campus ministry organization serving students and
          graduates across Ethiopia. The organization has more than 130 staff
          members working across universities, colleges, regional offices, media,
          finance, software development, and other ministries.
        </p>

        <p className="mt-6 max-w-4xl text-lg leading-8 text-slate-300">
          This Staff ID Management System provides a centralized platform to
          register staff members and generate secure, verifiable identification
          cards containing staff information, photographs, barcodes, and QR
          codes for official organizational use.
        </p>

        {/* Buttons */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <button className="rounded-lg bg-red-600 px-8 py-3 font-semibold transition hover:bg-red-700">
            Get Started
          </button>

          <button className="rounded-lg border border-slate-600 px-8 py-3 font-semibold text-slate-200 transition hover:border-red-500 hover:text-red-400">
            Learn More
          </button>
        </div>

        {/* Statistics */}
        <div className="mt-20 grid w-full max-w-5xl gap-6 md:grid-cols-4">
          <div className="rounded-xl border border-sky-700 bg-sky-800/40 p-6 backdrop-blur">
            <h2 className="text-3xl font-bold text-red-500">130+</h2>
            <p className="mt-2 text-slate-300">Staff Members</p>
          </div>

          <div className="rounded-xl border border-sky-700 bg-sky-800/40 p-6 backdrop-blur">
            <h2 className="text-3xl font-bold text-red-500">10</h2>
            <p className="mt-2 text-slate-300">Regions</p>
          </div>

          <div className="rounded-xl border border-sky-700 bg-sky-800/40 p-6 backdrop-blur">
            <h2 className="text-3xl font-bold text-red-500">QR</h2>
            <p className="mt-2 text-slate-300">Code Verification</p>
          </div>

          <div className="rounded-xl border border-sky-700 bg-sky-800/40 p-6 backdrop-blur">
            <h2 className="text-3xl font-bold text-red-500">24/7</h2>
            <p className="mt-2 text-slate-300">Digital Management</p>
          </div>
        </div>
      </section>
    </main>
  );
}