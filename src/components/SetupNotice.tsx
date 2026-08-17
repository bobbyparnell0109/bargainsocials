/**
 * Rendered instead of the app when the Supabase environment variables are
 * missing, so a fresh clone explains itself rather than throwing.
 */
export function SetupNotice() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50 p-6">
      <div className="card flex max-w-lg flex-col gap-4 p-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-bay-600 text-lg font-black text-white">
          B
        </span>

        <div>
          <h1 className="text-xl font-extrabold text-ink-950">Connect Bargain Bay to Supabase</h1>
          <p className="mt-1 text-sm leading-relaxed text-ink-600">
            The app needs a Supabase project before it can load the feed.
          </p>
        </div>

        <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed text-ink-600">
          <li>
            Create a project at{' '}
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-bay-700 underline"
            >
              supabase.com/dashboard
            </a>
            .
          </li>
          <li>
            Run <code className="rounded bg-ink-100 px-1 py-0.5 text-xs">
              supabase/migrations/20250101000000_init.sql
            </code>{' '}
            in the SQL editor.
          </li>
          <li>
            Copy <code className="rounded bg-ink-100 px-1 py-0.5 text-xs">.env.example</code> to{' '}
            <code className="rounded bg-ink-100 px-1 py-0.5 text-xs">.env</code> and fill in
            your project URL and anon key.
          </li>
          <li>Restart the dev server.</li>
        </ol>

        <pre className="overflow-x-auto rounded-xl bg-ink-950 p-4 text-xs leading-relaxed text-ink-100">
          {`VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key`}
        </pre>

        <p className="text-xs text-ink-400">
          Deploying to Vercel? Add the same two variables under Project Settings →
          Environment Variables.
        </p>
      </div>
    </div>
  )
}
