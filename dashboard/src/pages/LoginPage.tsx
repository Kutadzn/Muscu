import { Dumbbell, LoaderCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useData } from '~/data/DataProvider';

/** Connexion avec le meme compte que l'app. Les inscriptions sont fermees : rien a creer ici. */
export function LoginPage() {
  const { signIn } = useData();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(await signIn(email.trim(), password));
    setBusy(false);
  };

  return (
    <div className="grid min-h-screen place-items-center px-6">
      <form onSubmit={submit} className="glass w-full max-w-[420px] p-9" aria-describedby={error ? 'login-error' : undefined}>
        <span className="mb-8 grid h-12 w-12 place-items-center rounded-full bg-muscu text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_8px_18px_-8px_rgb(var(--muscu)/0.8)]">
          <Dumbbell size={22} strokeWidth={2.3} aria-hidden />
        </span>
        <h1 className="font-display text-[44px] font-bold leading-none tracking-[-0.04em]">Connexion</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-2">Le même compte que l’app Muscu sur ton téléphone.</p>

        <label className="mt-8 block text-[14px] font-medium text-ink-2" htmlFor="email">
          E-mail
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field mt-2"
        />
        <label className="mt-5 block text-[14px] font-medium text-ink-2" htmlFor="password">
          Mot de passe
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field mt-2"
        />
        {error && (
          <p id="login-error" role="alert" className="mt-5 text-[14px] font-medium text-sante-ink">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="pill pill-primary mt-8 w-full justify-center !h-12 text-[15px]">
          {busy && <LoaderCircle size={17} className="animate-spin" aria-hidden />}
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </div>
  );
}

/** Ecrans d'attente et d'erreur, dans le meme verre. */
export function StatusPage({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="glass w-full max-w-[460px] p-9">
        <h1 className="font-display text-[34px] font-bold leading-tight tracking-[-0.03em]">{title}</h1>
        {children && <div className="mt-3 text-[16px] leading-relaxed text-ink-2">{children}</div>}
      </div>
    </div>
  );
}
