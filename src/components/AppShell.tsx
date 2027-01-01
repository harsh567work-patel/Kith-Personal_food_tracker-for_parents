import { useState, type ReactNode } from 'react';
import { Check, Copy, Globe, LogOut, Radio } from 'lucide-react';
import { useLanguage } from '../lib/useLanguage';
import { useAuthFamily } from '../lib/useAuthFamily';
import { Button } from './ui/Button';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { t, toggleLang } = useLanguage();
  const { session, signOut } = useAuthFamily();
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    if (!session?.joinCode) return;
    try {
      await navigator.clipboard.writeText(session.joinCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="min-h-screen bg-kh-bg text-kh-ink">
      <header className="border-b border-kh-border bg-kh-elevated/90 backdrop-blur-xs">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="font-serif text-xl font-bold tracking-tight text-kh-primary">
              {t.appName}
            </p>
            {session ? (
              <p className="text-sm text-kh-muted">{session.familyName}</p>
            ) : (
              <p className="text-sm text-kh-muted">{t.tagline}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {session && (
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex min-h-tap items-center gap-2 rounded-xl border border-kh-border bg-kh-surface px-3 py-2 text-base font-semibold text-kh-ink hover:bg-kh-warm-soft"
              >
                <span className="text-sm font-normal text-kh-muted">
                  {t.familyCodeLabel}:
                </span>
                <span className="tracking-wider">{session.joinCode}</span>
                {copied ? (
                  <Check className="h-4 w-4 text-kh-primary" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 text-kh-muted" aria-hidden="true" />
                )}
              </button>
            )}

            <Button variant="secondary" onClick={toggleLang} className="px-3.5 py-2">
              <Globe className="h-4 w-4 text-kh-primary" aria-hidden="true" />
              <span>{t.langToggleLabel}</span>
            </Button>

            {session && (
              <Button variant="ghost" onClick={() => void signOut()} className="px-3 py-2">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{t.signOut}</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {session && session.mode === 'local' && (
        <div className="border-b border-kh-border bg-kh-warm-soft px-4 py-2.5">
          <div className="mx-auto flex max-w-2xl items-start gap-2.5 text-sm text-kh-ink">
            <Radio className="mt-0.5 h-4 w-4 shrink-0 text-kh-warm" aria-hidden="true" />
            <p>
              <span className="font-semibold">{t.localPreviewBadge}: </span>
              {t.localPreviewHint}
            </p>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-2xl px-4 py-6">{children}</main>
    </div>
  );
}
