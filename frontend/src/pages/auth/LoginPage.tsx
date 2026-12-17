import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package } from 'lucide-react';
import { normalizeApiError } from '../../api/client';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { useAuthStore } from '../../stores/auth.store';

interface FieldErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Halaman login bersama untuk OWNER dan KEEPER yang terhubung ke backend auth.
export function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Memvalidasi input email dan kata sandi sebelum mengirim permintaan ke backend.
  const validateForm = (): FieldErrors => {
    const errors: FieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Email wajib diisi.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Format email tidak valid.';
    }

    if (!password.trim()) {
      errors.password = 'Kata sandi wajib diisi.';
    }

    return errors;
  };

  // Mengirim kredensial ke Zustand login action dan memetakan error API secara proporsional.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setFormError(null);

    const errors = validateForm();
    if (errors.email || errors.password) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const apiError = normalizeApiError(error);

      if (apiError.kind === 'validation' && apiError.fieldErrors) {
        setFieldErrors({
          email: apiError.fieldErrors.email,
          password: apiError.fieldErrors.password,
        });

        if (!apiError.fieldErrors.email && !apiError.fieldErrors.password) {
          setFormError(apiError.message);
        }
      } else {
        setFormError(apiError.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen bg-background text-text-primary">
      <aside
        aria-label="Identitas aplikasi"
        className="hidden min-[1025px]:flex min-[1025px]:w-[44%] flex-col justify-between bg-primary p-12 text-surface"
      >
        <div className="space-y-4">
          <p className="text-caption font-semibold uppercase tracking-wider text-surface/80">
            STOK &amp; RESTOCK
          </p>
          <h1 className="text-display text-surface">
            Warung Sembako Mbak Hesti
          </h1>
          <p className="max-w-md text-body-large text-surface/90">
            Stok yang rapi. Restock yang lebih terencana.
          </p>
        </div>

        <div className="flex items-center gap-4 border-t border-surface/20 pt-6">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-large bg-surface/15 text-surface">
            <Package className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-body text-surface/85">
            Pantau stok produk harian dan daftar barang yang perlu segera diisi ulang.
          </p>
        </div>
      </aside>

      <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 min-[1025px]:w-[56%] min-[1025px]:px-12">
        <div className="flex w-full max-w-[420px] flex-col gap-6">
          <header className="flex flex-col items-start gap-2 min-[1025px]:hidden">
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

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
            <TextField
              label="Email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
                if (formError) {
                  setFormError(null);
                }
              }}
              placeholder="Contoh: owner@warung.id"
              error={fieldErrors.email}
              disabled={isSubmitting}
              required
              autoComplete="email"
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

          <footer className="mt-6 border-t border-border pt-4 text-caption text-text-secondary">
            <p>
              Tidak ada registrasi publik. Akun dikelola oleh pemilik warung.
            </p>
          </footer>
        </section>
        </div>
      </div>
    </main>
  );
}
