# Upstox Historical Data Integration Guide

This document explains how to use the enhanced Upstox historical data fetching in your React trading dashboard.

## Overview

The integration includes:

- **Robust API Service**: Enhanced `apiService.ts` with comprehensive historical data fetching
- **Market Data Service**: Updated `marketDataService.ts` for seamless data retrieval
- **Error Handling**: Comprehensive error handling with user-friendly messages
- **Authentication Testing**: Token validation before data fetching
- **Fallback Mechanism**: Automatic fallback to mock data if live data unavailable

## Key Components

### 1. API Service (`frontend/src/services/apiService.ts`)

#### New Function: `fetchHistoricalCandles()`

```typescript
async fetchHistoricalCandles(
  accessToken: string,
  instrumentKey: string,
  unit?: string,           // 'days', 'weeks', 'months', etc.
  interval?: string,       // '1', '2', etc.
  toDate?: string,        // YYYY-MM-DD format
  fromDate?: string       // YYYY-MM-DD format
): Promise<HistoricalCandle[]>
```

**Parameters:**

- `accessToken`: Your Upstox Bearer token
- `instrumentKey`: Stock identifier (e.g., "NSE_EQ|INE002A01018" for TCS)
- `unit`: Time period unit (default: 'days')
- `interval`: Period interval (default: '1')
- `toDate`: End date in YYYY-MM-DD format (default: today)
- `fromDate`: Start date in YYYY-MM-DD format (default: 30 days ago)

**Returns:** Array of normalized candle objects with OHLCV data

**Features:**

- Tries backend proxy first for better performance
- Falls back to direct Upstox API call
- Handles 401, 403, 404 errors with helpful messages
- Normalizes data format automatically

#### New Function: `testUpstoxAuthentication()`

```typescript
async testUpstoxAuthentication(accessToken: string): Promise<boolean>
```

Tests if your Upstox access token is valid by trying multiple endpoints.

### 2. Historical Data Flow

```python
# From your Python script, this is now implemented in TypeScript:

1. Validate access token
2. Calculate date range (defaults to last 30 days)
3. Call Upstox API V3 endpoint:
   GET /historical-candle/{instrument_key}/{unit}/{interval}/{to_date}/{from_date}
4. Handle response:
   - Success: Return normalized candles
   - Auth Error: Inform user token is invalid/expired
   - Network Error: Fall back to mock data
5. Store in TradingContext for chart rendering
```

## Usage Example

### In React Component:

```typescript
import { apiService } from "../services/apiService";

// Fetch last 90 days of TCS daily candles
const candles = await apiService.fetchHistoricalCandles(
  accessToken,
  "NSE_EQ|INE467B01029", // TCS instrument key
  "days",
  "1",
  "2024-06-21", // to date
  "2024-03-23", // from date (90 days back)
);

// Use candles data for charting
console.log(`Fetched ${candles.length} candles`);
candles.forEach((candle) => {
  console.log(
    `${candle.timestamp}: O=${candle.open} H=${candle.high} L=${candle.low} C=${candle.close}`,
  );
});
```

### In TradingChart Component:

The chart automatically fetches historical data when you:

1. Select a stock from the dropdown
2. Set your Upstox access token in the app
3. Change the timeframe selector (1D, 5D, 1M, 3M, 6M, 1Y)

### Supported Stocks & Instrument Keys:

```typescript
const STOCK_DATABASE = {
  RELIANCE: { key: "NSE_EQ|INE002A01018" },
  TCS: { key: "NSE_EQ|INE467B01029" },
  INFY: { key: "NSE_EQ|INE009A01021" },
  HDFCBANK: { key: "NSE_EQ|INE040A01034" },
  ICICIBANK: { key: "NSE_EQ|INE090A01021" },
  // ... and more
};
```

## Error Handling

The integration provides descriptive error messages:

```
✗ Authentication failed: Access token may be invalid or expired
✗ Access forbidden: Check your permissions
✗ Endpoint not found: Check the instrument key format
✗ Connection Error: Unable to connect to Upstox API
✗ Historical data fetch failed: [specific error]
```

When live data fails, the chart automatically falls back to mock data generated locally.

## Data Format

### HistoricalCandle Format:

