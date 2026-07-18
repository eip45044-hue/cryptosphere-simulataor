import { useState, useEffect } from 'react';
import { useLogin, useRegister, getGetMeQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { Hexagon, Loader2, ArrowRight, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';

function getQueryParam(key: string): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get(key) ?? '';
}

export default function AuthPage() {
  const refFromUrl = getQueryParam('ref');
  const [isLogin, setIsLogin] = useState(!refFromUrl); // default register if ref link
  const { isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  // Login state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regReferral, setRegReferral] = useState(refFromUrl.toUpperCase());
  const [regError, setRegError] = useState('');

  // If ref param arrives after mount, switch to register
  useEffect(() => {
    if (refFromUrl) {
      setIsLogin(false);
      setRegReferral(refFromUrl.toUpperCase());
    }
  }, [refFromUrl]);

  const loginMutation = useLogin();
  const registerMutation = useRegister();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginIdentifier.trim()) { setLoginError('Email or phone is required'); return; }
    if (loginPassword.length < 6) { setLoginError('Password must be at least 6 characters'); return; }
    loginMutation.mutate(
      { data: { identifier: loginIdentifier.trim(), password: loginPassword } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          setLocation('/dashboard');
        },
        onError: (err: any) => {
          setLoginError(err?.error || 'Login failed. Please try again.');
        },
      }
    );
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (regName.trim().length < 2) { setRegError('Display name must be at least 2 characters'); return; }
    if (!regEmail.trim()) { setRegError('Email is required'); return; }
    if (!validateEmail(regEmail.trim())) { setRegError('Please enter a valid email address'); return; }
    if (regPassword.length < 6) { setRegError('Password must be at least 6 characters'); return; }

    registerMutation.mutate(
      {
        data: {
          displayName: regName.trim(),
          password: regPassword,
          email: regEmail.trim(),
          phone: regPhone.trim() || undefined,
          referralCode: regReferral.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          setLocation('/dashboard');
        },
        onError: (err: any) => {
          setRegError(err?.error || 'Registration failed. Please try again.');
        },
      }
    );
  };

  const switchToRegister = () => { setIsLogin(false); setLoginError(''); };
  const switchToLogin = () => { setIsLogin(true); setRegError(''); };

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      {/* Left side branding */}
      <div className="flex-1 bg-card flex items-center justify-center p-8 border-r border-border relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-md w-full z-10 space-y-6">
          <div className="flex items-center gap-3 text-primary mb-8">
            <Hexagon className="h-12 w-12 fill-primary/20" />
            <h1 className="text-4xl font-bold tracking-tight text-white">Cryptosphere</h1>
          </div>
          <h2 className="text-3xl font-medium leading-tight">The professional grade virtual trading terminal.</h2>
          <p className="text-muted-foreground text-lg">
            Experience real-time market data, execute precision trades, and compete on the global leaderboard without risking real capital.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-8">
            <div className="bg-background/50 backdrop-blur border p-4 rounded-lg">
              <div className="text-2xl font-mono text-primary font-bold mb-1">$100k</div>
              <div className="text-sm text-muted-foreground">Starting Virtual Balance</div>
            </div>
            <div className="bg-background/50 backdrop-blur border p-4 rounded-lg">
              <div className="text-2xl font-mono text-success font-bold mb-1">Live</div>
              <div className="text-sm text-muted-foreground">Real-time Market Data</div>
            </div>
          </div>
          {refFromUrl && (
            <div className="bg-primary/10 border border-primary/30 rounded-lg p-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">🎁</div>
              <div>
                <div className="text-sm font-semibold text-primary">You were invited!</div>
                <div className="text-xs text-muted-foreground">Sign up with code <span className="font-mono text-primary font-bold">{refFromUrl.toUpperCase()}</span> and get a $500 bonus.</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right side forms */}
      <div className="flex-1 flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-[420px]">

          {isLogin ? (
            <Card className="border-none shadow-none bg-transparent">
              <CardHeader className="px-0 pt-0">
                <CardTitle className="text-3xl">Welcome back</CardTitle>
                <CardDescription>Enter your details to access your terminal.</CardDescription>
              </CardHeader>
              <CardContent className="px-0">
                <form onSubmit={handleLogin} className="space-y-4" noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="login-identifier">Email or Phone</Label>
                    <Input
                      id="login-identifier"
                      type="text"
                      placeholder="trader@example.com"
                      autoComplete="username"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      className="bg-card"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="bg-card"
                    />
                  </div>
                  {loginError && (
                    <p className="text-destructive text-sm font-medium bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">{loginError}</p>
                  )}
                  <Button type="submit" className="w-full" size="lg" disabled={loginMutation.isPending}>
                    {loginMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Sign In'}
                  </Button>
                </form>
              </CardContent>
              <CardFooter className="px-0 justify-center">
                <Button variant="link" onClick={switchToRegister} className="text-muted-foreground hover:text-primary">
                  Don't have an account? <span className="font-semibold ml-1">Create Account</span> <ArrowRight className="ml-1 w-4 h-4" />
                </Button>
              </CardFooter>
            </Card>
          ) : (
            <Card className="border-none shadow-none bg-transparent">
              <CardHeader className="px-0 pt-0">
                <CardTitle className="text-3xl">Initialize Terminal</CardTitle>
                <CardDescription>
                  {refFromUrl
                    ? 'Create your account to claim your referral bonus and start trading.'
                    : 'Create your profile to start trading.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="px-0">
                <form onSubmit={handleRegister} className="space-y-4" noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="reg-name">Display Name</Label>
                    <Input
                      id="reg-name"
                      type="text"
                      placeholder="MarketMaker"
                      autoComplete="nickname"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="bg-card"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-email" className="flex items-center gap-1">
                      <Mail className="w-3 h-3" /> Email <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="trader@example.com"
                      autoComplete="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="bg-card"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-phone">Phone <span className="text-muted-foreground text-xs">(optional)</span></Label>
                    <Input
                      id="reg-phone"
                      type="tel"
                      placeholder="+1 555 000 0000"
                      autoComplete="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="bg-card"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-password">Password</Label>
                    <Input
                      id="reg-password"
                      type="password"
                      placeholder="••••••••"
                      autoComplete="new-password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="bg-card"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-referral">Referral Code {refFromUrl ? <span className="text-success text-xs font-semibold ml-1">✓ Applied</span> : <span className="text-muted-foreground text-xs">(optional)</span>}</Label>
                    <Input
                      id="reg-referral"
                      type="text"
                      placeholder="INVITE123"
                      autoComplete="off"
                      value={regReferral}
                      onChange={(e) => setRegReferral(e.target.value.toUpperCase())}
                      className={`bg-card font-mono ${refFromUrl ? 'border-success/50 text-success' : ''}`}
                    />
                  </div>
                  {regError && (
                    <p className="text-destructive text-sm font-medium bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">{regError}</p>
                  )}
                  <Button type="submit" className="w-full" size="lg" disabled={registerMutation.isPending}>
                    {registerMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (refFromUrl ? 'Create Account & Claim Bonus' : 'Create Account')}
                  </Button>
                </form>
              </CardContent>
              <CardFooter className="px-0 justify-center">
                <Button variant="link" onClick={switchToLogin} className="text-muted-foreground hover:text-primary">
                  Already have an account? <span className="font-semibold ml-1">Sign In</span> <ArrowRight className="ml-1 w-4 h-4" />
                </Button>
              </CardFooter>
            </Card>
          )}

        </div>
      </div>
    </div>
  );
}
