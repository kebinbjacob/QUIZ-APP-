import { AlertTriangle, Database, Terminal } from 'lucide-react';
import { Footer } from './Footer';

export function SetupNotice() {
  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-3xl border border-amber-500/30 bg-slate-900/90 p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">Supabase Configuration Needed</h1>
            <p className="text-sm text-slate-400">
              Add your Supabase environment variables to connect your live database.
            </p>
          </div>
        </div>

        <div className="space-y-3 text-sm text-slate-300">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <Database className="h-4 w-4" />
              <span>1. Run SQL Migration</span>
            </div>
            <p className="text-slate-400">
              Run <code className="text-slate-200">supabase/schema.sql</code> in your Supabase SQL
              Editor.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-emerald-300">
              <Terminal className="h-4 w-4" />
              <span>2. Configure Environment Variables</span>
            </div>
            <p className="text-slate-400">
              Set <code className="text-slate-200">VITE_SUPABASE_URL</code> and{' '}
              <code className="text-slate-200">VITE_SUPABASE_ANON_KEY</code> in{' '}
              <code className="text-slate-200">.env</code> (local) or Vercel Project Settings →
              Environment Variables (production), then redeploy.
            </p>
          </div>
        </div>
        <Footer className="pt-2 pb-0" />
      </div>
    </div>
  );
}
