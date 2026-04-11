import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import Head from 'next/head';
import api from '@/lib/axios';
import { useAuthStore } from '@/stores/useAuthStore';

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated, hydrate } = useAuthStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    hydrate();
    setMounted(true);
  }, [hydrate]);

  useEffect(() => {
    if (mounted && isAuthenticated) {
      router.push('/wizard/step-1');
    }
  }, [mounted, isAuthenticated, router]);

  const loginMutation = useMutation({
    mutationFn: async (data: { username: string; password: string }) => {
      const response = await api.post('/api/login', data);
      return response.data;
    },
    onSuccess: (data) => {
      if (data.success && data.data?.token) {
        login(data.data.token);
        toast.success(`Selamat datang, ${data.data.username}! (${data.data.role})`);
        router.push('/wizard/step-1');
      } else {
        toast.error(data.message || 'Login gagal');
      }
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Terjadi kesalahan saat login';
      toast.error(message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error('Username dan password wajib diisi');
      return;
    }
    loginMutation.mutate({ username, password });
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-dark-900">
        <div className="animate-pulse">
          <div className="w-12 h-12 rounded-full bg-primary-500/30 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Login - Invoice Generator</title>
        <meta name="description" content="Login to Invoice Generator - Fleet & Logistics" />
      </Head>

      <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 overflow-hidden no-print">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-500/10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary-700/10 rounded-full blur-3xl"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-600/5 rounded-full blur-3xl"></div>
        </div>

        <div className="w-full max-w-md relative z-10">
          {/* Logo */}
          <div className="text-center mb-8 animate-fade-in no-print">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center mx-auto mb-4 shadow-lg dark:shadow-glow">
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2">Invoice Generator</h1>
            <p className="text-slate-600 dark:text-dark-200 font-medium">Fleet & Logistics Management</p>
          </div>

          {/* Login Form */}
          <div className="glass-card p-8 animate-slide-up shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 italic">Masuk ke Akun Anda</h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="username" className="block text-sm font-bold text-slate-700 dark:text-dark-100 mb-2 italic">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-field"
                  placeholder="Masukkan username"
                  autoFocus
                  autoComplete="username"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-bold text-slate-700 dark:text-dark-100 mb-2 italic">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field"
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                />
              </div>

              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                {loginMutation.isPending ? (
                  <>
                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Memproses...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                    </svg>
                    Masuk
                  </>
                )}
              </button>
            </form>

            {/* Demo Credentials */}
            <div className="mt-6 p-4 rounded-xl bg-slate-100 dark:bg-dark-800/50 border border-slate-200 dark:border-dark-400/30">
              <p className="text-[10px] font-bold text-slate-500 dark:text-dark-300 mb-3 uppercase tracking-widest">Demo Credentials</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-dark-100 font-medium">Admin</span>
                  <code className="text-primary-600 dark:text-primary-400 bg-slate-200 dark:bg-dark-700 px-2 py-0.5 rounded text-xs font-bold font-mono">admin / admin123</code>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-dark-100 font-medium">Kerani</span>
                  <code className="text-emerald-600 dark:text-emerald-400 bg-slate-200 dark:bg-dark-700 px-2 py-0.5 rounded text-xs font-bold font-mono">kerani / kerani123</code>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
