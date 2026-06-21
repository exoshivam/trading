# API Reference - Complete Function Documentation

## Overview

Complete function signatures and usage examples for the Upstox historical data integration.

---

## Core API Functions

### 1. `fetchHistoricalCandles()`

**Purpose**: Fetch historical candlestick data from Upstox API

**Signature**:

```typescript
async fetchHistoricalCandles(
  accessToken: string,
  instrumentKey: string,
  unit?: string,
  interval?: string,
  toDate?: string,
  fromDate?: string
): Promise<HistoricalCandle[]>
```

**Parameters**:

| Param           | Type   | Required | Default     | Description                                    |
| --------------- | ------ | -------- | ----------- | ---------------------------------------------- |
| `accessToken`   | string | Yes      | -           | Upstox Bearer token (eyJ...)                   |
| `instrumentKey` | string | Yes      | -           | Stock ID (NSE_EQ\|ISIN_CODE)                   |
| `unit`          | string | No       | 'days'      | Time unit: days, weeks, months, hours, minutes |
| `interval`      | string | No       | '1'         | Interval: 1, 2, 5, 10, etc.                    |
| `toDate`        | string | No       | Today       | End date (YYYY-MM-DD format)                   |
| `fromDate`      | string | No       | 30 days ago | Start date (YYYY-MM-DD format)                 |

**Returns**: `Promise<HistoricalCandle[]>`

**Example**:

```typescript
const candles = await apiService.fetchHistoricalCandles(
  "eyJ0eXAiOiJKV1Q...",
  "NSE_EQ|INE467B01029",
  "days",
  "1",
  "2024-06-21",
  "2024-03-23",
);

console.log(`Fetched ${candles.length} candles`);
candles.forEach((c) => {
  console.log(
    `${c.timestamp}: O=${c.open} H=${c.high} L=${c.low} C=${c.close}`,
  );
});
```

**Error Handling**:

```typescript
try {
  const candles = await apiService.fetchHistoricalCandles(token, key);
} catch (error) {
  if (error.message.includes("invalid")) {
    // 401: Invalid token
  } else if (error.message.includes("forbidden")) {
    // 403: No permission
  } else if (error.message.includes("not found")) {
    // 404: Wrong instrument key
  }
}
```

---

### 2. `testUpstoxAuthentication()`

**Purpose**: Validate Upstox access token by testing multiple endpoints

**Signature**:

```typescript
async testUpstoxAuthentication(
  accessToken: string
): Promise<boolean>
```

**Parameters**:

| Param         | Type   | Required | Description         |
| ------------- | ------ | -------- | ------------------- |
| `accessToken` | string | Yes      | Upstox Bearer token |

**Returns**: `Promise<boolean>` - true if token is valid, false otherwise

**Example**:

```typescript
const isValid = await apiService.testUpstoxAuthentication(token);

if (isValid) {
  console.log("✓ Token is valid");
  // Proceed with data fetching
} else {
  console.log("✗ Token is invalid or expired");
  // Prompt user to renew token
}
```

**Tested Endpoints**:

1. `/api/v3/profile`
2. `/api/v3/user/profile`
3. `/api/v3/market/instruments`

---

### 3. `normalizeCandles()`

**Purpose**: Convert Upstox API candle format to local format

**Signature**:

```typescript
normalizeCandles(
  rawCandles: any[]
): HistoricalCandle[]
```

**Parameters**:

| Param        | Type  | Required | Description                      |
| ------------ | ----- | -------- | -------------------------------- |
| `rawCandles` | any[] | Yes      | Array of candles from Upstox API |

**Returns**: `HistoricalCandle[]` - Normalized candle objects

**Input Format** (Upstox API):

```typescript
[
  [timestamp, open, high, low, close, volume, openInterest],
  [timestamp, open, high, low, close, volume, openInterest],
  // ...
];
```

**Output Format**:

```typescript
[
  {
    timestamp: "2024-06-21T15:30:00Z",
    open: 3250.5,
    high: 3260.25,
    low: 3245.0,
    close: 3255.75,
    volume: 2500000,
    openInterest: 1500000,
  },
  // ...
];
```

**Example**:

```typescript
const raw = await fetch(...).then(r => r.json());
const normalized = apiService.normalizeCandles(raw.data.candles);
```

---

## Supporting Functions

### Market Data Service Integration

