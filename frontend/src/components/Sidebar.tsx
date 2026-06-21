import { useState } from 'react';
import { useTrading } from '../context/TradingContext';
import { marketDataService } from '../services/marketDataService';

interface NewsItem {
  id: number;
  date: string;
  headline: string;
  source: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  color: string;
}

const NEWS_FEED: NewsItem[] = [
  {
    id: 1,
    date: 'Nov 15, 2021',
    headline: "Tesla's Elon Musk spends another weekend tweeting, driving retail interest",
    source: 'Bloomberg',
    sentiment: 'neutral',
    color: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)'
  },
  {
    id: 2,
    date: 'Nov 15, 2021',
    headline: "GameStop stock pops following board announcements and heavy options activity",
    source: 'Reuters',
    sentiment: 'positive',
    color: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)'
  },
  {
    id: 3,
    date: 'Nov 15, 2021',
    headline: "Burger King parent acquires major sandwich chain for $1 billion in cash deal",
    source: 'Wall Street Journal',
    sentiment: 'positive',
    color: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)'
  },
  {
    id: 4,
    date: 'Nov 14, 2021',
    headline: "Technical resistance triggers minor consolidation in major tech stocks",
    source: 'MarketWatch',
    sentiment: 'negative',
    color: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)'
  }
];

const ACTIVE_TRADERS = [
  { rank: 1, name: 'AlphaTrade', pnl: '+428.4%', activePositions: 8, avatar: 'AT', color: '#10b981' },
  { rank: 2, name: 'BullRun99', pnl: '+312.1%', activePositions: 5, avatar: 'BR', color: '#00b074' },
  { rank: 3, name: 'DoctorPips', pnl: '+245.8%', activePositions: 12, avatar: 'DP', color: '#6366f1' },
  { rank: 4, name: 'WhaleWatch', pnl: '+198.3%', activePositions: 3, avatar: 'WW', color: '#f59e0b' },
  { rank: 5, name: 'OptionQueen', pnl: '+184.2%', activePositions: 9, avatar: 'OQ', color: '#ec4899' },
];

export const Sidebar = () => {
  const { selectedSymbol, setSelectedSymbol, watchlist } = useTrading();
  const [activeTab, setActiveTab] = useState<'News' | 'Active Traders' | 'Watchlist'>('News');

  return (
    <div className="card-premium animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: '480px',
      overflow: 'visible'
    }}>
      {/* Tab Selectors */}
      <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid #f1f5f9', marginBottom: '16px' }}>
        {(['News', 'Active Traders', 'Watchlist'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              padding: '12px 6px',
              fontFamily: 'Outfit, sans-serif',
              fontWeight: 600,
              fontSize: '13px',
              color: activeTab === tab ? '#00b074' : '#64748b',
              cursor: 'pointer',
              position: 'relative',
              transition: 'color 0.15s ease'
            }}
          >
            {tab}
            {activeTab === tab && (
              <div style={{
                position: 'absolute',
                bottom: '-1px',
                left: 0,
                right: 0,
                height: '2px',
                backgroundColor: '#00b074',
                borderRadius: '99px'
              }} />
            )}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      <div style={{ flex: 1, overflowY: 'auto', maxHeight: '420px', paddingRight: '4px' }}>
        
        {/* Tab 1: News */}
        {activeTab === 'News' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {NEWS_FEED.map((news) => (
              <div 
                key={news.id} 
                style={{ 
                  display: 'flex', 
                  gap: '12px', 
                  cursor: 'pointer',
                  padding: '8px',
                  borderRadius: '8px',
                  transition: 'background-color 0.15s'
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                {/* News Premium Thumbnail (colored gradients instead of empty placeholders) */}
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '8px',
                  background: news.color,
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '12px',
                  boxShadow: 'inset 0 0 10px rgba(0,0,0,0.2)'
                }}>
                  {news.source.substring(0, 2)}
                </div>
                
                {/* News Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>
                    {news.date} • {news.source}
                  </span>
                  <p style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#0f172a',
                    lineHeight: '1.4',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {news.headline}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Active Traders */}
        {activeTab === 'Active Traders' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {ACTIVE_TRADERS.map((trader) => (
              <div 
                key={trader.rank}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #f1f5f9'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: trader.color,
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '12px'
                  }}>
                    {trader.avatar}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{trader.name}</h4>
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>{trader.activePositions} Active Trades</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <span style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#00b074',
                    backgroundColor: '#e6f7f1',
                    padding: '2px 8px',
                    borderRadius: '6px'
                  }}>
                    {trader.pnl}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Watchlist */}
        {activeTab === 'Watchlist' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {watchlist.map((symbol) => {
              const info = marketDataService.getStockInfo(symbol);
              const isSelected = selectedSymbol.toUpperCase() === symbol.toUpperCase();
              return (
                <div
                  key={symbol}
                  onClick={() => setSelectedSymbol(symbol)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    backgroundColor: isSelected ? '#e6f7f1' : '#ffffff',
                    border: isSelected ? '1px solid #00b074' : '1px solid #f1f5f9',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseOver={(e) => {
                    if (!isSelected) e.currentTarget.style.backgroundColor = '#f8fafc';
                  }}
                  onMouseOut={(e) => {
                    if (!isSelected) e.currentTarget.style.backgroundColor = '#ffffff';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: info.change >= 0 ? '#00b074' : '#ff4d4d'
                    }} />
                    <div>
                      <h4 style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>{symbol}</h4>
                      <span style={{ fontSize: '11px', color: '#64748b', display: 'block', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {info.name}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                      ₹{info.price.toFixed(2)}
                    </span>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: info.change >= 0 ? '#00b074' : '#ff4d4d'
                    }}>
                      {info.change >= 0 ? '+' : ''}{info.changePercent.toFixed(2)}%
                    </span>
                  </div>
                </div>
              );
            })}
            
            {watchlist.length === 0 && (
              <div style={{ textAlign: 'center', padding: '24px 0', color: '#94a3b8', fontSize: '13px' }}>
                Watchlist is empty. Search a ticker and click the heart icon.
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};
