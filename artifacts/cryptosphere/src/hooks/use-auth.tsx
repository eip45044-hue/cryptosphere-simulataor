import { useGetMe, getGetMeQueryKey } from '@workspace/api-client-react';
import { useLocation } from 'wouter';
import { useEffect } from 'react';

export function useAuth() {
  const { data: user, isLoading, error } = useGetMe({ 
    query: {
      retry: false,
    } 
  });
  
  const [, setLocation] = useLocation();

  const isAuthPage = location.pathname === '/';

  useEffect(() => {
    if (!isLoading) {
      if (!user && !isAuthPage) {
        setLocation('/');
      } else if (user && isAuthPage) {
        setLocation('/dashboard');
      }
    }
  }, [user, isLoading, isAuthPage, setLocation]);

  return { user, isLoading, error };
}