#### `fetchUpstoxHistoricalData()`

**Location**: `services/marketDataService.ts`

**Purpose**: High-level wrapper for historical data fetching with fallback

**Signature**:

```typescript
async fetchUpstoxHistoricalData(
  accessToken: string,
  instrumentKey: string
): Promise<Candle[]>
```

**Parameters**:

| Param           | Type   | Required | Description  |
| --------------- | ------ | -------- | ------------ |
| `accessToken`   | string | Yes      | Upstox token |
| `instrumentKey` | string | Yes      | Stock ID     |

**Returns**: `Promise<Candle[]>` - Local format candles

**Features**:

- Token validation
- Try backend proxy first
- Fall back to direct API
- Generate mock data on failure
- Default 90-day range

**Example**:

```typescript
try {
  const candles = await marketDataService.fetchUpstoxHistoricalData(
    token,
    "NSE_EQ|INE467B01029",
  );
  // Use candles for chart
} catch (error) {
  console.error("Failed to fetch:", error);
}
```

---

## Type Definitions

### `HistoricalCandle`

**Definition**:

```typescript
interface HistoricalCandle {
  timestamp: string; // ISO 8601 format: 2024-06-21T15:30:00Z
  open: number; // Opening price
  high: number; // Highest price in period
  low: number; // Lowest price in period
  close: number; // Closing price
  volume: number; // Trading volume
  openInterest?: number; // Optional: Open interest
}
```

### `Candle` (Local Format)

**Definition**:

```typescript
interface Candle {
  time: string; // Date: 2024-06-21
  open: number; // Opening price
  high: number; // Highest price
  low: number; // Lowest price
  close: number; // Closing price
  volume: number; // Trading volume
}
```

### `HistoricalDataResponse`

**Definition**:

```typescript
interface HistoricalDataResponse {
  status: string; // 'success' or 'error'
  data?: {
    candles: HistoricalCandle[];
  };
  error?: string; // Error message if status is 'error'
}
```

---

## Stock Database Reference

### Supported Stocks

```typescript
STOCK_DATABASE = {
  RELIANCE: {
    name: "Reliance Industries Ltd.",
    basePrice: 2450.0,
    key: "NSE_EQ|INE002A01018",
  },
  TCS: {
    name: "Tata Consultancy Services Ltd.",
    basePrice: 3250.0,
    key: "NSE_EQ|INE467B01029",
  },
  INFY: {
    name: "Infosys Ltd.",
    basePrice: 1380.0,
    key: "NSE_EQ|INE009A01021",
  },
  HDFCBANK: {
    name: "HDFC Bank Ltd.",
    basePrice: 1650.0,
    key: "NSE_EQ|INE040A01034",
  },
  ICICIBANK: {
    name: "ICICI Bank Ltd.",
    basePrice: 950.0,
    key: "NSE_EQ|INE090A01021",
  },
  TATAMOTORS: {
    name: "Tata Motors Ltd.",
    basePrice: 620.0,
    key: "NSE_EQ|INE155A01022",
  },
  SBIN: {
    name: "State Bank of India",
    basePrice: 580.0,
    key: "NSE_EQ|INE062A01020",
  },
  ITC: {
    name: "ITC Ltd.",
    basePrice: 440.0,
    key: "NSE_EQ|INE154A01025",
  },
  LT: {
    name: "Larsen & Toubro Ltd.",
    basePrice: 2650.0,
    key: "NSE_EQ|INE018A01030",
  },
  BHARTIARTL: {
    name: "Bharti Airtel Ltd.",
    basePrice: 870.0,
    key: "NSE_EQ|INE397D01024",
  },
  AXISBANK: {
    name: "Axis Bank Ltd.",
    basePrice: 980.0,
    key: "NSE_EQ|INE238A01034",
  },
  KOTAKBANK: {
    name: "Kotak Mahindra Bank Ltd.",
    basePrice: 1850.0,
    key: "NSE_EQ|INE237A01028",
  },
  WIPRO: {
    name: "Wipro Ltd.",
    basePrice: 410.0,
    key: "NSE_EQ|INE075A01022",
  },
  ASIANPAINT: {
    name: "Asian Paints Ltd.",
    basePrice: 3150.0,
    key: "NSE_EQ|INE021A01026",
  },
  MARUTI: {
    name: "Maruti Suzuki India Ltd.",
    basePrice: 9500.0,
    key: "NSE_EQ|INE585B01010",
  },
  TATASTEEL: {
    name: "Tata Steel Ltd.",
    basePrice: 120.0,
    key: "NSE_EQ|INE081A01020",
  },
  HINDUNILVR: {
    name: "Hindustan Unilever Ltd.",
    basePrice: 2550.0,
    key: "NSE_EQ|INE030A01027",
  },
  BAJFINANCE: {
    name: "Bajaj Finance Ltd.",
    basePrice: 7100.0,
    key: "NSE_EQ|INE296A01024",
  },
  "M&M": {
    name: "Mahindra & Mahindra Ltd.",
    basePrice: 1550.0,
    key: "NSE_EQ|INE101A01026",
  },
  SUNPHARMA: {
    name: "Sun Pharmaceutical Industries Ltd.",
    basePrice: 1100.0,
    key: "NSE_EQ|INE044A01045",
  },
};
```

