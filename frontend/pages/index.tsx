import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useAuthStore } from '@/stores/useAuthStore';

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, hydrate } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    hydrate();
    setMounted(true);
  }, [hydrate]);

  useEffect(() => {
    if (mounted) {
      if (isAuthenticated) {
        router.replace('/wizard/step-1');
      } else {
        router.replace('/login');
      }
    }
  }, [mounted, isAuthenticated, router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-pulse text-center">
        <div className="w-12 h-12 rounded-full bg-primary-500/30 mx-auto mb-4"></div>
        <p className="text-dark-200 text-sm">Mengarahkan...</p>
      </div>
    </div>
  );
}
