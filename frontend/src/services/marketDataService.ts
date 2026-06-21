import { io, Socket } from 'socket.io-client';

export interface Candle {
  time: string; // YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockInfo {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: string;
  avgVolume: string;
}

// Nifty 100 Top Securities mapped to Upstox Instrument Keys (ISINs)
export const STOCK_DATABASE: Record<string, { name: string; basePrice: number; key: string }> = {
  RELIANCE: { name: 'Reliance Industries Ltd.', basePrice: 2450.00, key: 'NSE_EQ|INE002A01018' },
  TCS: { name: 'Tata Consultancy Services Ltd.', basePrice: 3250.00, key: 'NSE_EQ|INE467B01029' },
  INFY: { name: 'Infosys Ltd.', basePrice: 1380.00, key: 'NSE_EQ|INE009A01021' },
  HDFCBANK: { name: 'HDFC Bank Ltd.', basePrice: 1650.00, key: 'NSE_EQ|INE040A01034' },
  ICICIBANK: { name: 'ICICI Bank Ltd.', basePrice: 950.00, key: 'NSE_EQ|INE090A01021' },
  TATAMOTORS: { name: 'Tata Motors Ltd.', basePrice: 620.00, key: 'NSE_EQ|INE155A01022' },
  SBIN: { name: 'State Bank of India', basePrice: 580.00, key: 'NSE_EQ|INE062A01020' },
  ITC: { name: 'ITC Ltd.', basePrice: 440.00, key: 'NSE_EQ|INE154A01025' },
  LT: { name: 'Larsen & Toubro Ltd.', basePrice: 2650.00, key: 'NSE_EQ|INE018A01030' },
  BHARTIARTL: { name: 'Bharti Airtel Ltd.', basePrice: 870.00, key: 'NSE_EQ|INE397D01024' },
  AXISBANK: { name: 'Axis Bank Ltd.', basePrice: 980.00, key: 'NSE_EQ|INE238A01034' },
  KOTAKBANK: { name: 'Kotak Mahindra Bank Ltd.', basePrice: 1850.00, key: 'NSE_EQ|INE237A01028' },
  WIPRO: { name: 'Wipro Ltd.', basePrice: 410.00, key: 'NSE_EQ|INE075A01022' },
  ASIANPAINT: { name: 'Asian Paints Ltd.', basePrice: 3150.00, key: 'NSE_EQ|INE021A01026' },
  MARUTI: { name: 'Maruti Suzuki India Ltd.', basePrice: 9500.00, key: 'NSE_EQ|INE585B01010' },
  TATASTEEL: { name: 'Tata Steel Ltd.', basePrice: 120.00, key: 'NSE_EQ|INE081A01020' },
  HINDUNILVR: { name: 'Hindustan Unilever Ltd.', basePrice: 2550.00, key: 'NSE_EQ|INE030A01027' },
  BAJFINANCE: { name: 'Bajaj Finance Ltd.', basePrice: 7100.00, key: 'NSE_EQ|INE296A01024' },
  'M&M': { name: 'Mahindra & Mahindra Ltd.', basePrice: 1550.00, key: 'NSE_EQ|INE101A01026' },
  SUNPHARMA: { name: 'Sun Pharmaceutical Industries Ltd.', basePrice: 1100.00, key: 'NSE_EQ|INE044A01045' },
};

export const getUpstoxKey = (symbol: string): string => {
  const clean = symbol.toUpperCase().trim();
  return STOCK_DATABASE[clean]?.key || `NSE_EQ|${clean}`;
};

// WebSocket connection management
let socketInstance: Socket | null = null;

const getSocketConnection = (): Socket => {
  if (!socketInstance) {
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
    socketInstance = io(backendUrl, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      console.log('✅ WebSocket connected to backend');
    });

    socketInstance.on('connect_error', (error) => {
      console.warn('⚠️ WebSocket connection error:', error);
    });

    socketInstance.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
    });

    socketInstance.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }
  return socketInstance;
};

