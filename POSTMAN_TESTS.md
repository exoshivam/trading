# Position Doctor API - Postman Test Guide

## Overview

This guide provides all the endpoints and example requests for testing the Position Doctor Rule Engine via Postman.

---

## 1. **Health Check**

### Endpoint

```
GET http://localhost:5000/health
```

### Description

Check if the API is running and healthy.

### Response

```json
{
  "status": "healthy",
  "timestamp": "2026-06-20T10:30:00.123456",
  "service": "Position Doctor - Rule Engine"
}
```

---

## 2. **Get Rules Documentation**

### Endpoint

```
GET http://localhost:5000/rules
```

### Description

View all available rules, conditions, and how they work.

### Response

```json
{
    "rules": [
        {
            "id": 1,
            "name": "Triple BUY Confluence",
            "conditions": {
                "ma_trend": "MA5 > MA14 > MA20 (bullish)",
                "rsi": "RSI between 50-65 (optimal, not overbought)",
                "volume": "Volume > 1.2x average (confirmed)",
                "price": "Price > MA20 (above baseline)"
            },
            "signal": "STRONG BUY",
            "confidence": "HIGH",
            "reasoning": "All systems green — trend, momentum and volume aligned"
        },
        ...
    ],
    "indicators_used": {
        "ma5": "5-day moving average",
        "ma14": "14-day moving average",
        "ma20": "20-day moving average",
        "rsi": "Relative Strength Index (14-period)",
        "volume": "Current day volume vs average"
    }
}
```

---

## 3. **Analyze Stock Position** (Main Endpoint)

### Endpoint

```
POST http://localhost:5000/analyze
```

### Headers

```
Content-Type: application/json
```

### Request Body (Example - RELIANCE.BSE)

```json
{
  "symbol": "RELIANCE.BSE"
}
```

### Alternative Symbols to Test

- `"symbol": "TCS.BSE"` (Tata Consultancy Services)
- `"symbol": "INFY.BSE"` (Infosys)
- `"symbol": "HDFC.BSE"` (HDFC Bank)
- `"symbol": "MARUTI.BSE"` (Maruti Suzuki)

### Response (Example - STRONG BUY Signal)

```json
{
  "symbol": "RELIANCE.BSE",
  "final_signal": "STRONG BUY",
  "confidence": "HIGH",
  "overall_reasoning": "All systems green — Trend bullish (MA5: 1337.40 > MA14: 1308.86 > MA20: 1307.25), RSI optimal (55.3), Volume confirmed (1.05x avg)",
  "health_score": 85.0,
  "indicators": {
    "ma5": 1337.4,
    "ma14": 1308.86,
    "ma20": 1307.25,
    "rsi": 55.3,
    "current_price": 1309.35,
    "volume": 1053238,
    "volume_ratio": 1.05,
    "trend": "bullish"
  },
  "triggered_rules": [
    {
      "rule_name": "Rule 1: Triple BUY Confluence",
      "passed": true,
      "signal": "STRONG BUY",
      "confidence": "HIGH",
      "reasoning": "All systems green — Trend bullish..."
    },
    {
      "rule_name": "Rule 2: Triple SELL Confluence",
      "passed": false,
      "signal": "STRONG SELL",
      "confidence": "HIGH",
      "reasoning": "Failed conditions..."
    },
    {
      "rule_name": "Rule 3: Conflicted Signal (HOLD)",
      "passed": false,
      "signal": "HOLD",
      "confidence": "MEDIUM",
      "reasoning": "No conflicted signals detected"
    }
  ],
  "timestamp": "2026-06-20T10:45:32.456789",
  "api_data": {
    "current_price": 1309.35,
    "volume": 1053238,
    "avg_volume": 1000000,
    "volume_ratio": 1.05,
    "latest_trading_day": "2026-06-19",
    "previous_close": "1327.7500",
    "change": "-18.4000",
    "change_percent": "-1.3858%"
  }
}
```

---

## 4. **Demo Endpoint** (For Testing Without Data)

### Endpoint

```
GET http://localhost:5000/demo
```

### Description

Quick demo endpoint that uses pre-loaded RELIANCE data. No request body needed.

### Response

Same as `/analyze` endpoint above with sample data.

---

## Postman Collection Setup

### Step-by-Step Setup in Postman

1. **Create a New Collection**
   - Name: "Position Doctor API"

2. **Add Environment Variable**
   - Create a new environment
   - Add variable: `base_url` = `http://localhost:5000`

3. **Add Requests**

#### Request 1: Health Check

- **Name:** Health Check
- **Method:** GET
- **URL:** `{{base_url}}/health`
- **Send & View Response**

#### Request 2: Get Rules

- **Name:** Get Rules
- **Method:** GET
- **URL:** `{{base_url}}/rules`
- **Send & View Response**

