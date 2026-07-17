import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useLogin, useRegister, getGetMeQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { Hexagon, Loader2, ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAuth } from '@/hooks/use-auth';

const loginSchema = z.object({
  identifier: z.string().min(1, 'Email or phone is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = z.object({
  displayName: z.string().min(2, 'Display name must be at least 2 characters'),
  identifier: z.string().min(1, 'Email or phone is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  referralCode: z.string().optional(),
});

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const { isLoading } = useAuth(); // Handles redirect
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const loginMutation = useLogin();
  const registerMutation = useRegister();

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', identifier: '', password: '', referralCode: '' },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const onLoginSubmit = (values: z.infer<typeof loginSchema>) => {
    loginMutation.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation('/dashboard');
      }
    });
  };

  const onRegisterSubmit = (values: z.infer<typeof registerSchema>) => {
    const isEmail = values.identifier.includes('@');
    const data = {
      displayName: values.displayName,
      password: values.password,
      email: isEmail ? values.identifier : undefined,
      phone: !isEmail ? values.identifier : undefined,
      referralCode: values.referralCode || undefined,
    };

    registerMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation('/dashboard');
      }
    });
  };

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
        </div>
      </div>

      {/* Right side forms */}
      <div className="flex-1 flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-[400px]">
          {isLogin ? (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <Card className="border-none shadow-none bg-transparent">
                <CardHeader className="px-0 pt-0">
                  <CardTitle className="text-3xl">Welcome back</CardTitle>
                  <CardDescription>Enter your details to access your terminal.</CardDescription>
                </CardHeader>
                <CardContent className="px-0">
                  <Form {...loginForm}>
                    <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                      <FormField
                        control={loginForm.control}
                        name="identifier"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email or Phone</FormLabel>
                            <FormControl>
                              <Input placeholder="trader@example.com" {...field} className="bg-card" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="••••••••" {...field} className="bg-card" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      {loginMutation.error && (
                        <div className="text-destructive text-sm font-medium">
                          {(loginMutation.error as any).error || 'Login failed. Please try again.'}
                        </div>
                      )}
                      <Button type="submit" className="w-full" size="lg" disabled={loginMutation.isPending}>
                        {loginMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Sign In'}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
                <CardFooter className="px-0 justify-center">
                  <Button variant="link" onClick={() => setIsLogin(false)} className="text-muted-foreground hover:text-primary">
                    Don't have an account? <span className="font-semibold ml-1">Create Account</span> <ArrowRight className="ml-1 w-4 h-4" />
                  </Button>
                </CardFooter>
              </Card>
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-left-4 duration-300">
              <Card className="border-none shadow-none bg-transparent">
                <CardHeader className="px-0 pt-0">
                  <CardTitle className="text-3xl">Initialize Terminal</CardTitle>
                  <CardDescription>Create your profile to start trading.</CardDescription>
                </CardHeader>
                <CardContent className="px-0">
                  <Form {...registerForm}>
                    <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                      <FormField
                        control={registerForm.control}
                        name="displayName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Display Name</FormLabel>
                            <FormControl>
                              <Input placeholder="MarketMaker" {...field} className="bg-card" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="identifier"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email or Phone</FormLabel>
                            <FormControl>
                              <Input placeholder="trader@example.com" {...field} className="bg-card" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="••••••••" {...field} className="bg-card" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="referralCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Referral Code (Optional)</FormLabel>
                            <FormControl>
                              <Input placeholder="INVITE123" {...field} className="bg-card uppercase" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      {registerMutation.error && (
                        <div className="text-destructive text-sm font-medium">
                          {(registerMutation.error as any).error || 'Registration failed. Please try again.'}
                        </div>
                      )}
                      <Button type="submit" className="w-full" size="lg" disabled={registerMutation.isPending}>
                        {registerMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Account'}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
                <CardFooter className="px-0 justify-center">
                  <Button variant="link" onClick={() => setIsLogin(true)} className="text-muted-foreground hover:text-primary">
                    Already have an account? <span className="font-semibold ml-1">Sign In</span> <ArrowRight className="ml-1 w-4 h-4" />
                  </Button>
                </CardFooter>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
