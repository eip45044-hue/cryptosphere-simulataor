import { useGetReferralStats } from '@workspace/api-client-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Users, Copy, Share2, Award, Gift } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function Referral() {
  const { data: stats, isLoading } = useGetReferralStats();
  const { toast } = useToast();

  const shareUrl = stats ? `${window.location.origin}/register?ref=${stats.referralCode}` : '';

  const copyToClipboard = () => {
    if (stats?.referralCode) {
      navigator.clipboard.writeText(stats.referralCode);
      toast({
        title: "Copied!",
        description: "Referral code copied to clipboard.",
      });
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    toast({
      title: "Link Copied!",
      description: "Referral link copied to clipboard.",
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div className="text-center py-8">
        <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-full mb-4 text-primary">
          <Gift className="w-8 h-8" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight mb-2">Invite Friends, Earn Bonuses</h1>
        <p className="text-lg text-muted-foreground">
          Get $1,000 in virtual trading capital for every friend that signs up using your code.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-gradient-to-br from-card to-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle>Your Referral Code</CardTitle>
            <CardDescription>Share this code directly with your network</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {isLoading ? <Skeleton className="h-16 w-full" /> : (
              <div className="bg-background rounded-lg border border-primary/30 p-4 flex items-center justify-between">
                <span className="font-mono text-3xl font-bold text-primary tracking-widest">{stats?.referralCode}</span>
                <Button variant="ghost" size="icon" onClick={copyToClipboard} className="text-muted-foreground hover:text-primary">
                  <Copy className="h-5 w-5" />
                </Button>
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Share Link</label>
              {isLoading ? <Skeleton className="h-10 w-full" /> : (
                <div className="flex gap-2">
                  <div className="bg-background border rounded-md px-3 py-2 text-sm font-mono text-muted-foreground truncate flex-1 flex items-center">
                    {shareUrl}
                  </div>
                  <Button variant="secondary" onClick={copyLink}>
                    <Share2 className="h-4 w-4 mr-2" />
                    Share
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
              <Users className="w-8 h-8 text-muted-foreground mb-4" />
              <div className="text-sm font-medium text-muted-foreground mb-1">Total Invites</div>
              {isLoading ? <Skeleton className="h-10 w-16" /> : (
                <div className="text-4xl font-bold font-mono">{stats?.referralCount}</div>
              )}
            </CardContent>
          </Card>
          
          <Card className="bg-success/5 border-success/20">
            <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
              <Award className="w-8 h-8 text-success mb-4" />
              <div className="text-sm font-medium text-muted-foreground mb-1">Bonus Earned</div>
              {isLoading ? <Skeleton className="h-10 w-24" /> : (
                <div className="text-4xl font-bold font-mono text-success">
                  ${(stats?.totalBonusEarned ?? 0).toLocaleString()}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Referred Users</CardTitle>
          <CardDescription>People who joined using your code</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : stats?.referredUsers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground border border-dashed rounded-lg bg-muted/20">
              You haven't referred anyone yet. Share your code to get started!
            </div>
          ) : (
            <div className="divide-y">
              {stats?.referredUsers.map((user, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold">
                      {user.displayName.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium">{user.displayName}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    Joined {new Date(user.joinedAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
