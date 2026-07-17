import { useGetUserProfile } from '@workspace/api-client-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { User, Mail, Phone, Calendar, Hash, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Settings() {
  const { data: profile, isLoading } = useGetUserProfile();

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Account Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your terminal profile and preferences.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1 border-border/50 bg-card/50">
          <CardContent className="pt-6 flex flex-col items-center text-center">
            {isLoading ? (
              <Skeleton className="w-24 h-24 rounded-full mb-4" />
            ) : (
              <div className="w-24 h-24 rounded-full bg-primary/20 text-primary flex items-center justify-center text-3xl font-bold mb-4 ring-4 ring-background border border-primary/30">
                {profile?.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            
            {isLoading ? (
              <Skeleton className="h-6 w-32 mb-2" />
            ) : (
              <h2 className="text-xl font-bold">{profile?.displayName}</h2>
            )}
            
            <div className="mt-6 w-full space-y-2">
              <div className="flex items-center text-sm text-muted-foreground bg-muted/50 p-2 rounded">
                <Shield className="w-4 h-4 mr-2" />
                Standard Trader
              </div>
              <div className="flex items-center text-sm text-muted-foreground bg-muted/50 p-2 rounded">
                <Calendar className="w-4 h-4 mr-2" />
                Joined {profile ? new Date(profile.joinedAt).toLocaleDateString() : '...'}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Profile Details</CardTitle>
            <CardDescription>Your personal information and contact details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center py-3 border-b border-border/50">
                <div className="text-sm font-medium text-muted-foreground flex items-center md:col-span-1">
                  <User className="w-4 h-4 mr-2" />
                  Display Name
                </div>
                <div className="md:col-span-3 font-medium">
                  {isLoading ? <Skeleton className="h-5 w-40" /> : profile?.displayName}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center py-3 border-b border-border/50">
                <div className="text-sm font-medium text-muted-foreground flex items-center md:col-span-1">
                  <Mail className="w-4 h-4 mr-2" />
                  Email Address
                </div>
                <div className="md:col-span-3 font-medium">
                  {isLoading ? <Skeleton className="h-5 w-48" /> : (profile?.email || <span className="text-muted-foreground italic">Not provided</span>)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center py-3 border-b border-border/50">
                <div className="text-sm font-medium text-muted-foreground flex items-center md:col-span-1">
                  <Phone className="w-4 h-4 mr-2" />
                  Phone Number
                </div>
                <div className="md:col-span-3 font-medium">
                  {isLoading ? <Skeleton className="h-5 w-32" /> : (profile?.phone || <span className="text-muted-foreground italic">Not provided</span>)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center py-3">
                <div className="text-sm font-medium text-muted-foreground flex items-center md:col-span-1">
                  <Hash className="w-4 h-4 mr-2" />
                  Account ID
                </div>
                <div className="md:col-span-3 font-mono text-sm bg-muted px-2 py-1 rounded inline-block w-fit">
                  {isLoading ? <Skeleton className="h-5 w-20" /> : profile?.id}
                </div>
              </div>
            </div>
            
            <div className="pt-4 flex gap-3">
              <Button variant="outline" disabled>Edit Profile (Coming Soon)</Button>
              <Button variant="outline" className="text-destructive hover:bg-destructive/10">Reset Account Data</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
