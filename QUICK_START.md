# Quick Start: Using Historical Data in Your React App

## 5-Minute Setup

### Step 1: Get Your Upstox Token

```
1. Open Upstox app
2. Go to Settings → Security
3. Generate API access token
4. Copy the token (starts with "eyJ")
```

### Step 2: Set Token in App

```
1. Open your React trading dashboard
2. Find the settings/profile area
3. Paste your Upstox access token
4. Token saves to localStorage automatically
```

### Step 3: Select a Stock

```
1. Click search box in TradingChart
2. Type "TCS" or "RELIANCE"
3. Click to select
4. Chart loads with last 90 days of data
```

Done! Your chart now shows real historical data from Upstox.

---

## Direct API Usage Examples

### Basic: Fetch Last 30 Days

```typescript
import { apiService } from "../services/apiService";

// Fetch TCS daily candles for last 30 days
const candles = await apiService.fetchHistoricalCandles(
  accessToken,
  "NSE_EQ|INE467B01029", // TCS
);

console.log(`Fetched ${candles.length} candles`);
```

### Specific Date Range

```typescript
// Fetch RELIANCE data from Jan 1 to Jun 21, 2024
const candles = await apiService.fetchHistoricalCandles(
  accessToken,
  "NSE_EQ|INE002A01018", // RELIANCE
  "days",
  "1",
  "2024-06-21", // to date
  "2024-01-01", // from date
);
```

### Weekly Candles

```typescript
// Fetch weekly data for last 1 year
const weeklyCandles = await apiService.fetchHistoricalCandles(
  accessToken,
  "NSE_EQ|INE002A01018",
  "weeks", // unit
  "1", // interval
  "2024-06-21",
  "2023-06-21",
);

weeklyCandles.forEach((candle) => {
  console.log(`Week of ${candle.timestamp}: ${candle.open} → ${candle.close}`);
});
```

### Hourly Candles (Intraday)

```typescript
// Fetch hourly data for last 3 days
const hourlyCandles = await apiService.fetchHistoricalCandles(
  accessToken,
  "NSE_EQ|INE467B01029", // TCS
  "hours",
  "1",
  "2024-06-21",
  "2024-06-18",
);
```

### Multiple Stocks (Batch)

```typescript
// Fetch data for multiple stocks simultaneously
const stocks = [
  { symbol: "RELIANCE", key: "NSE_EQ|INE002A01018" },
  { symbol: "TCS", key: "NSE_EQ|INE467B01029" },
  { symbol: "INFY", key: "NSE_EQ|INE009A01021" },
];

const allCandles = await Promise.all(
  stocks.map((s) => apiService.fetchHistoricalCandles(accessToken, s.key)),
);

stocks.forEach((stock, idx) => {
  console.log(`${stock.symbol}: ${allCandles[idx].length} candles`);
});
```

---

## Using in React Components

### In a Custom Hook

```typescript
// useHistoricalData.ts
import { useState, useEffect } from 'react';
import { apiService } from '../services/apiService';
import type { HistoricalCandle } from '../services/apiService';

export const useHistoricalData = (
  instrumentKey: string,
  accessToken: string
) => {
  const [candles, setCandles] = useState<HistoricalCandle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await apiService.fetchHistoricalCandles(
          accessToken,
          instrumentKey
        );
        setCandles(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (accessToken && instrumentKey) {
      fetch();
    }
  }, [instrumentKey, accessToken]);

  return { candles, loading, error };
};

// Usage in component:
const { candles, loading, error } = useHistoricalData(
  'NSE_EQ|INE467B01029',
  accessToken
);

if (loading) return <div>Loading chart...</div>;
if (error) return <div>Error: {error}</div>;
if (!candles.length) return <div>No data</div>;

// Render chart with candles
```

### In React Component (Direct)

```typescript
import { useState } from 'react';
import { apiService } from '../services/apiService';

export const StockChart = ({ accessToken, instrumentKey }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadChart = async () => {
    setLoading(true);
    try {
      const candles = await apiService.fetchHistoricalCandles(
        accessToken,
        instrumentKey
      );
      setData(candles);
    } catch (error) {
      console.error('Failed to load chart:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button onClick={loadChart} disabled={loading}>
        {loading ? 'Loading...' : 'Load Chart'}
      </button>
      {data && <YourChartComponent data={data} />}
    </div>
  );
};
```

---

## Error Handling Examples

### Try-Catch Pattern

```typescript
try {
  const candles = await apiService.fetchHistoricalCandles(
    accessToken,
    "NSE_EQ|INE467B01029",
  );
  console.log("Success:", candles.length, "candles fetched");
} catch (error) {
  if (error instanceof Error) {
    if (error.message.includes("invalid")) {
      console.error("Token is invalid or expired");
      // Show token renewal prompt
    } else if (error.message.includes("forbidden")) {
      console.error("No permission to access this data");
    } else {
      console.error("Failed to fetch:", error.message);
    }
  }
}
```

### With Loading State

```typescript
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);
const [data, setData] = useState(null);

const fetchData = async () => {
  setLoading(true);
  setError(null);
  try {
    const result = await apiService.fetchHistoricalCandles(
      accessToken,
      instrumentKey
    );
    setData(result);
  } catch (err: any) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};

return (
  <>
    {loading && <Spinner />}
    {error && <Alert type="error">{error}</Alert>}
    {data && <Chart data={data} />}
  </>
);
```

---

## Testing Authentication

### Before Fetching Data