### Helper Function: `getUpstoxKey()`

**Signature**:

```typescript
getUpstoxKey(symbol: string): string
```

**Purpose**: Get instrument key from symbol

**Example**:

```typescript
const key = getUpstoxKey("TCS"); // Returns: 'NSE_EQ|INE467B01029'
```

---

## Time Unit Reference

### Supported Units

| Unit    | Values             | Example               |
| ------- | ------------------ | --------------------- |
| days    | 1, 2, 5, 7, 10, 30 | 1 day candlesticks    |
| weeks   | 1, 2, 4, 13        | 1 week candlesticks   |
| months  | 1, 3, 6, 12        | 1 month candlesticks  |
| hours   | 1, 2, 4, 6         | 1 hour candlesticks   |
| minutes | 1, 5, 15, 30, 60   | 1 minute candlesticks |

### Usage Examples

```typescript
// Daily candles
await apiService.fetchHistoricalCandles(token, key, "days", "1");

// Weekly candles
await apiService.fetchHistoricalCandles(token, key, "weeks", "1");

// 15-minute candles
await apiService.fetchHistoricalCandles(token, key, "minutes", "15");

// 4-hourly candles
await apiService.fetchHistoricalCandles(token, key, "hours", "4");
```

---

## Date Format Reference

### Supported Format: YYYY-MM-DD

```typescript
"2024-06-21"; // Valid: June 21, 2024
"2024-1-5"; // Invalid: Leading zeros required

// Correct examples:
"2024-01-01"; // January 1, 2024
"2024-12-31"; // December 31, 2024
"2023-06-15"; // June 15, 2023
```

### Date Range Limits

```typescript
// Maximum 10 years back (market limitation)
const maxDaysBack = 10 * 365;

// Typical use:
const to = "2024-06-21"; // Today
const from = "2024-03-23"; // 90 days ago
```

---

## Error Codes & Messages

### HTTP Status Codes

| Code | Message             | Meaning              | Solution                          |
| ---- | ------------------- | -------------------- | --------------------------------- |
| 200  | OK                  | Success              | Data returned                     |
| 400  | Bad Request         | Invalid parameters   | Check date format, unit, interval |
| 401  | Unauthorized        | Invalid token        | Update token                      |
| 403  | Forbidden           | No permission        | Check API permissions             |
| 404  | Not Found           | Instrument not found | Verify instrument key             |
| 429  | Rate Limited        | Too many requests    | Add delay between requests        |
| 500  | Server Error        | Upstox API error     | Retry later                       |
| 503  | Service Unavailable | API down             | Retry later                       |

### Error Message Examples

```typescript
// 401 Error
"Authentication failed: Access token may be invalid or expired";

// 403 Error
"Access forbidden. Check your permissions";

// 404 Error
"Endpoint not found. Check the instrument key format";

// Connection Error
"Connection Error: Unable to connect to Upstox API";

// Fallback
"Historical data fetch failed: [specific error]";
```

---

## Usage Patterns

### Pattern 1: Simple Fetch

```typescript
const candles = await apiService.fetchHistoricalCandles(
  token,
  "NSE_EQ|INE467B01029",
);
```

### Pattern 2: With Error Handling

```typescript
try {
  const candles = await apiService.fetchHistoricalCandles(
    token,
    "NSE_EQ|INE467B01029",
  );
  setChartData(candles);
} catch (error) {
  setError(error.message);
}
```

