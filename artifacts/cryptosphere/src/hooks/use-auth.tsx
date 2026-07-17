import { useGetMe } from '@workspace/api-client-react';
import { useLocation } from 'wouter';
import { useEffect } from 'react';

export function useAuth() {
  const { data: user, isLoading, error } = useGetMe({
    query: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  });

  const [location, setLocation] = useLocation();
  const isAuthPage = location === '/';

  useEffect(() => {
    if (!isLoading) {
      if (!user && !isAuthPage) {
        setLocation('/');
      } else if (user && isAuthPage) {
        setLocation('/dashboard');
      }
    }
  }, [user, isLoading, isAuthPage]); // eslint-disable-line react-hooks/exhaustive-deps

  return { user, isLoading, error };
}
