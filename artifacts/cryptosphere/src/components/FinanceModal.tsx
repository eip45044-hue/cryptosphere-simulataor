import { useState, useRef } from 'react';
import { Copy, Check, Upload, X, ChevronRight, ArrowDownToLine, ArrowRightLeft, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

// ── Deposit addresses ──────────────────────────────────────────────────────────
const BTC_ADDRESS  = '16bciJGgdFxVjQHXtPEQN7wpkTSWVrJT1n';
const EVM_ADDRESS  = '0x45fa3421948a8a0372e0a172ab9a3725f785a1d2';

type ModalType = 'deposit' | 'transfer' | 'borrow';

const DEPOSIT_COINS = [
  { symbol: 'USDT', name: 'Tether US',   icon: '💵', address: EVM_ADDRESS },
  { symbol: 'BTC',  name: 'Bitcoin',     icon: '₿',  address: BTC_ADDRESS  },
  { symbol: 'ETH',  name: 'Ethereum',    icon: 'Ξ',  address: EVM_ADDRESS },
  { symbol: 'USDC', name: 'USD Coin',    icon: '🔵', address: EVM_ADDRESS },
  { symbol: 'DAI',  name: 'DAI',         icon: '🟡', address: EVM_ADDRESS },
  { symbol: 'FDUSD',name: 'FDUSD',       icon: '💲', address: EVM_ADDRESS },
  { symbol: 'BNB',  name: 'BNB',         icon: '🟠', address: EVM_ADDRESS },
];

// ── Sub-components ─────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ title: 'Copied!', description: 'Address copied to clipboard.' });
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="p-1.5 rounded-md hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors shrink-0"
      title="Copy address"
    >
      {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
    </button>
  );
}

