import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Search, 
  RefreshCcw, 
  LayoutDashboard, 
  List, 
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Clock,
  ExternalLink,
  Shield,
  Zap,
  Globe,
  Newspaper
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { cn, formatCurrency, formatCompactNumber } from './lib/utils';
import { Coin } from './types.ts';

const COINGECKO_API = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=true&price_change_percentage=24h';

export default function App() {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCoinId, setSelectedCoinId] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch(COINGECKO_API);
      if (!response.ok) throw new Error('Failed to fetch market data');
      const data: Coin[] = await response.json();
      setCoins(data);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError('Error updating rates. Please try again later.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  const filteredCoins = useMemo(() => {
    return coins.filter(coin => 
      coin.name.toLowerCase().includes(search.toLowerCase()) || 
      coin.symbol.toLowerCase().includes(search.toLowerCase())
    );
  }, [coins, search]);

  const selectedCoin = useMemo(() => {
    return coins.find(c => c.id === (selectedCoinId || coins[0]?.id));
  }, [coins, selectedCoinId]);

  const chartData = useMemo(() => {
    if (!selectedCoin?.sparkline_in_7d?.price) return [];
    return selectedCoin.sparkline_in_7d.price.map((price, index) => ({
      time: index.toString(),
      price: price
    }));
  }, [selectedCoin]);

  const stats = useMemo(() => {
    if (coins.length === 0) return { totalMCap: 0, btcDomination: 0, gainerCount: 0 };
    const totalMCap = coins.reduce((acc, c) => acc + c.market_cap, 0);
    const btc = coins.find(c => c.symbol === 'btc');
    const btcDomination = btc ? (btc.market_cap / totalMCap) * 100 : 0;
    const gainerCount = coins.filter(c => c.price_change_percentage_24h > 0).length;
    return { totalMCap, btcDomination, gainerCount };
  }, [coins]);

  return (
    <div className="h-screen immersive-grid grid-rows-[64px_1fr_48px] grid-cols-[260px_1fr_280px]">
      {/* Header */}
      <header className="grid-pane col-span-3 flex items-center px-6 justify-between border-b border-border-dim">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-accent-blue rounded flex items-center justify-center">
            <Zap className="w-5 h-5 text-bg-deep fill-current" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tighter text-accent-blue uppercase">
            CRYPTOPULSE
          </h1>
        </div>

        <div className="flex items-center gap-6">
          <div className="relative hidden md:block group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-dim group-focus-within:text-accent-blue transition-colors" />
            <input 
              type="text" 
              placeholder="QUICK SEARCH..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-surface-dim border border-border-dim rounded py-1.5 pl-9 pr-3 text-[10px] font-bold tracking-widest uppercase focus:outline-none focus:border-accent-blue transition-all w-48"
            />
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold text-text-dim tracking-widest uppercase">
            <div className="w-2 h-2 bg-accent-green rounded-full shadow-[0_0_10px_#00ff88] animate-pulse" />
            LIVE FEED: {lastUpdated.toLocaleTimeString([], { hour12: false })}
          </div>
        </div>
      </header>

      {/* Sidebar: Markets */}
      <aside className="grid-pane border-r border-border-dim flex flex-col">
        <div className="p-5 flex flex-col gap-4 h-full">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-bold text-text-dim tracking-[0.15em] uppercase">Hot Markets</label>
            <button onClick={fetchData} className="text-text-dim hover:text-accent-blue">
              <RefreshCcw className={cn("w-3 h-3", loading && "animate-spin")} />
            </button>
          </div>
          <div className="flex-grow overflow-y-auto pr-1 space-y-2 scrollbar-thin scrollbar-thumb-border-dim">
            <AnimatePresence>
              {filteredCoins.map((coin, i) => (
                <motion.button
                  key={coin.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setSelectedCoinId(coin.id)}
                  className={cn(
                    "w-full p-3 rounded border transition-all flex items-center justify-between group",
                    selectedCoin?.id === coin.id 
                      ? "bg-accent-blue/5 border-accent-blue shadow-[inset_0_0_10px_rgba(0,194,255,0.05)]" 
                      : "bg-surface-dim border-border-dim hover:border-text-dim/30"
                  )}
                >
                  <div className="text-left">
                    <div className="text-xs font-bold leading-none mb-1 group-hover:text-accent-blue transition-colors">{coin.name}</div>
                    <div className="text-[9px] font-mono text-text-dim uppercase">{coin.symbol}/USD</div>
                  </div>
                  <div className="text-right">
                    <div className={cn(
                      "text-xs font-bold mb-0.5",
                      coin.price_change_percentage_24h >= 0 ? "text-accent-green" : "text-accent-red"
                    )}>
                      {formatCurrency(coin.current_price)}
                    </div>
                    <div className={cn(
                      "text-[9px] font-mono",
                      (coin.price_change_percentage_24h ?? 0) >= 0 ? "text-accent-green" : "text-accent-red"
                    )}>
                      {(coin.price_change_percentage_24h ?? 0) >= 0 ? '+' : ''}
                      {(coin.price_change_percentage_24h ?? 0).toFixed(1)}%
                    </div>
                  </div>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </aside>

      {/* Main View: Chart & Hero */}
      <main className="grid-pane flex flex-col overflow-y-auto">
        <div className="p-10 flex flex-col flex-grow gap-8">
          {selectedCoin && (
            <div className="flex justify-between items-end">
              <div>
                <div className="text-[10px] font-bold text-text-dim tracking-widest uppercase mb-1">
                  {selectedCoin.name} / US Dollar
                </div>
                <div className="text-5xl font-light tracking-tighter text-white">
                  {formatCurrency(selectedCoin.current_price)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold text-text-dim tracking-widest uppercase mb-1">24h High</div>
                <div className="text-xl font-bold text-accent-green font-mono">
                  {formatCurrency(selectedCoin.high_24h)}
                </div>
              </div>
            </div>
          )}

          <div className="flex-grow min-h-[300px] border border-border-dim rounded-xl bg-gradient-to-b from-surface-dim to-transparent relative p-6">
            {/* Grid Overlay */}
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ 
              backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
              backgroundSize: '40px 40px'
            }} />
            
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-accent-blue shadow-[0_0_5px_#00c2ff]" />
              <div className="text-[9px] font-bold font-mono text-accent-blue/80 tracking-widest">IND: RSI(14) - {selectedCoin?.price_change_percentage_24h ? (50 + selectedCoin.price_change_percentage_24h * 2).toFixed(1) : '50.0'} STABLE</div>
            </div>

            <div className="h-full w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={selectedCoin?.price_change_percentage_24h && selectedCoin.price_change_percentage_24h >= 0 ? "#00ff88" : "#ff3366"} stopOpacity={0.2} />
                      <stop offset="100%" stopColor={selectedCoin?.price_change_percentage_24h && selectedCoin.price_change_percentage_24h >= 0 ? "#00ff88" : "#ff3366"} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0a0a0b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px' }}
                    itemStyle={{ color: '#00c2ff', fontSize: '10px', fontWeight: 'bold' }}
                    labelStyle={{ display: 'none' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="price" 
                    stroke={selectedCoin?.price_change_percentage_24h && selectedCoin.price_change_percentage_24h >= 0 ? "#00ff88" : "#ff3366"} 
                    strokeWidth={2}
                    fill="url(#chartGradient)"
                    animationDuration={1000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Market Cap', value: `$${formatCompactNumber(selectedCoin?.market_cap || 0)}` },
              { label: 'Volume (24h)', value: `$${formatCompactNumber(selectedCoin?.total_volume || 0)}` },
              { label: 'Circ. Supply', value: `${formatCompactNumber(selectedCoin?.circulating_supply || 0)} ${selectedCoin?.symbol?.toUpperCase()}` },
              { label: 'Dominance', value: `${stats.btcDomination.toFixed(1)}%` },
            ].map(stat => (
              <div key={stat.label} className="bg-surface-dim border border-border-dim rounded p-3">
                <div className="text-[9px] font-bold text-text-dim uppercase tracking-wider mb-1">{stat.label}</div>
                <div className="text-sm font-bold font-mono">{stat.value}</div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Right Panel: Market Depth & News */}
      <aside className="grid-pane border-l border-border-dim p-6 flex flex-col gap-6">
        <div className="space-y-4">
          <label className="text-[10px] font-bold text-text-dim tracking-widest uppercase">Market Depth</label>
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center py-2 border-b border-border-dim">
              <span className="text-[11px] text-text-dim font-bold">Asks (Sell)</span>
              <span className="text-[11px] text-accent-red font-bold font-mono">{formatCurrency((selectedCoin?.current_price || 0) + 1.5)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-border-dim">
              <span className="text-[11px] text-text-dim font-bold">Bids (Buy)</span>
              <span className="text-[11px] text-accent-green font-bold font-mono">{formatCurrency((selectedCoin?.current_price || 0) - 0.75)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-border-dim">
              <span className="text-[11px] text-text-dim font-bold">Spread</span>
              <span className="text-[11px] font-bold font-mono">$2.25</span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Newspaper className="w-3.5 h-3.5 text-accent-blue" />
            <label className="text-[10px] font-bold text-text-dim tracking-widest uppercase">Terminal News</label>
          </div>
          <div className="flex flex-col gap-4">
            {[
              { time: '5m ago', title: 'Institutional inflows hit quarterly peak as BTC holds support.', priority: 'high' },
              { time: '28m ago', title: 'Layer 2 scaling metrics show 45% increase in throughput.', priority: 'low' },
              { time: '1h ago', title: 'New regulatory framework introduced for algorithmic assets.', priority: 'low' },
            ].map((news, i) => (
              <div key={i} className={cn(
                "pl-3 border-l-2 py-1",
                news.priority === 'high' ? "border-accent-blue" : "border-border-dim"
              )}>
                <div className="text-[9px] font-bold text-text-dim mb-0.5 uppercase tracking-wide">{news.time}</div>
                <p className="text-[11px] leading-relaxed text-main/90 line-clamp-2">{news.title}</p>
              </div>
            ))}
          </div>
        </div>

        <button className="mt-auto w-full py-4 bg-accent-blue rounded font-black text-bg-deep text-xs tracking-[0.2em] hover:bg-white transition-all shadow-[0_0_20px_rgba(0,194,255,0.2)]">
          PLACE TRADE
        </button>
      </aside>

      {/* Footer: Ticker */}
      <footer className="grid-pane col-span-3 border-t border-border-dim flex items-center px-6 overflow-hidden">
        <div className="flex gap-10 animate-marquee whitespace-nowrap">
          {coins.slice(5, 15).map(coin => (
            <div key={coin.id} className="flex items-center gap-2">
              <span className="text-[10px] font-black text-text-dim uppercase tracking-widest">{coin.symbol}</span>
              <span className={cn(
                "text-[11px] font-bold font-mono",
                (coin.price_change_percentage_24h ?? 0) >= 0 ? "text-accent-green" : "text-accent-red"
              )}>
                {formatCurrency(coin.current_price)} ({(coin.price_change_percentage_24h ?? 0) >= 0 ? '+' : ''}{(coin.price_change_percentage_24h ?? 0).toFixed(1)}%)
              </span>
            </div>
          ))}
          {/* Duplicate for seamless loop if needed, but flex gap works for now */}
          {coins.slice(5, 15).map(coin => (
            <div key={`${coin.id}-dup`} className="flex items-center gap-2">
              <span className="text-[10px] font-black text-text-dim uppercase tracking-widest">{coin.symbol}</span>
              <span className={cn(
                "text-[11px] font-bold font-mono",
                (coin.price_change_percentage_24h ?? 0) >= 0 ? "text-accent-green" : "text-accent-red"
              )}>
                {formatCurrency(coin.current_price)} ({(coin.price_change_percentage_24h ?? 0) >= 0 ? '+' : ''}{(coin.price_change_percentage_24h ?? 0).toFixed(1)}%)
              </span>
            </div>
          ))}
        </div>
      </footer>

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 30s linear infinite;
        }
      `}</style>
    </div>
  );
}
