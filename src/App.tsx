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

const TIMEFRAMES = [
  { id: '24h', label: '24H', points: 24, type: 'historical' },
  { id: '4h', label: '4H', points: 4, type: 'historical' },
  { id: '1h', label: '1H', points: 1, type: 'historical' },
  { id: '30m', label: '30M', points: 30, type: 'live' },
  { id: '15m', label: '15M', points: 15, type: 'live' },
  { id: '5m', label: '5M', points: 5, type: 'live' },
  { id: '1m', label: '1M', points: 1, type: 'live' },
];

export default function App() {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCoinId, setSelectedCoinId] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [timeframe, setTimeframe] = useState('24h');
  const [tradeAmount, setTradeAmount] = useState('100.00');
  
  // Live session buffer for short timeframes
  const [liveBuffer, setLiveBuffer] = useState<Record<string, { price: number; time: number }[]>>({});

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

  // Per-second price jitter and buffer accumulation
  useEffect(() => {
    const timer = setInterval(() => {
      setLastUpdated(new Date()); // Update feed every second
      setCoins(prevCoins => prevCoins.map(coin => {
        // Add a slightly larger random fluctuation (0.05% - 0.1%) to improve visibility
        const jitter = 1 + (Math.random() * 0.002 - 0.001);
        const newPrice = coin.current_price * jitter;
        
        return {
          ...coin,
          current_price: newPrice
        };
      }));

      const now = Date.now();
      setLiveBuffer(prev => {
        const next = { ...prev };
        coins.forEach(coin => {
          const buffer = next[coin.id] || [];
          // Keep only last 30 minutes (1800 points if 1 point per second)
          const newBuffer = [...buffer, { price: coin.current_price, time: now }].slice(-1800);
          next[coin.id] = newBuffer;
        });
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [coins.length]);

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
    const activeTF = TIMEFRAMES.find(tf => tf.id === timeframe);
    if (!selectedCoin || !activeTF) return [];

    if (activeTF.type === 'historical') {
      if (!selectedCoin.sparkline_in_7d?.price) return [];
      const sparkline = selectedCoin.sparkline_in_7d.price;
      // sparkline is 168 points (7 days). We want the last N hours.
      return sparkline.slice(-activeTF.points).map((price, index) => ({
        time: index.toString(),
        price: price
      }));
    } else {
      // Live data from buffer
      const buffer = liveBuffer[selectedCoin.id] || [];
      const pointsToShow = activeTF.id === '30m' ? 1800 : 
                          activeTF.id === '15m' ? 900 :
                          activeTF.id === '5m' ? 300 : 60;
      
      return buffer.slice(-pointsToShow).map((point, index) => ({
        time: index.toString(),
        price: point.price
      }));
    }
  }, [selectedCoin, timeframe, liveBuffer]);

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

          <div className="flex-grow min-h-[400px] border border-border-dim rounded-xl bg-gradient-to-b from-surface-dim to-transparent relative p-6 flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-border-dim pb-4 z-10">
              <div className="flex bg-bg-deep p-1 rounded border border-border-dim">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf.id}
                    onClick={() => setTimeframe(tf.id)}
                    className={cn(
                      "px-3 py-1 text-[9px] font-black tracking-widest transition-all rounded",
                      timeframe === tf.id 
                        ? "bg-accent-blue text-bg-deep shadow-[0_0_10px_rgba(0,194,255,0.4)]" 
                        : "text-text-dim hover:text-white"
                    )}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>
              <div className="hidden sm:flex items-center gap-3 text-[9px] font-bold text-accent-blue/60 tracking-widest uppercase">
                <div className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                Session History: {((liveBuffer[selectedCoin?.id || '']?.length || 0) / 60).toFixed(1)}m
              </div>
            </div>

            <div className="flex-grow relative">
              {/* Grid Overlay */}
              <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ 
                backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
                backgroundSize: '40px 40px'
              }} />
              
              <div className="absolute top-0 left-0 flex items-center gap-2 z-10">
                <div className="text-[9px] font-bold font-mono text-accent-blue/80 tracking-widest uppercase">
                  ACTIVE INTERVAL: {timeframe} • {chartData.length} TICKS
                </div>
              </div>

              <div className="h-full w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -40, bottom: 0 }}>
                    <defs>
                      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={selectedCoin?.price_change_percentage_24h && selectedCoin.price_change_percentage_24h >= 0 ? "#00ff88" : "#ff3366"} stopOpacity={0.2} />
                        <stop offset="100%" stopColor={selectedCoin?.price_change_percentage_24h && selectedCoin.price_change_percentage_24h >= 0 ? "#00ff88" : "#ff3366"} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <YAxis hide domain={['auto', 'auto']} />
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
                      isAnimationActive={TIMEFRAMES.find(t => t.id === timeframe)?.type === 'historical'}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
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
            <Zap className="w-3.5 h-3.5 text-accent-blue" />
            <label className="text-[10px] font-bold text-text-dim tracking-widest uppercase">Quick Trade</label>
          </div>
          <div className="space-y-3">
            <div className="bg-bg-deep border border-border-dim rounded p-3">
              <div className="text-[9px] font-bold text-text-dim uppercase tracking-widest mb-2">Trade Amount (USD)</div>
              <input 
                type="number" 
                value={tradeAmount}
                onChange={(e) => setTradeAmount(e.target.value)}
                className="bg-transparent text-white font-mono text-lg font-bold w-full focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button className="py-4 bg-accent-green rounded font-black text-bg-deep text-[10px] tracking-[0.2em] hover:bg-white transition-all shadow-[0_0_20px_rgba(0,255,136,0.2)]">
                CALL
              </button>
              <button className="py-4 bg-accent-red rounded font-black text-bg-deep text-[10px] tracking-[0.2em] hover:bg-white transition-all shadow-[0_0_20px_rgba(255,51,102,0.2)]">
                SELL
              </button>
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
