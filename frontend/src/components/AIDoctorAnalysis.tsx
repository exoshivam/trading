import { useTrading } from '../context/TradingContext';
import { ShieldCheck, Sparkles, Activity, ShieldAlert } from 'lucide-react';

export const AIDoctorAnalysis = () => {
  const { selectedSymbol, analysisResult, analysisLoading, analysisError, runAnalysis } = useTrading();

  // Helper for Health Category & Colors
  const getHealthCategory = (score: number) => {
    if (score >= 75) return { label: 'Excellent', color: '#00b074', bg: '#e6f7f1' };
    if (score >= 60) return { label: 'Good', color: '#6366f1', bg: '#eef2ff' };
    if (score >= 40) return { label: 'Neutral', color: '#f59e0b', bg: '#fef3c7' };
    return { label: 'Poor', color: '#ff4d4d', bg: '#fff1f2' };
  };

  const getSignalStyle = (sig: string) => {
    const s = sig.toUpperCase();
    if (s.includes('BUY')) return { color: '#00b074', bg: '#e6f7f1' };
    if (s.includes('SELL')) return { color: '#ff4d4d', bg: '#fff1f2' };
    return { color: '#64748b', bg: '#f1f5f9' };
  };

  const isDemoMode = !analysisResult && analysisError;

  // Static demo response in case the Python backend is offline
  const demoResult = {
    symbol: selectedSymbol,
    final_signal: 'BUY WATCH',
    confidence: 0.78,
    overall_reasoning: 'RSI indicates strong momentum while the price remains above the 20-day Simple Moving Average. Volume ratio is high, suggesting institutional buying interest.',
    health_score: 82,
    indicators: {
      ma5: 84.12,
      ma14: 82.88,
      ma20: 81.45,
      rsi: 61.2,
      current_price: 83.35,
      trend: 'bullish'
    },
    triggered_rules: [
      { rule_name: 'Short-term Trend Filter', passed: true, signal: 'BUY', confidence: 0.85, reasoning: 'Price is above MA5 and MA14.' },
      { rule_name: 'RSI Momentum Filter', passed: true, signal: 'BUY', confidence: 0.75, reasoning: 'RSI at 61.2 is bullish but not overbought.' },
      { rule_name: 'Volume Spike Detector', passed: true, signal: 'BUY', confidence: 0.90, reasoning: 'Current volume exceeds 10-day average by 1.8x.' }
    ],
    llm_analysis: `### Executive Summary
The position shows high accumulation strength. Price action is breaking out of a 30-day cup-and-handle pattern with high relative volume.

### Technical Analysis
- **Moving Averages:** The asset exhibits a golden cross pattern on smaller intervals, and the 5-day EMA is sloping upwards.
- **RSI (14):** Currently sits at 61.2. The momentum is upward, leaving room for further appreciation before meeting overbought levels (70+).

### Risk Mitigation Strategy
- **Entry point:** Consider accumulation around the 83.00 level.
- **Stop Loss:** Set stop loss at 79.50 (slightly below the 20-day MA).
- **Target Price:** Target profit taking around 94.00 near historical resistance.`
  };

  const result = analysisResult || (isDemoMode ? demoResult : null);
  const health = result ? getHealthCategory(result.health_score) : null;
  const signalStyle = result ? getSignalStyle(result.final_signal) : null;

  return (
    <div className="card-premium animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Title Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={18} color="#00b074" />
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
            AI Position Doctor Audit
          </h3>
        </div>
        {analysisLoading && (
          <Activity size={14} className="pulse-glow" style={{ color: '#00b074' }} />
        )}
      </div>

      {/* Offline Alert Widget (shows if Python backend is not running) */}
      {analysisError && (
        <div style={{
          backgroundColor: '#fffbeb',
          border: '1px solid #fef3c7',
          borderRadius: '8px',
          padding: '12px 16px',
          fontSize: '12px',
          color: '#b45309',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
            <ShieldAlert size={16} />
            <span>Python Backend offline</span>
          </div>
          <p>
            Start the Python server to enable the live Rule Engine: <code style={{ backgroundColor: '#fef9c3', padding: '2px 4px', borderRadius: '3px', fontWeight: 600 }}>python api.py</code>
          </p>
          <span style={{ fontSize: '11px', color: '#d97706', opacity: 0.9 }}>
            Showing simulated demo audit findings for visual review.
          </span>
        </div>
      )}

      {analysisLoading && !result ? (
        <div style={{ padding: '40px 0', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>
          <Activity size={24} className="pulse-glow" style={{ color: '#00b074', margin: '0 auto 10px auto' }} />
          <span>Analyzing position parameters...</span>
        </div>
      ) : result && health && signalStyle ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Health Score Circle Gauge and Trading Signal */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
            
            {/* Circle SVG Gauge */}
            <div style={{ position: 'relative', width: '90px', height: '90px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="90" height="90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="16" fill="none" stroke="#f1f5f9" strokeWidth="3" />
                <circle 
                  cx="18" 
                  cy="18" 
                  r="16" 
                  fill="none" 
                  stroke={health.color} 
                  strokeWidth="3" 
                  strokeDasharray="100"
                  strokeDashoffset={100 - result.health_score}
                  strokeLinecap="round"
                  transform="rotate(-90 18 18)"
                  style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
                />
              </svg>
              <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a' }}>{result.health_score.toFixed(0)}</span>
                <span style={{ fontSize: '9px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Score</span>
              </div>
            </div>

            {/* Signal & Summary Text */}
            <div style={{ flex: 1, minWidth: '150px' }}>
              <span style={{
                display: 'inline-block',
                padding: '4px 10px',
                borderRadius: '6px',
                fontWeight: 700,
                fontSize: '13px',
                color: signalStyle.color,
                backgroundColor: signalStyle.bg,
                marginBottom: '8px'
              }}>
                {result.final_signal}
              </span>
              <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a', marginBottom: '4px' }}>
                Health is {health.label}
              </h4>
              <p style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.4 }}>
                {result.overall_reasoning}
              </p>
            </div>

          </div>

          {/* Technical Indicators Sub-grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '10px',
            backgroundColor: '#f8fafc',
            border: '1px solid #f1f5f9',
            borderRadius: '8px',
            padding: '12px'
          }}>
            {[
              { label: 'MA(5)', val: `₹${result.indicators.ma5.toFixed(2)}` },
              { label: 'MA(14)', val: `₹${result.indicators.ma14.toFixed(2)}` },
              { label: 'MA(20)', val: `₹${result.indicators.ma20.toFixed(2)}` },
              { label: 'RSI(14)', val: result.indicators.rsi.toFixed(1) },
              { label: 'Trend', val: result.indicators.trend.toUpperCase(), color: result.indicators.trend === 'bullish' ? '#00b074' : '#ff4d4d' },
              { label: 'Current', val: `₹${result.indicators.current_price.toFixed(2)}` }
            ].map((ind, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase' }}>{ind.label}</span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: ind.color || '#0f172a' }}>{ind.val}</span>
              </div>
            ))}
          </div>

          {/* AI Narrative Section */}
          {result.llm_analysis ? (
            <div style={{
              backgroundColor: '#f0fdf4',
              borderRadius: '8px',
              borderLeft: '4px solid #00b074',
              padding: '16px',
              fontSize: '13px',
              color: '#166534',
              lineHeight: 1.6
            }}>
              <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <Sparkles size={14} /> AI Analysis Report
              </h4>
              <div style={{ whiteSpace: 'pre-line', fontSize: '12.5px', fontFamily: 'inherit' }}>
                {result.llm_analysis}
              </div>
            </div>
          ) : (
            <div style={{
              padding: '16px',
              borderRadius: '8px',
              backgroundColor: '#f8fafc',
              border: '1px dashed #cbd5e1',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              alignItems: 'center'
            }}>
              <span style={{ fontSize: '12.5px', color: '#64748b' }}>
                Technical checks passed. Generate LLM Narrative Report for deeper insights.
              </span>
              <button
                onClick={() => {
                  const resAny = result as any;
                  const entry = resAny.position_metrics?.entry_price || result.indicators.current_price;
                  const stop = resAny.position_metrics?.stop_loss || entry * 0.95;
                  const target = resAny.position_metrics?.target || entry * 1.15;
                  runAnalysis(entry, stop, target, true);
                }}
                disabled={analysisLoading}
                className="btn-primary"
                style={{
                  width: 'auto',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  fontSize: '13px'
                }}
              >
                <Sparkles size={14} /> Run AI Narrative Audit
              </button>
            </div>
          )}

          {/* Triggered Rule Details */}
          <div>
            <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldCheck size={15} color="#00b074" /> Triggered Rules
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {result.triggered_rules.map((rule, idx) => (
                <div 
                  key={idx}
                  style={{
                    border: '1px solid #f1f5f9',
                    borderRadius: '6px',
                    padding: '8px 12px',
                    fontSize: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                    <span style={{ color: '#0f172a' }}>{rule.rule_name}</span>
                    <span style={{ color: rule.passed ? '#00b074' : '#ff4d4d' }}>
                      {rule.passed ? 'PASSED' : 'FAILED'}
                    </span>
                  </div>
                  <p style={{ color: '#64748b', fontSize: '11px', marginTop: '2px' }}>
                    {rule.reasoning}
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>
      ) : (
        <div style={{ padding: '40px 0', textAlign: 'center', color: '#64748b' }}>
          No data available for symbol {selectedSymbol}
        </div>
      )}

    </div>
  );
};