### Pattern 3: With Loading State

```typescript
setLoading(true);
try {
  const candles = await apiService.fetchHistoricalCandles(token, key);
  setChartData(candles);
} catch (error) {
  setError(error.message);
} finally {
  setLoading(false);
}
```

### Pattern 4: Multiple Stocks

```typescript
const keys = [
  "NSE_EQ|INE002A01018", // RELIANCE
  "NSE_EQ|INE467B01029", // TCS
  "NSE_EQ|INE009A01021", // INFY
];

const results = await Promise.all(
  keys.map((k) => apiService.fetchHistoricalCandles(token, k)),
);
```

### Pattern 5: With Caching

```typescript
const cache = {};

const fetchWithCache = async (key) => {
  if (cache[key]) return cache[key];
  const data = await apiService.fetchHistoricalCandles(token, key);
  cache[key] = data;
  return data;
};
```

---

## Performance Considerations

### Request Time

- **Proxy (backend)**: 100-300ms (faster, recommended)
- **Direct API**: 500-1500ms (slower, fallback)
- **Mock Data**: < 10ms (instant)

### Data Size

```typescript
// 90 days of daily data ≈ 60-65 candles
// 1 year of daily data ≈ 250 candles
// Each candle ≈ 1KB JSON
```

### Optimization Tips

```typescript
// Use specific date ranges
await apiService.fetchHistoricalCandles(
  token,
  key,
  "days",
  "1",
  "2024-06-21",
  "2024-05-22", // 1 month instead of 90 days
);

// Add delays for batch requests
for (const key of keys) {
  await apiService.fetchHistoricalCandles(token, key);
  await new Promise((r) => setTimeout(r, 500));
}

// Cache results
const cache = new Map();
```

---

## Debugging

### Console Logs

```typescript
// Success
✓ Successfully fetched 90 candles from Upstox

// Info
📊 Fetching via backend proxy
🔄 Fetching Upstox historical data for NSE_EQ|INE467B01029

// Warnings
⚠ Could not verify authentication status
❌ Failed to fetch historical data
📈 Falling back to mock data for TCS

// Errors
✗ Authentication failed: Token invalid
✗ HTTP Error: 404
✗ Error: [specific error message]
```

### Debug Mode

```typescript
// Enable verbose logging
console.log = ((original) => {
  return (...args) => {
    if (args[0]?.includes("✓") || args[0]?.includes("✗")) {
      original.apply(console, args);
    }
  };
})(console.log);
```

---

## Token Management

### Token Requirements

- Format: JWT token starting with `eyJ`
- Length: > 500 characters typically
- Validity: 24 hours typically (depends on Upstox)
- Storage: localStorage (update to secure storage for production)

### Token Validation

```typescript
const isValidToken = (token) => {
  return (
    token &&
    token.length > 50 &&
    token.startsWith("eyJ") &&
    !token.includes("Enter your")
  );
};
```

### Token Renewal

```typescript
const renewToken = async () => {
  // 1. User generates new token in Upstox app
  // 2. User pastes in app settings
  // 3. App stores in localStorage
  // 4. Subsequent API calls use new token
};
```

---

## Quick Reference Table

| Task               | Function                     | Example                                               |
| ------------------ | ---------------------------- | ----------------------------------------------------- |
| Fetch candles      | `fetchHistoricalCandles()`   | See section 1                                         |
| Verify token       | `testUpstoxAuthentication()` | See section 2                                         |
| Normalize data     | `normalizeCandles()`         | See section 3                                         |
| Get instrument key | `getUpstoxKey()`             | `getUpstoxKey('TCS')`                                 |
| Get stock info     | `getStockInfo()`             | `marketDataService.getStockInfo('TCS')`               |
| Generate mock data | `generateHistoricalData()`   | `marketDataService.generateHistoricalData('TCS', 90)` |

---

## Integration Checklist

- [ ] Import `apiService` from `'../services/apiService'`
- [ ] Get access token from Upstox app
- [ ] Choose instrument key from STOCK_DATABASE
- [ ] Call `fetchHistoricalCandles(token, key)`
- [ ] Handle response data or catch errors
- [ ] Display data in chart component
- [ ] Test with multiple stocks
- [ ] Verify error handling

---

Done! Ready to use Upstox historical data in your React app.
