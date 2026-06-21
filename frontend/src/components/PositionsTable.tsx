import { useState } from 'react';
import { useTrading } from '../context/TradingContext';
import type { Position } from '../context/TradingContext';
import { Activity } from 'lucide-react';

export const PositionsTable = () => {
  const { positions, selectedSymbol, setSelectedSymbol, runAnalysis } = useTrading();
  const [activeTab, setActiveTab] = useState<'All Recent' | 'Positions'>('Positions');

  const handleRowClick = (pos: Position) => {
    setSelectedSymbol(pos.symbol);
    // Explicitly run analysis with the position's cost basis
    runAnalysis(pos.costBasis, pos.costBasis * 0.95, pos.costBasis * 1.15);
  };

  const getPLColor = (val: number) => {
    if (val > 0) return '#00b074';
    if (val < 0) return '#ff4d4d';
    return '#64748b';
  };

  const getPLBg = (val: number) => {
    if (val > 0) return '#e6f7f1';
    if (val < 0) return '#fff1f2';
    return '#f1f5f9';
  };

  return (
    <div className="card-premium animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Table Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #f1f5f9' }}>
        {(['All Recent', 'Positions'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
            style={{ fontSize: '16px', fontWeight: 600, paddingBottom: '10px' }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Table Layout */}
      {activeTab === 'Positions' ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '12px', textTransform: 'uppercase', fontWeight: 600 }}>
                <th style={{ padding: '12px 16px' }}>Symbol</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>P/L Today</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>P/L All (Total)</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Market Value</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Cost Basis</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Last</th>
                <th style={{ padding: '12px 16px', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((pos) => {
                const isSelected = selectedSymbol.toUpperCase() === pos.symbol.toUpperCase();

                return (
                  <tr
                    key={pos.symbol}
                    onClick={() => handleRowClick(pos)}
                    style={{
                      borderBottom: '1px solid #f8fafc',
                      cursor: 'pointer',
                      backgroundColor: isSelected ? '#f8fafc' : 'transparent',
                      transition: 'background-color 0.15s ease'
                    }}
                    onMouseOver={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = '#fafbfc';
                    }}
                    onMouseOut={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    {/* Symbol Info */}
                    <td style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {/* Circle badge representing company logo */}
                        <div style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          backgroundColor: isSelected ? '#00b074' : '#f1f5f9',
                          color: isSelected ? '#ffffff' : '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '11px',
                          transition: 'all 0.15s'
                        }}>
                          {pos.symbol.substring(0, 2)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>{pos.symbol}</div>
                          <div style={{ fontSize: '11px', color: '#64748b', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {pos.name}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* P/L Today */}
                    <td style={{ padding: '16px', textAlign: 'right', fontWeight: 600, color: getPLColor(pos.plToday), fontSize: '14px' }}>
                      {pos.plToday >= 0 ? '+' : ''}{pos.plToday.toFixed(2)}
                    </td>

                    {/* P/L All */}
                    <td style={{ padding: '16px', textAlign: 'right' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        fontSize: '13px',
                        color: getPLColor(pos.plAll),
                        backgroundColor: getPLBg(pos.plAll),
                      }}>
                        {pos.plAll >= 0 ? '+' : ''}{pos.plAll.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        <span style={{ fontSize: '10.5px', marginLeft: '4px', fontWeight: 600 }}>
                          ({pos.plAllPercent >= 0 ? '+' : ''}{pos.plAllPercent.toFixed(2)}%)
                        </span>
                      </span>
                    </td>

                    {/* Market Value */}
                    <td style={{ padding: '16px', textAlign: 'right', fontWeight: 600, color: '#0f172a', fontSize: '14px' }}>
                      ₹{pos.marketValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Cost Basis */}
                    <td style={{ padding: '16px', textAlign: 'right', fontWeight: 500, color: '#64748b', fontSize: '14px' }}>
                      ₹{pos.costBasis.toFixed(2)}
                    </td>

                    {/* Last */}
                    <td style={{ padding: '16px', textAlign: 'right', fontWeight: 700, color: '#0f172a', fontSize: '14px' }}>
                      ₹{pos.last.toFixed(2)}
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '16px', textAlign: 'center' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSymbol(pos.symbol);
                          runAnalysis(pos.costBasis, pos.costBasis * 0.95, pos.costBasis * 1.15);
                        }}
                        style={{
                          backgroundColor: '#e6f7f1',
                          color: '#00b074',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '6px 12px',
                          fontFamily: 'Outfit, sans-serif',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          transition: 'all 0.15s'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.backgroundColor = '#00b074';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.backgroundColor = '#e6f7f1';
                          e.currentTarget.style.color = '#00b074';
                        }}
                      >
                        <Activity size={12} /> Doctor Audit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{
          padding: '40px 0',
          textAlign: 'center',
          color: '#64748b',
          fontSize: '14px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Activity size={24} style={{ color: '#00b074' }} />
          <span>No recent activities or filled orders in the past 24 hours.</span>
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>Fill Buy/Sell orders to populate history log.</span>
        </div>
      )}

    </div>
  );
};