export const marketDataService = {
  // Matches search queries against Nifty 100 database
  searchSymbols(query: string): StockInfo[] {
    const uppercaseQuery = query.toUpperCase().trim();
    if (!uppercaseQuery) return [];

    return Object.entries(STOCK_DATABASE)
      .filter(([symbol, info]) => symbol.includes(uppercaseQuery) || info.name.toUpperCase().includes(uppercaseQuery))
      .map(([symbol, info]) => {
        const seed = symbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const rand = Math.sin(seed) * 10;
        const change = Math.round(rand * 100) / 100;
        const changePercent = Math.round((change / info.basePrice) * 10000) / 100;
        
        return {
          symbol,
          name: info.name,
          price: info.basePrice,
          change,
          changePercent,
          volume: `${Math.round(20 + Math.abs(rand) * 15)}K`,
          avgVolume: `${Math.round(25 + Math.abs(rand) * 10)}K`,
        };
      });
  },

  // Gets metadata for a specific stock
  getStockInfo(symbol: string): StockInfo {
    const cleanSymbol = symbol.toUpperCase().trim();
    
    // Check if querying by instrument key
    let entry = STOCK_DATABASE[cleanSymbol];
    if (!entry && cleanSymbol.startsWith('NSE_EQ|')) {
      const match = Object.entries(STOCK_DATABASE).find(([_, info]) => info.key === cleanSymbol);
      if (match) {
        return {
          symbol: match[0],
          name: match[1].name,
          price: match[1].basePrice,
          change: 0,
          changePercent: 0,
          volume: '50K',
          avgVolume: '100K'
        };
      }
    }

    const info = entry || { name: `${cleanSymbol} Equity`, basePrice: 100.00, key: `NSE_EQ|${cleanSymbol}` };
    
    // Generate deterministic change based on symbol characters
    const seed = cleanSymbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const rand = Math.sin(seed) * 10;
    const change = Math.round(rand * 100) / 100;
    const changePercent = Math.round((change / info.basePrice) * 10000) / 100;

    return {
      symbol: cleanSymbol,
      name: info.name,
      price: info.basePrice + change,
      change,
      changePercent,
      volume: `${Math.round(50 + Math.abs(rand) * 20)}K`,
      avgVolume: `${Math.round(55 + Math.abs(rand) * 15)}K`,
    };
  },

  // Fetches historical candles from Upstox proxy
  async fetchUpstoxHistoricalData(accessToken: string, instrumentKey: string): Promise<Candle[]> {
    try {
      // First, validate the token
      const { apiService } = await import('./apiService');
      const isValidToken = accessToken && 
        accessToken.length > 50 && 
        accessToken.startsWith('eyJ') &&
        !accessToken.includes('Enter your Upstox');

      if (!isValidToken) {
        throw new Error('Invalid access token format');
      }

      console.log(`🔄 Fetching Upstox historical data for ${instrumentKey}...`);

      // Set date range (last 90 days for daily candles)
      const now = new Date();
      const toDate = now.toISOString().split('T')[0];
      const fromDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      // Call the comprehensive historical data function
      const candles = await apiService.fetchHistoricalCandles(
        accessToken,
        instrumentKey,
        'days',      // unit
        '1',         // interval
        toDate,
        fromDate
      );

      // Convert to local format
      const mappedCandles: Candle[] = candles.map(c => ({
        time: c.timestamp.split('T')[0],
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume
      }));

      console.log(`✓ Fetched ${mappedCandles.length} candles from Upstox`);
      return mappedCandles.reverse(); // Reverse to get oldest first if needed
    } catch (e) {
      console.warn(`❌ Failed to fetch historical data from Upstox:`, e);
      const symbol = instrumentKey.split('|')[1] || instrumentKey;
      console.log(`📈 Falling back to mock data for ${symbol}`);
      return this.generateHistoricalData(symbol, 120);
    }
  },

  // Fetches current quotes from Upstox proxy (HTTP fallback)
  async fetchUpstoxQuote(accessToken: string, instrumentKeys: string): Promise<any> {
    const response = await fetch(`/api/upstox-quotes?keys=${encodeURIComponent(instrumentKeys)}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json'
      }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  },

  // Generates offline candlestick history
  generateHistoricalData(symbol: string, days: number = 90): Candle[] {
    const cleanSymbol = symbol.toUpperCase().trim();
    const info = STOCK_DATABASE[cleanSymbol] || { name: `${cleanSymbol} Equity`, basePrice: 100.00 };
    
    const candles: Candle[] = [];
    let currentPrice = info.basePrice;
    
    const seed = cleanSymbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    let randomSource = () => {
      const a = 1103515245;
      const c = 12345;
      const m = 2147483648;
      let nextSeed = (seed + candles.length * 57) % m;
      nextSeed = (a * nextSeed + c) % m;
      return nextSeed / m;
    };

    const today = new Date();
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      
      if (date.getDay() === 0 || date.getDay() === 6) {
        continue;
      }

      const dateStr = date.toISOString().split('T')[0];
      const trend = Math.sin(candles.length / 10) * 0.5 + 0.1;
      const volatility = 0.02;
      
      const changePercent = (randomSource() - 0.48 + trend) * volatility;
      const open = Math.round(currentPrice * 100) / 100;
      const close = Math.round(currentPrice * (1 + changePercent) * 100) / 100;
      
      const movementRange = Math.abs(open - close);
      const high = Math.round((Math.max(open, close) + randomSource() * movementRange * 0.8) * 100) / 100;
      const low = Math.round((Math.min(open, close) - randomSource() * movementRange * 0.8) * 100) / 100;
      
      const volume = Math.round((20 + randomSource() * 80) * 1000);

      candles.push({
        time: dateStr,
        open,
        high,
        low,
        close,
        volume,
      });

      currentPrice = close;
    }

    return candles;
  },

  // ========== NEW WebSocket-based real-time feed ==========
  // Connects to backend WebSocket for live price updates
  connectLiveUpstoxFeed(
    accessToken: string,
    symbol: string,
    onPriceUpdate: (price: number, change: number, changePercent: number) => void
  ): () => void {
    const cleanSymbol = symbol.toUpperCase().trim();
    const socket = getSocketConnection();

    console.log(`🔌 Connecting to WebSocket feed for ${cleanSymbol}...`);

    // Subscribe to real-time quotes via WebSocket
    socket.emit('subscribe_quote', {
      symbol: cleanSymbol,
      access_token: accessToken
    });

    // Handle real-time quote updates
    const handleQuoteUpdate = (quote: any) => {
      if (quote.symbol === cleanSymbol) {
        const price = parseFloat(quote.last_price) || 0;
        const change = parseFloat(quote.change) || 0;
        const changePercent = parseFloat(quote.change_percent) || 0;

        console.log(`📊 ${cleanSymbol}: ₹${price.toFixed(2)} ${changePercent > 0 ? '+' : ''}${changePercent.toFixed(2)}%`);

        onPriceUpdate(
          Math.round(price * 100) / 100,
          Math.round(change * 100) / 100,
          Math.round(changePercent * 100) / 100
        );
      }
    };

    // Listen for quote updates
    socket.on('quote_update', handleQuoteUpdate);

    // Handle errors
    const handleError = (error: any) => {
      console.error(`❌ WebSocket error for ${cleanSymbol}:`, error);
    };
    socket.on('error', handleError);

    // Return unsubscribe function
    return () => {
      console.log(`🔌 Disconnecting WebSocket feed for ${cleanSymbol}`);
      socket.emit('unsubscribe_quote', { symbol: cleanSymbol });
      socket.off('quote_update', handleQuoteUpdate);
      socket.off('error', handleError);
    };
  },

  // Disconnect all WebSocket connections
  disconnectAll(): void {
    if (socketInstance && socketInstance.connected) {
      console.log('Disconnecting WebSocket...');
      socketInstance.disconnect();
      socketInstance = null;
    }
  }
};