```typescript
// Verify token works before using it
const isTokenValid = await apiService.testUpstoxAuthentication(accessToken);

if (!isTokenValid) {
  console.error("Invalid or expired token");
  // Prompt user to update token
} else {
  console.log("Token is valid, ready to fetch data");
}
```

---

## All Supported Stocks & Keys

```typescript
const STOCKS = {
  RELIANCE: "NSE_EQ|INE002A01018",
  TCS: "NSE_EQ|INE467B01029",
  INFY: "NSE_EQ|INE009A01021",
  HDFCBANK: "NSE_EQ|INE040A01034",
  ICICIBANK: "NSE_EQ|INE090A01021",
  TATAMOTORS: "NSE_EQ|INE155A01022",
  SBIN: "NSE_EQ|INE062A01020",
  ITC: "NSE_EQ|INE154A01025",
  LT: "NSE_EQ|INE018A01030",
  BHARTIARTL: "NSE_EQ|INE397D01024",
  AXISBANK: "NSE_EQ|INE238A01034",
  KOTAKBANK: "NSE_EQ|INE237A01028",
  WIPRO: "NSE_EQ|INE075A01022",
  ASIANPAINT: "NSE_EQ|INE021A01026",
  MARUTI: "NSE_EQ|INE585B01010",
  TATASTEEL: "NSE_EQ|INE081A01020",
  HINDUNILVR: "NSE_EQ|INE030A01027",
  BAJFINANCE: "NSE_EQ|INE296A01024",
  "M&M": "NSE_EQ|INE101A01026",
  SUNPHARMA: "NSE_EQ|INE044A01045",
};
```

---

## Common Tasks

### Get Latest Close Price

```typescript
const candles = await apiService.fetchHistoricalCandles(
  accessToken,
  "NSE_EQ|INE467B01029",
  "days",
  "1",
  "2024-06-21",
  "2024-06-20", // Just last 2 days
);

const latestClose = candles[candles.length - 1].close;
console.log("Latest close:", latestClose);
```

### Calculate Moving Average

```typescript
const candles = await apiService.fetchHistoricalCandles(
  accessToken,
  "NSE_EQ|INE467B01029",
);

// 20-day MA
const ma20 = candles.slice(-20).reduce((sum, c) => sum + c.close, 0) / 20;

console.log("20-day MA:", ma20);
```

### Find High/Low Range

```typescript
const candles = await apiService.fetchHistoricalCandles(
  accessToken,
  "NSE_EQ|INE467B01029",
  "days",
  "1",
  "2024-06-21",
  "2024-03-21", // Last 3 months
);

const highs = candles.map((c) => c.high);
const lows = candles.map((c) => c.low);

const highest = Math.max(...highs);
const lowest = Math.min(...lows);

console.log(`3-month high: ${highest}, low: ${lowest}`);
```

### Detect Trend

```typescript
const candles = await apiService.fetchHistoricalCandles(
  accessToken,
  "NSE_EQ|INE467B01029",
);

const recent = candles.slice(-5);
const closes = recent.map((c) => c.close);

const isUptrend = closes[4] > closes[0];
const trend = isUptrend ? "UP" : "DOWN";

console.log(`Recent trend: ${trend}`);
```

---

## Troubleshooting

### "Token expired or invalid"

```typescript
// Solution: Get new token and update
const newToken = "eyJ..."; // New token from Upstox
await apiService.testUpstoxAuthentication(newToken);
// Store in context/localStorage
```

### "Access forbidden"

```typescript
// May need different API key or permissions
// Check Upstox app settings
// Try regenerating API key
```

### "Too many requests"

```typescript
// Add delay between requests
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

for (const key of instrumentKeys) {
  await apiService.fetchHistoricalCandles(token, key);
  await delay(500); // 500ms delay between requests
}
```

### Network timeout

```typescript
// Use abort controller for timeout
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 5000);

try {
  const candles = await apiService.fetchHistoricalCandles(token, key);
} catch (e) {
  if (e.name === "AbortError") {
    console.error("Request timeout");
  }
} finally {
  clearTimeout(timeoutId);
}
```

---

## Performance Tips

### Cache Data Locally

```typescript
const [cache, setCache] = useState<Record<string, Candle[]>>({});

const fetchWithCache = async (key: string) => {
  if (cache[key]) return cache[key];

  const data = await apiService.fetchHistoricalCandles(token, key);
  setCache((prev) => ({ ...prev, [key]: data }));
  return data;
};
```

### Batch Multiple Stocks

```typescript
const keys = ["NSE_EQ|INE002A01018", "NSE_EQ|INE467B01029"];

// Parallel fetching is faster than sequential
const results = await Promise.all(
  keys.map((k) => apiService.fetchHistoricalCandles(token, k)),
);
```

### Debounce Requests

```typescript
let timeoutId: NodeJS.Timeout;

const debouncedFetch = (key: string) => {
  clearTimeout(timeoutId);
  timeoutId = setTimeout(() => {
    apiService.fetchHistoricalCandles(token, key);
  }, 300);
};
```

---

## Need Help?

1. **Check console logs** - Detailed error messages printed
2. **Verify token format** - Should start with "eyJ"
3. **Test authentication** - Use `testUpstoxAuthentication()`
4. **Check internet** - Must be connected to reach Upstox API
5. **Review instrument keys** - Must match exact NSE_EQ|ISIN format

For more details, see:

- `UPSTOX_INTEGRATION_GUIDE.md` - Comprehensive guide
- `IMPLEMENTATION_SUMMARY.md` - What was changed
