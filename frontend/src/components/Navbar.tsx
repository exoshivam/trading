import { useState } from 'react';
import { useTrading } from '../context/TradingContext';
import { Key, Settings, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';

export const Navbar = () => {
  const { analysisError, upstoxAccessToken, setUpstoxAccessToken, fetchUpstoxHoldings } = useTrading();
  const [showSettings, setShowSettings] = useState(false);
  const [tokenInput, setTokenInput] = useState(upstoxAccessToken);
  const isBackendOnline = !analysisError;

  const handleSaveToken = (e: React.FormEvent) => {
    e.preventDefault();
    setUpstoxAccessToken(tokenInput);
    setShowSettings(false);
    fetchUpstoxHoldings();
  };

  return (
    <header style={{
      backgroundColor: '#ffffff',
      borderBottom: '1px solid #f1f5f9',
      padding: '16px 40px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.01)'
    }}>
      {/* Brand Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }} onClick={() => window.location.reload()}>
        {/* Modern abstract green loop logo as in screenshot */}
        <div style={{
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          border: '3px solid #00b074',
          borderTopColor: 'transparent',
          borderRightColor: 'transparent',
          transform: 'rotate(-45deg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            backgroundColor: '#00b074'
          }} />
        </div>
        <span style={{
          fontSize: '22px',
          fontWeight: 800,
          color: '#00b074',
          letterSpacing: '2px',
          textTransform: 'uppercase'
        }}>
          Aries
        </span>
      </div>

      {/* Nav Navigation Links */}
      <nav style={{ display: 'flex', gap: '32px' }}>
        {['Trade', 'Why Aries', 'Reviews', 'Tools'].map((item) => (
          <a
            key={item}
            href={`#${item.toLowerCase().replace(' ', '-')}`}
            style={{
              color: item === 'Trade' ? '#0f172a' : '#64748b',
              fontWeight: item === 'Trade' ? 600 : 500,
              textDecoration: 'none',
              fontSize: '15px',
              transition: 'color 0.15s ease'
            }}
            onMouseOver={(e) => (e.currentTarget.style.color = '#00b074')}
            onMouseOut={(e) => (e.currentTarget.style.color = item === 'Trade' ? '#0f172a' : '#64748b')}
          >
            {item}
          </a>
        ))}
      </nav>

      {/* Actions and Status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        {/* Python Backend Indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '13px',
          fontWeight: 500,
          padding: '6px 12px',
          borderRadius: '9999px',
          backgroundColor: isBackendOnline ? '#e6f7f1' : '#fff1f2',
          color: isBackendOnline ? '#00b074' : '#ff4d4d',
        }}>
          {isBackendOnline ? (
            <>
              <CheckCircle2 size={14} />
              <span>AI Engine Online</span>
            </>
          ) : (
            <>
              <AlertTriangle size={14} className="pulse-glow" />
              <span>AI Engine Offline</span>
            </>
          )}
        </div>

        {/* Upstox Settings Button */}
        <button
          onClick={() => setShowSettings(!showSettings)}
          style={{
            background: 'none',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            padding: '4px',
            borderRadius: '4px',
            transition: 'background-color 0.15s'
          }}
          title="Connection Settings"
        >
          <Settings size={20} />
        </button>

        {/* Auth Buttons */}
        <button className="btn-secondary" style={{ padding: '8px 24px' }}>
          Login
        </button>
        <button className="btn-primary" style={{ padding: '9px 25px' }}>
          Signup
        </button>
      </div>

      {/* Collapsible Connection Settings Modal/Drawer */}
      {showSettings && (
        <div style={{
          position: 'absolute',
          top: '80px',
          right: '40px',
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '24px',
          width: '380px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          animation: 'fadeIn 0.2s ease',
          zIndex: 100
        }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Key size={18} color="#00b074" />
            Upstox Integration Settings
          </h3>
          
          <form onSubmit={handleSaveToken}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', color: '#64748b', marginBottom: '6px', fontWeight: 500 }}>
                Upstox Bearer Token
              </label>
              <textarea
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                rows={3}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontFamily: 'monospace',
                  fontSize: '11px',
                  resize: 'none',
                  outline: 'none'
                }}
              />
            </div>
            
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                style={{
                  padding: '8px 14px',
                  backgroundColor: '#f1f5f9',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '13px',
                  color: '#64748b'
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#00b074',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '13px'
                }}
              >
                Save & Sync
              </button>
            </div>
          </form>

          <div style={{
            marginTop: '16px',
            paddingTop: '12px',
            borderTop: '1px solid #f1f5f9',
            fontSize: '12px',
            color: '#64748b',
            lineHeight: 1.5
          }}>
            <p><strong>Status:</strong> Active Upstox connection handles automatic holdings sync and live pricing feeds in the dashboard.</p>
            <a 
              href="https://upstox.com/developer/api-documentation" 
              target="_blank" 
              rel="noreferrer" 
              style={{ color: '#00b074', display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none', marginTop: '6px', fontWeight: 500 }}
            >
              API Docs <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
