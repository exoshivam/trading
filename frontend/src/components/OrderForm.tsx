import { useState, useEffect } from 'react';
import { useTrading } from '../context/TradingContext';
import { RefreshCw, Check } from 'lucide-react';

export const OrderForm = () => {
  const { stockInfo, placeOrder, runAnalysis } = useTrading();
  
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'Limit Order' | 'Market Order'>('Limit Order');
  const [quantity, setQuantity] = useState<string>('');
  const [price, setPrice] = useState<string>('');
  
  // Bracket Order (Stops/Targets to feeds the Python backend Rule Engine)
  const [useBracket, setUseBracket] = useState<boolean>(false);
  const [stopLoss, setStopLoss] = useState<string>('');
  const [target, setTarget] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Sync price when stock changes or when changing to Limit Order
  useEffect(() => {
    setPrice(stockInfo.price.toFixed(2));
    
    // Auto-calculate suggested stops/targets based on stock price
    if (side === 'BUY') {
      setStopLoss((stockInfo.price * 0.95).toFixed(2));
      setTarget((stockInfo.price * 1.15).toFixed(2));
    } else {
      setStopLoss((stockInfo.price * 1.05).toFixed(2));
      setTarget((stockInfo.price * 0.85).toFixed(2));
    }
  }, [stockInfo.symbol, stockInfo.price, side]);

  const handlePriceChange = (val: string) => {
    setPrice(val);
    triggerDoctorAnalysis(val, stopLoss, target);
  };

  const handleStopChange = (val: string) => {
    setStopLoss(val);
    triggerDoctorAnalysis(price, val, target);
  };

  const handleTargetChange = (val: string) => {
    setTarget(val);
    triggerDoctorAnalysis(price, stopLoss, val);
  };

  // Debounced API call helper to keep AI analysis updated as users write bracket values
  const triggerDoctorAnalysis = (currentPrice: string, stop: string, tgt: string) => {
    if (!useBracket) return;
    const p = parseFloat(currentPrice);
    const sl = parseFloat(stop);
    const t = parseFloat(tgt);
    if (!isNaN(p) && !isNaN(sl) && !isNaN(t)) {
      runAnalysis(p, sl, t);
    }
  };

  useEffect(() => {
    triggerDoctorAnalysis(price, stopLoss, target);
  }, [useBracket]);

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '' || /^\d+$/.test(val)) {
      setQuantity(val);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(quantity);
    const prc = parseFloat(price);

    if (isNaN(qty) || qty <= 0) {
      alert('Please enter a valid quantity');
      return;
    }
    if (isNaN(prc) || prc <= 0) {
      alert('Please enter a valid price');
      return;
    }

    setLoading(true);
    const orderSuccessful = await placeOrder({
      symbol: stockInfo.symbol,
      type: side,
      orderType,
      quantity: qty,
      price: prc
    });

    setLoading(false);
    if (orderSuccessful) {
      setSuccess(true);
      setQuantity('');
      setTimeout(() => setSuccess(false), 2000);
    }
  };

  const totalCost = (parseInt(quantity) || 0) * (parseFloat(price) || 0);
  const bidPrice = (stockInfo.price * 0.999).toFixed(2);
  const askPrice = (stockInfo.price * 1.001).toFixed(2);

  return (
    <div className="card-premium animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      
      {/* Form Tabs: Buy vs Sell */}
      <div style={{ display: 'flex', borderBottom: '1px solid #f1f5f9', paddingBottom: '2px' }}>
        <button
          onClick={() => setSide('BUY')}
          style={{
            flex: 1,
            padding: '10px',
            border: 'none',
            background: 'none',
            fontFamily: 'Outfit, sans-serif',
            fontWeight: 700,
            fontSize: '14px',
            color: side === 'BUY' ? '#00b074' : '#64748b',
            cursor: 'pointer',
            borderBottom: side === 'BUY' ? '2.5px solid #00b074' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          Buy
        </button>
        <button
          onClick={() => setSide('SELL')}
          style={{
            flex: 1,
            padding: '10px',
            border: 'none',
            background: 'none',
            fontFamily: 'Outfit, sans-serif',
            fontWeight: 700,
            fontSize: '14px',
            color: side === 'SELL' ? '#ff4d4d' : '#64748b',
            cursor: 'pointer',
            borderBottom: side === 'SELL' ? '2.5px solid #ff4d4d' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          Sell
        </button>
      </div>

      {/* Header Info */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
            {side === 'BUY' ? 'Buy' : 'Sell'} {stockInfo.symbol}
          </h3>
          <span style={{ fontSize: '11px', color: '#64748b' }}>
            Quote: ₹{stockInfo.price.toFixed(2)} | Option Call Feb 02
          </span>
        </div>
        <button 
          onClick={() => triggerDoctorAnalysis(price, stopLoss, target)}
          style={{
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            color: '#64748b',
            padding: '4px',
            borderRadius: '4px'
          }}
          title="Refresh Quote"
        >
          <RefreshCw size={15} />
        </button>
      </div>

      {/* Order Type Dropdown */}
      <div>
        <select
          value={orderType}
          onChange={(e) => setOrderType(e.target.value as any)}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            fontFamily: 'Outfit, sans-serif',
            fontSize: '14px',
            outline: 'none',
            color: '#0f172a',
            fontWeight: 500,
            cursor: 'pointer'
          }}
        >
          <option value="Limit Order">Limit Order</option>
          <option value="Market Order">Market Order</option>
        </select>
      </div>

      {/* Bid/Ask Spread display */}
      <div style={{
        backgroundColor: '#f8fafc',
        borderRadius: '8px',
        padding: '10px 14px',
        fontSize: '12px',
        color: '#64748b',
        display: 'flex',
        justifyContent: 'space-between'
      }}>
        <span><strong>Bid:</strong> ₹{bidPrice} (100)</span>
        <span><strong>Ask:</strong> ₹{askPrice} (500)</span>
      </div>

      {/* Form Submission */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        
        {/* Quantity Field */}
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: '#64748b', fontWeight: 600, marginBottom: '6px' }}>
            Order Quantity
          </label>
          <input
            type="text"
            placeholder="Input order quantity..."
            value={quantity}
            onChange={handleQuantityChange}
            required
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontFamily: 'Outfit, sans-serif',
              fontSize: '14px',
              outline: 'none'
            }}
          />
        </div>

        {/* Limit Price Field (only for Limit Order) */}
        {orderType === 'Limit Order' && (
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: '#64748b', fontWeight: 600, marginBottom: '6px' }}>
              Limit Price (₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => handlePriceChange(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontFamily: 'Outfit, sans-serif',
                fontSize: '14px',
                outline: 'none'
              }}
            />
          </div>
        )}

        {/* Bracket Order stops toggle */}
        <div style={{ margin: '4px 0' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#64748b' }}>
            <input
              type="checkbox"
              checked={useBracket}
              onChange={(e) => setUseBracket(e.target.checked)}
              style={{
                width: '16px',
                height: '16px',
                accentColor: '#00b074',
                cursor: 'pointer'
              }}
            />
            Attach Bracket (Stop Loss & Target)
          </label>
        </div>

        {/* Stop Loss & Target fields (collapsible) */}
        {useBracket && (
          <div className="animate-fade-in" style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            padding: '12px',
            backgroundColor: '#f8fafc',
            borderRadius: '8px',
            border: '1px solid #cbd5e1'
          }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: '#64748b', fontWeight: 600, marginBottom: '4px' }}>
                Stop Loss (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={stopLoss}
                onChange={(e) => handleStopChange(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  fontSize: '13px'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: '#64748b', fontWeight: 600, marginBottom: '4px' }}>
                Target Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={target}
                onChange={(e) => handleTargetChange(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  fontSize: '13px'
                }}
              />
            </div>
          </div>
        )}

        {/* Cost Summary Row */}
        {quantity && (
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '13px',
            borderTop: '1px dashed #cbd5e1',
            paddingTop: '12px',
            color: '#64748b'
          }}>
            <span>Est. Order Value:</span>
            <strong style={{ color: '#0f172a' }}>
              ₹{totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </strong>
          </div>
        )}

        {/* Submit Order Button */}
        <button
          type="submit"
          disabled={loading || success}
          style={{
            width: '100%',
            padding: '12px',
            backgroundColor: success ? '#00b074' : (side === 'BUY' ? '#00b074' : '#ff4d4d'),
            color: '#ffffff',
            border: 'none',
            borderRadius: '8px',
            fontWeight: 700,
            fontSize: '14px',
            cursor: (loading || success) ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            boxShadow: '0 4px 10px rgba(0, 176, 116, 0.2)'
          }}
          onMouseOver={(e) => {
            if (!loading && !success) {
              e.currentTarget.style.filter = 'brightness(0.9)';
            }
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.filter = 'none';
          }}
        >
          {loading ? (
            <RefreshCw className="pulse-glow" size={16} />
          ) : success ? (
            <>
              <Check size={16} /> Order Filled!
            </>
          ) : (
            `Place ${side === 'BUY' ? 'Buy' : 'Sell'} Order`
          )}
        </button>
      </form>
    </div>
  );
};
