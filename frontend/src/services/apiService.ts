export interface AnalyzeRequest {
  symbol: string;
  entry_price?: number | null;
  stop_loss?: number | null;
  target?: number | null;
  generate_llm?: boolean;
}

export interface RuleTrigger {
  rule_name: string;
  passed: boolean;
  signal: string;
  confidence: number;
  reasoning: string;
}

export interface TechnicalIndicators {
  ma5: number;
  ma14: number;
  ma20: number;
  rsi: number;
  current_price: number;
  trend: string;
}

export interface APIData {
  current_price: number;
  volume: number;
  avg_volume: number;
  volume_ratio: number;
  latest_trading_day?: string;
  previous_close?: string;
  change?: string;
  change_percent?: string;
}

export interface PositionMetrics {
  entry_price: number;
  stop_loss: number;
  target: number;
  pnl_percent: number;
  distance_to_stop_percent: number;
  distance_to_target_percent: number;
  risk_reward_ratio: number;
}

export interface AnalyzeResponse {
  symbol: string;
  final_signal: string;
  confidence: number;
  overall_reasoning: string;
  health_score: number;
  indicators: TechnicalIndicators;
  triggered_rules: RuleTrigger[];
  timestamp: string;
  api_data: APIData;
  position_metrics?: PositionMetrics;
  llm_analysis?: string | null;
}

export interface HistoricalCandle {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  openInterest?: number;
}

export interface HistoricalDataResponse {
  status: string;
  data?: {
    candles: HistoricalCandle[];
  };
  error?: string;
}

const API_BASE_URL = '/api'; // Proxied to localhost:5000 by Vite
const UPSTOX_API_BASE = 'https://api.upstox.com/v3';

export const apiService = {
  async analyzePosition(requestData: AnalyzeRequest): Promise<AnalyzeResponse> {
    try {
      // Clean request data: remove null/undefined values
      const payload: Record<string, any> = { symbol: requestData.symbol };
      if (requestData.entry_price !== undefined && requestData.entry_price !== null) {
        payload.entry_price = Number(requestData.entry_price);
      }
      if (requestData.stop_loss !== undefined && requestData.stop_loss !== null) {
        payload.stop_loss = Number(requestData.stop_loss);
      }
      if (requestData.target !== undefined && requestData.target !== null) {
        payload.target = Number(requestData.target);
      }
      if (requestData.generate_llm !== undefined) {
        payload.generate_llm = requestData.generate_llm;
      }

      const response = await fetch(`${API_BASE_URL}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error analyzing position in apiService:', error);
      throw error;
    }
  },

  /**
   * Fetches historical candlestick data from Upstox API V3
   * @param accessToken - Upstox Bearer token
   * @param instrumentKey - Format: NSE_EQ|INE002A01018
   * @param unit - 'days', 'weeks', 'months', 'hours', 'minutes'
   * @param interval - '1', '2', etc.
   * @param toDate - YYYY-MM-DD format
   * @param fromDate - YYYY-MM-DD format
   */
  async fetchHistoricalCandles(
    accessToken: string,
    instrumentKey: string,
    unit: string = 'days',
    interval: string = '1',
    toDate?: string,
    fromDate?: string
  ): Promise<HistoricalCandle[]> {
    try {
      // Set default date range (last 30 days if not provided)
      const now = new Date();
      const to = toDate || now.toISOString().split('T')[0];
      const from = fromDate || new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const headers = {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json',
      };

      // Try via backend proxy first (recommended)
      try {
        console.log(`📊 Fetching via backend proxy: ${instrumentKey}`);
        const response = await fetch(
          `${API_BASE_URL}/upstox-historical?key=${encodeURIComponent(instrumentKey)}`,
          { headers }
        );

        if (response.ok) {
          const data = await response.json();
          if (data.status === 'success' && data.data?.candles) {
            return this.normalizeCandles(data.data.candles);
          }
        }
      } catch (e) {
        console.warn('Backend proxy failed, trying direct API call:', e);
      }

      // Fallback: Direct API call to Upstox
      console.log(`📊 Fetching directly from Upstox API: ${instrumentKey}`);
      const url = `${UPSTOX_API_BASE}/historical-candle/${instrumentKey}/${unit}/${interval}/${to}/${from}`;
      
      const response = await fetch(url, { headers });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication failed: Access token may be invalid or expired');
        } else if (response.status === 403) {
          throw new Error('Access forbidden: Check your permissions');
        } else if (response.status === 404) {
          throw new Error('Endpoint not found: Check the instrument key format');
        }
        throw new Error(`HTTP ${response.status}`);
      }

      const data: HistoricalDataResponse = await response.json();

      if (data.status === 'success' && data.data?.candles) {
        console.log(`✓ Successfully fetched ${data.data.candles.length} candles`);
        return this.normalizeCandles(data.data.candles);
      } else {
        throw new Error(data.error || 'Invalid response structure');
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error(`✗ Failed to fetch historical data: ${errorMsg}`);
      throw new Error(`Historical data fetch failed: ${errorMsg}`);
    }
  },

  /**
   * Normalizes candle data from Upstox format to local format
   */
  normalizeCandles(rawCandles: any[]): HistoricalCandle[] {
    return rawCandles.map((candle) => ({
      timestamp: typeof candle[0] === 'string' ? candle[0] : new Date(candle[0]).toISOString(),
      open: Number(candle[1]),
      high: Number(candle[2]),
      low: Number(candle[3]),
      close: Number(candle[4]),
      volume: Number(candle[5]),
      openInterest: candle[6] ? Number(candle[6]) : undefined,
    }));
  },

  /**
   * Validates Upstox authentication by testing the API
   */
  async testUpstoxAuthentication(accessToken: string): Promise<boolean> {
    const endpoints = [
      `${UPSTOX_API_BASE}/profile`,
      `${UPSTOX_API_BASE}/user/profile`,
      `${UPSTOX_API_BASE}/market/instruments`,
    ];

    const headers = {
      'Authorization': `Bearer ${accessToken}`,
      'Accept': 'application/json',
    };

    for (const url of endpoints) {
      try {
        console.log(`🔐 Testing: ${url}`);
        const response = await fetch(url, { headers, timeout: 5000 });

        if (response.ok) {
          const data = await response.json();
          if (data.status === 'success') {
            console.log(`✓ Authentication successful (via ${url})`);
            return true;
          }
        } else {
          console.log(`  Status: ${response.status}`);
        }
      } catch (e) {
        console.log(`  Error: ${e instanceof Error ? e.message : String(e)}`);
      }
    }

    console.warn('⚠ Could not verify authentication status');
    return false;
  },
};