```typescript
{
  timestamp: "2024-06-21T15:30:00Z",
  open: 3250.50,
  high: 3260.25,
  low: 3245.00,
  close: 3255.75,
  volume: 2500000,
  openInterest?: 1500000  // optional
}
```

### Local Candle Format (used in chart):

```typescript
{
  time: "2024-06-21",
  open: 3250.50,
  high: 3260.25,
  low: 3245.00,
  close: 3255.75,
  volume: 2500000
}
```

## Comparison: Python vs TypeScript Implementation

| Feature           | Python Script     | React Integration                  |
| ----------------- | ----------------- | ---------------------------------- |
| Token validation  | Manual check      | `testUpstoxAuthentication()`       |
| Date range        | Hardcoded 30 days | Configurable (defaults to 30 days) |
| Error handling    | Print statements  | Console + UI feedback              |
| Fallback          | None              | Mock data generation               |
| Backend support   | N/A               | Proxy + direct API                 |
| Real-time updates | WebSocket planned | WebSocket + HTTP fallback          |

## Advanced Usage

### Custom Date Ranges:

```typescript
// Fetch last 90 days
const ninetyDays = await apiService.fetchHistoricalCandles(
  token,
  "NSE_EQ|INE002A01018",
  "days",
  "1",
  // Uses default 30-day range; for 90 days, pass:
  // '2024-06-21',
  // '2024-03-23'
);

// Fetch weekly candles for last 2 years
const weeklyData = await apiService.fetchHistoricalCandles(
  token,
  "NSE_EQ|INE002A01018",
  "weeks",
  "1",
  "2024-06-21",
  "2022-06-21",
);

// Fetch hourly candles for last 5 days
const hourlyData = await apiService.fetchHistoricalCandles(
  token,
  "NSE_EQ|INE002A01018",
  "hours",
  "1",
  "2024-06-21",
  "2024-06-16",
);
```

### Batch Fetch Multiple Stocks:

```typescript
const stocks = ["NSE_EQ|INE002A01018", "NSE_EQ|INE467B01029"];
const allCandles = await Promise.all(
  stocks.map((key) => apiService.fetchHistoricalCandles(token, key)),
);
```

## Troubleshooting

### "Access token may be invalid or expired"

- Generate a new token from Upstox app
- Check token format (should start with "eyJ")
- Verify token hasn't expired

### "Endpoint not found"

- Verify instrument key format: `NSE_EQ|ISIN_CODE`
- Check stock database for correct key
- Confirm API version (V3 is recommended)

### "Connection Error"

- Check internet connection
- Verify Upstox API is accessible
- Check firewall/proxy settings

### Chart shows mock data instead of live data

- This is expected fallback behavior
- Verify access token is set correctly
- Check console for detailed error messages

## Integration with Trading Rules

The historical data integrates with your rule engine:

1. Chart fetches 30-90 days of candles
2. Data stored in TradingContext
3. Technical indicators calculated from candles
4. Rule engine analyzes patterns
5. Signals displayed on chart with confidence scores

## Performance Tips

- **Batch requests**: Fetch multiple stocks simultaneously
- **Date ranges**: Shorter ranges load faster
- **Caching**: Data persists during session
- **Fallback**: Mock data loads instantly if API fails
- **Timeframe filtering**: Chart filters data client-side for performance

## Next Steps

1. **Update Token**: Set your Upstox access token in the app settings
2. **Test Connection**: Use "Test Authentication" button
3. **View Charts**: Select stocks to see real-time historical data
4. **Analyze**: Rules engine automatically analyzes and provides signals
5. **Trade**: Place orders using the integrated order form

## API Endpoints Used

```
POST /api/analyze                    - Rule engine analysis
GET /api/upstox-historical           - Backend proxy for historical data
GET /api/upstox-quotes               - Backend proxy for quotes
GET /api/positions                   - Fetch holdings

UPSTOX V3 API:
GET /historical-candle/:instrument_key/:unit/:interval/:to_date/:from_date
```

## Security Notes

- Access tokens are stored in `localStorage` (update to secure storage for production)
- Tokens are passed via Authorization header with Bearer scheme
- Never commit tokens to version control
- Rotate tokens periodically through Upstox app
