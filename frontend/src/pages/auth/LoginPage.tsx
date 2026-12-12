import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { useSimulatedAuth } from '../../contexts/SimulatedAuthContext';

interface FieldErrors {
  identifier?: string;
  password?: string;
}

interface SimulatedAccount {
  identifier: string;
  password: string;
  name: string;
  role: 'OWNER' | 'KEEPER';
}

// Data simulasi lokal untuk menguji interaksi UI sebelum integrasi backend.
const SIMULATED_ACCOUNTS: readonly SimulatedAccount[] = [
  {
    identifier: 'owner@warung.id',
    password: 'warung123',
    name: 'Mbak Hesti',
    role: 'OWNER',
  },
  {
    identifier: 'keeper@warung.id',
    password: 'warung123',
    name: 'Penjaga Warung',
    role: 'KEEPER',
  },
];

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useSimulatedAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [simulatedSession, setSimulatedSession] = useState<SimulatedAccount | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current !== null) {
        window.clearTimeout(submitTimerRef.current);
      }
    };
  }, []);

  const validateForm = (): FieldErrors => {
    const errors: FieldErrors = {};

    if (!identifier.trim()) {
      errors.identifier = 'Username atau email wajib diisi.';
    }

    if (!password.trim()) {
      errors.password = 'Kata sandi wajib diisi.';
    }

    return errors;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setFormError(null);
    setSimulatedSession(null);

    const errors = validateForm();
    if (errors.identifier || errors.password) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    const normalizedIdentifier = identifier.trim().toLowerCase();

    submitTimerRef.current = window.setTimeout(() => {
      const matchedAccount = SIMULATED_ACCOUNTS.find(
        (account) =>
          account.identifier === normalizedIdentifier &&
          account.password === password,
      );

      setIsSubmitting(false);

      if (!matchedAccount) {
        setFormError('Username/email atau kata sandi tidak valid.');
        return;
      }

      setSimulatedSession(matchedAccount);
      login({ name: matchedAccount.name, role: matchedAccount.role });
      navigate('/dashboard', { replace: true });
    }, 650);
  };

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-text-primary flex items-center justify-center sm:px-6">
      <div className="w-full max-w-[420px] flex flex-col gap-6">
        <header className="flex flex-col items-start gap-2">
          <span className="inline-flex items-center rounded-pill bg-primary-soft px-2.5 py-1 text-caption text-primary">
            DATA SIMULASI
          </span>
          <div>
            <h1 className="text-heading-page text-text-primary">
              Warung Sembako Mbak Hesti
            </h1>
            <p className="mt-1 text-body text-text-secondary">
              Pengelolaan stok dan daftar restock barang
            </p>
          </div>
        </header>

        <section
          aria-labelledby="login-heading"
          className="rounded-dialog border border-border bg-surface p-6 sm:p-8"
        >
          <div className="mb-6">
            <h2 id="login-heading" className="text-heading-section text-text-primary">
              Masuk ke Aplikasi
            </h2>
            <p className="mt-1 text-body text-text-secondary">
              Gunakan akun pemilik atau penjaga warung yang sudah terdaftar.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="mb-6 rounded-large border border-feedback-danger/30 bg-feedback-danger-bg px-3.5 py-2.5 text-body text-feedback-danger"
            >
              {formError}
            </div>
          )}

          {simulatedSession && (
            <div
              role="status"
              className="mb-6 rounded-large border border-feedback-success/30 bg-feedback-success-bg px-3.5 py-2.5 text-body text-feedback-success"
            >
              Simulasi login berhasil sebagai{' '}
              <span className="font-semibold">{simulatedSession.name}</span> (
              {simulatedSession.role}). Integrasi dashboard belum dihubungkan.
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
            <TextField
              label="Username atau Email"
              name="identifier"
              type="text"
              value={identifier}
              onChange={(event) => {
                setIdentifier(event.target.value);
                if (fieldErrors.identifier) {
                  setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                }
                if (formError) {
                  setFormError(null);
                }
              }}
              placeholder="Contoh: owner@warung.id"
              error={fieldErrors.identifier}
              disabled={isSubmitting}
              required
              autoComplete="username"
            />

            <TextField
              label="Kata Sandi"
              name="password"
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
                if (formError) {
                  setFormError(null);
                }
              }}
              placeholder="Masukkan kata sandi"
              error={fieldErrors.password}
              disabled={isSubmitting}
              required
              autoComplete="current-password"
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              isLoading={isSubmitting}
              loadingText="Memproses..."
            >
              Masuk
            </Button>
          </form>

          <footer className="mt-6 border-t border-border pt-4 text-caption text-text-secondary space-y-1.5">
            <p>
              Tidak ada registrasi publik. Akun dikelola oleh pemilik warung.
            </p>
            <p>
              Akun uji simulasi:{' '}
              <span className="font-semibold text-text-primary">
                owner@warung.id
              </span>{' '}
              atau{' '}
              <span className="font-semibold text-text-primary">
                keeper@warung.id
              </span>{' '}
              (sandi:{' '}
              <span className="font-semibold text-text-primary">warung123</span>).
            </p>
          </footer>
        </section>
      </div>
    </main>
  );
}