#### Request 3: Demo Analysis

- **Name:** Demo Analysis
- **Method:** GET
- **URL:** `{{base_url}}/demo`
- **Send & View Response**

#### Request 4: Analyze Stock - Real Data

- **Name:** Analyze Stock - RELIANCE
- **Method:** POST
- **URL:** `{{base_url}}/analyze`
- **Headers:**
  - `Content-Type: application/json`
- **Body (raw JSON):**

```json
{
  "symbol": "RELIANCE.BSE"
}
```

- **Expected:** STRONG BUY/SELL/HOLD depending on current market data

#### Request 5: Analyze Stock - TCS

- **Name:** Analyze Stock - TCS
- **Method:** POST
- **URL:** `{{base_url}}/analyze`
- **Headers:**
  - `Content-Type: application/json`
- **Body (raw JSON):**

```json
{
  "symbol": "TCS.BSE"
}
```

#### Request 6: Analyze Stock - INFY

- **Name:** Analyze Stock - INFY
- **Method:** POST
- **URL:** `{{base_url}}/analyze`
- **Headers:**
  - `Content-Type: application/json`
- **Body (raw JSON):**

```json
{
  "symbol": "INFY.BSE"
}
```

#### Request 7: Test Invalid Symbol

- **Name:** Analyze Stock - Invalid
- **Method:** POST
- **URL:** `{{base_url}}/analyze`
- **Headers:**
  - `Content-Type: application/json`
- **Body (raw JSON):**

```json
{
  "symbol": "INVALID.BSE"
}
```

- **Expected:** 400 Bad Request with error message

---

## Testing Scenarios

### Scenario 1: Real-Time Analysis

**What It Does:**

- Fetches real data from Alpha Vantage API
- Calculates current MAs, RSI, volume ratios
- Applies all 3 rules to generate signal

**Test Request:** Use "Analyze Stock - RELIANCE" request

**How to Verify:**

- Check the signal matches current market conditions
- Review health_score (should match signal strength)
- Verify indicators look reasonable for the stock
- Check timestamp is recent

### Scenario 2: Different Stock Symbols

**Test these BSE stocks:**

1. TCS.BSE (IT sector)
2. INFY.BSE (IT sector)
3. HDFC.BSE (Banking)
4. MARUTI.BSE (Automotive)

**Expected:**

- Each stock should generate appropriate signals based on its trend
- Signals should differ across sectors/stocks

### Scenario 3: Error Handling

**Test with invalid symbol:**

```json
{
  "symbol": "NONEXISTENT.BSE"
}
```

**Expected:** 400 Bad Request with error details

### Scenario 4: Demo Endpoint

**Request:** `GET /demo`

**Expected:**

- Real RELIANCE.BSE data fetched automatically
- Complete analysis with all indicators
- Useful for quick validation without Postman

---

## Error Handling Tests

### Test 1: Missing Symbol

```json
{}
```

**Expected:** 400 Bad Request - "Expected symbol in request body"

### Test 2: Empty Symbol

```json
{
  "symbol": ""
}
```

**Expected:** 400 Bad Request - "Symbol cannot be empty"

### Test 3: Invalid Symbol Format

```json
{
  "symbol": "NONEXISTENT.BSE"
}
```

**Expected:** 400 Bad Request - "Failed to fetch data: No data available"

### Test 4: Network Error Simulation

- Temporarily disable internet
- Send any request
  **Expected:** 500 Server Error with network error details

### Test 5: Insufficient Data

- For newly listed stocks with < 20 days of data
  **Expected:** 400 Bad Request - "Insufficient historical data"

---

## API Response Status Codes

| Status | Meaning      | Example                                  |
| ------ | ------------ | ---------------------------------------- |
| 200    | Success      | Analysis completed successfully          |
| 400    | Bad Request  | Invalid symbol, missing data, API errors |
| 404    | Not Found    | Symbol not available in Alpha Vantage    |
| 500    | Server Error | Data fetcher initialization failed       |

---

## Rate Limiting

**Alpha Vantage Free Tier:**

- 5 API calls per minute
- 500 calls per day

**To Handle Rate Limits:**

- Implement exponential backoff (already built-in with caching)
- Cache results for 5 minutes
- Use demo endpoint for testing (no API calls needed)

---

## Performance Notes

- Each request should complete in < 100ms
- Rule engine calculates 3 rules sequentially
- No external API calls in this version
- Memory usage: ~5-10MB per request

---

## Next Steps (Part 2)

Once Part 1 is validated:

1. **Real Data Integration** - Connect to Alpha Vantage / Yahoo Finance API
2. **Database** - Store historical prices for accurate MA/RSI calculation
3. **LLM Integration** - Add GPT-based explanations
4. **Persistence** - Save analysis results and alerts
5. **WebSocket** - Real-time streaming alerts
