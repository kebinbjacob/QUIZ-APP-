import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Database, Monitor, Play, Smartphone, Terminal } from 'lucide-react';
import { DEMO_EVENT_CODE, DEMO_EVENT_ID, setDemoModeEnabled } from '../lib/demoAdapter';

export function SetupNotice() {
  const navigate = useNavigate();

  const launchDemo = (path: string) => {
    setDemoModeEnabled(true);
    navigate(path);
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-3xl border border-amber-500/30 bg-slate-900/90 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">Supabase Configuration Needed</h1>
            <p className="text-sm text-slate-400">
              Connect Supabase for live cloud sync, or launch the offline interactive preview.
            </p>
          </div>
        </div>

        {/* Interactive Demo Preview Buttons */}
        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 to-slate-950/80 p-4 space-y-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
            Instant Interactive Preview (No Supabase Required)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => launchDemo(`/host/${DEMO_EVENT_ID}`)}
              className="min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-3 py-2 flex items-center justify-center gap-1.5"
            >
              <Play className="h-4 w-4" /> Host Console
            </button>
            <button
              type="button"
              onClick={() => launchDemo(`/screen/${DEMO_EVENT_ID}`)}
              className="min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-3 py-2 flex items-center justify-center gap-1.5"
            >
              <Monitor className="h-4 w-4" /> Big Screen
            </button>
            <button
              type="button"
              onClick={() => launchDemo(`/join/${DEMO_EVENT_CODE}`)}
              className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs px-3 py-2 flex items-center justify-center gap-1.5"
            >
              <Smartphone className="h-4 w-4" /> Mobile View
            </button>
          </div>
        </div>

        <div className="space-y-3 text-sm text-slate-300">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <Database className="h-4 w-4" />
              <span>1. Run SQL Migration</span>
            </div>
            <p className="text-slate-400">
              Copy <code className="text-slate-200">supabase/schema.sql</code> into your Supabase
              SQL Editor and run it.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-emerald-300">
              <Terminal className="h-4 w-4" />
              <span>2. Create .env File</span>
            </div>
            <p className="text-slate-400">
              Copy <code className="text-slate-200">.env.example</code> to{' '}
              <code className="text-slate-200">.env</code> and set{' '}
              <code className="text-slate-200">VITE_SUPABASE_URL</code> and{' '}
              <code className="text-slate-200">VITE_SUPABASE_ANON_KEY</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