function DepositView() {
  const [selected, setSelected] = useState<typeof DEPOSIT_COINS[0] | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4 text-center">
        <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
          <Check className="w-8 h-8 text-green-400" />
        </div>
        <h3 className="text-lg font-semibold">Deposit Submitted!</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          Your deposit request has been submitted. Our team will verify the payment and credit your account shortly.
        </p>
        <Button variant="outline" onClick={() => { setSubmitted(false); setSelected(null); setFile(null); }}>
          New Deposit
        </Button>
      </div>
    );
  }

  if (!selected) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Select the asset you want to deposit:</p>
        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
          {DEPOSIT_COINS.map(coin => (
            <button
              key={coin.symbol}
              onClick={() => setSelected(coin)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-all group"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl w-8 text-center">{coin.icon}</span>
                <div className="text-left">
                  <div className="font-semibold">{coin.symbol}</div>
                  <div className="text-xs text-muted-foreground">{coin.name}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <button
        onClick={() => setSelected(null)}
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        ← Back to coin selection
      </button>

      <div className="flex items-center gap-3 p-4 bg-muted/40 rounded-xl border">
        <span className="text-3xl">{selected.icon}</span>
        <div>
          <div className="font-bold text-lg">{selected.symbol}</div>
          <div className="text-xs text-muted-foreground">{selected.name}</div>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-muted-foreground text-xs uppercase tracking-wide">Deposit Address</Label>
        <div className="flex items-center gap-2 bg-muted/50 border border-border rounded-xl px-4 py-3">
          <span className="font-mono text-xs break-all flex-1 text-foreground select-all">{selected.address}</span>
          <CopyButton text={selected.address} />
        </div>
        {selected.symbol === 'BTC' && (
          <p className="text-xs text-amber-400 flex items-center gap-1">
            ⚠ Only send BTC to this address. Sending other assets will result in permanent loss.
          </p>
        )}
        {selected.symbol !== 'BTC' && (
          <p className="text-xs text-amber-400 flex items-center gap-1">
            ⚠ ERC-20 / BEP-20 network only. Verify the network before sending.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label className="text-muted-foreground text-xs uppercase tracking-wide">Upload Payment Proof</Label>
        <div
          className="border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-6 text-center cursor-pointer transition-colors"
          onClick={() => fileRef.current?.click()}
        >
          {file ? (
            <div className="flex items-center justify-center gap-2 text-green-400">
              <Check className="w-5 h-5" />
              <span className="text-sm font-medium truncate max-w-[200px]">{file.name}</span>
              <button onClick={(e) => { e.stopPropagation(); setFile(null); }} className="ml-2 text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <Upload className="w-8 h-8 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Click to upload screenshot / receipt</p>
              <p className="text-xs text-muted-foreground/60">PNG, JPG, PDF — max 10 MB</p>
            </div>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>

      <Button
        className="w-full"
        disabled={!file}
        onClick={() => {
          if (!file) return;
          toast({ title: 'Deposit submitted', description: 'Your proof has been received. Processing within 24h.' });
          setSubmitted(true);
        }}
      >
        Submit Deposit Request
      </Button>
    </div>
  );
}

function TransferView() {
  const [selectedCoin, setSelectedCoin] = useState<typeof DEPOSIT_COINS[0] | null>(null);
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4 text-center">
        <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center">
          <Check className="w-8 h-8 text-blue-400" />
        </div>
        <h3 className="text-lg font-semibold">Transfer Submitted!</h3>
        <p className="text-sm text-muted-foreground max-w-xs">Your transfer request is being processed.</p>
        <Button variant="outline" onClick={() => { setSubmitted(false); setSelectedCoin(null); setRecipient(''); setAmount(''); }}>
          New Transfer
        </Button>
      </div>
    );
  }

  if (!selectedCoin) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Select the asset you want to transfer:</p>
        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
          {DEPOSIT_COINS.map(coin => (
            <button
              key={coin.symbol}
              onClick={() => setSelectedCoin(coin)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border hover:border-blue-500/50 hover:bg-blue-500/5 transition-all group"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl w-8 text-center">{coin.icon}</span>
                <div className="text-left">
                  <div className="font-semibold">{coin.symbol}</div>
                  <div className="text-xs text-muted-foreground">{coin.name}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-blue-400 transition-colors" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <button onClick={() => setSelectedCoin(null)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
        ← Back to coin selection
      </button>
      <div className="flex items-center gap-3 p-4 bg-muted/40 rounded-xl border">
        <span className="text-3xl">{selectedCoin.icon}</span>
        <div><div className="font-bold text-lg">{selectedCoin.symbol}</div><div className="text-xs text-muted-foreground">{selectedCoin.name}</div></div>
      </div>
      <div className="space-y-2">
        <Label>Recipient Address</Label>
        <Input placeholder="0x... or bc1..." value={recipient} onChange={e => setRecipient(e.target.value)} className="font-mono text-sm bg-card" />
      </div>
      <div className="space-y-2">
        <Label>Amount ({selectedCoin.symbol})</Label>
        <Input type="number" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} className="font-mono bg-card" />
      </div>
      <Button
        className="w-full bg-blue-600 hover:bg-blue-700"
        disabled={!recipient.trim() || !amount || parseFloat(amount) <= 0}
        onClick={() => {
          toast({ title: 'Transfer submitted', description: `${amount} ${selectedCoin.symbol} transfer request received.` });
          setSubmitted(true);
        }}
      >
        Submit Transfer
      </Button>
    </div>
  );
}

function BorrowView() {
  const [selectedCoin, setSelectedCoin] = useState<typeof DEPOSIT_COINS[0] | null>(null);
  const [borrowAmount, setBorrowAmount] = useState('');
  const [collateralAmount, setCollateralAmount] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4 text-center">
        <div className="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center">
          <Check className="w-8 h-8 text-purple-400" />
        </div>
        <h3 className="text-lg font-semibold">Borrow Request Submitted!</h3>
        <p className="text-sm text-muted-foreground max-w-xs">Your borrow application is under review. Funds will be disbursed within 24h upon approval.</p>
        <Button variant="outline" onClick={() => { setSubmitted(false); setSelectedCoin(null); setBorrowAmount(''); setCollateralAmount(''); }}>
          New Request
        </Button>
      </div>
    );
  }

  if (!selectedCoin) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Select the asset you want to borrow:</p>
        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
          {DEPOSIT_COINS.map(coin => (
            <button
              key={coin.symbol}
              onClick={() => setSelectedCoin(coin)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border hover:border-purple-500/50 hover:bg-purple-500/5 transition-all group"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl w-8 text-center">{coin.icon}</span>
                <div className="text-left">
                  <div className="font-semibold">{coin.symbol}</div>
                  <div className="text-xs text-muted-foreground">{coin.name}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-purple-400 transition-colors" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <button onClick={() => setSelectedCoin(null)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
        ← Back to coin selection
      </button>
      <div className="flex items-center gap-3 p-4 bg-muted/40 rounded-xl border">
        <span className="text-3xl">{selectedCoin.icon}</span>
        <div><div className="font-bold text-lg">{selectedCoin.symbol}</div><div className="text-xs text-muted-foreground">{selectedCoin.name}</div></div>
      </div>
      <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4 text-sm space-y-1">
        <div className="flex justify-between"><span className="text-muted-foreground">Interest Rate</span><span className="font-mono text-purple-400">8.5% APR</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">LTV Ratio</span><span className="font-mono">75%</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Min Borrow</span><span className="font-mono">$100</span></div>
      </div>
      <div className="space-y-2">
        <Label>Amount to Borrow ({selectedCoin.symbol})</Label>
        <Input type="number" placeholder="0.00" value={borrowAmount} onChange={e => setBorrowAmount(e.target.value)} className="font-mono bg-card" />
      </div>
      <div className="space-y-2">
        <Label>Collateral Amount (USD equivalent)</Label>
        <Input type="number" placeholder="0.00" value={collateralAmount} onChange={e => setCollateralAmount(e.target.value)} className="font-mono bg-card" />
        <p className="text-xs text-muted-foreground">Collateral must be at least 133% of borrow value</p>
      </div>
      <Button
        className="w-full bg-purple-600 hover:bg-purple-700"
        disabled={!borrowAmount || parseFloat(borrowAmount) <= 0}
        onClick={() => {
          toast({ title: 'Borrow request submitted', description: `${borrowAmount} ${selectedCoin.symbol} borrow application received.` });
          setSubmitted(true);
        }}
      >
        Submit Borrow Request
      </Button>
    </div>
  );
}

// ── Main Modal ─────────────────────────────────────────────────────────────────

interface FinanceModalProps {
  open: boolean;
  defaultTab?: ModalType;
  onClose: () => void;
}

const TABS: { id: ModalType; label: string; icon: React.ReactNode; accent: string }[] = [
  { id: 'deposit',  label: 'Deposit',  icon: <ArrowDownToLine className="w-4 h-4" />, accent: 'text-green-400 border-green-400/50 bg-green-400/10' },
  { id: 'transfer', label: 'Transfer', icon: <ArrowRightLeft  className="w-4 h-4" />, accent: 'text-blue-400 border-blue-400/50 bg-blue-400/10'  },
  { id: 'borrow',   label: 'Borrow',   icon: <Landmark        className="w-4 h-4" />, accent: 'text-purple-400 border-purple-400/50 bg-purple-400/10' },
];

export function FinanceModal({ open, defaultTab = 'deposit', onClose }: FinanceModalProps) {
  const [tab, setTab] = useState<ModalType>(defaultTab);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full sm:max-w-lg bg-card border border-border rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-border">
          <h2 className="text-xl font-bold">Wallet Actions</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-2 px-6 pt-4">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                tab === t.id ? t.accent : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="px-6 py-5 max-h-[70vh] overflow-y-auto">
          {tab === 'deposit'  && <DepositView  />}
          {tab === 'transfer' && <TransferView />}
          {tab === 'borrow'   && <BorrowView   />}
        </div>
      </div>
    </div>
  );
}
