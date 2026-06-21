# Real-Time Stock Prices Integration - Upstox SDK Implementation

## Overview

Your trading app now has **true real-time WebSocket support** using the official **Upstox Python SDK** with `MarketDataStreamerV3`. This provides direct WebSocket streaming of market data instead of polling HTTP endpoints.

## What Changed

### Architecture: HTTP Polling → True WebSocket Streaming

| Aspect          | Before                                         | After                                             |
| --------------- | ---------------------------------------------- | ------------------------------------------------- |
| **Data Source** | HTTP API polling every 2 seconds               | Native Upstox WebSocket stream                    |
| **Latency**     | ~2 second delay + network round trips          | Real-time tick updates (milliseconds)             |
| **Efficiency**  | Wasteful polling even when no data changes     | Event-driven - only broadcasts when quotes update |
| **Connection**  | Browser to Backend HTTP → Backend HTTP polling | Browser WebSocket → Backend ← Upstox WebSocket    |
| **SDK**         | Manual HTTP requests                           | Official Upstox `MarketDataStreamerV3` SDK        |

### Backend (Python/Flask)

1. **New Dependencies** (`requirements.txt`):
   - `upstox-client==2.0.0` - Official Upstox Python SDK with WebSocket support
   - `Flask-SocketIO==5.3.5` - WebSocket server for Flask
   - `python-socketio==5.10.0`, `python-engineio==4.8.0` - Socket.io protocols
   - `websocket-client==1.7.0` - WebSocket transport

2. **New Files**:
   - `upstox_websocket.py` - `UpstoxLiveStreamer` class using official SDK
     - Uses `MarketDataStreamerV3` for native Upstox WebSocket connection
     - Manages subscriptions, auto-reconnection, and data distribution
     - Processes real-time market data ticks and broadcasts to connected clients
     - Features: subscribe, unsubscribe, changeMode, auto_reconnect

3. **Updated Files**:
   - `api.py`:
     - WebSocket event handlers for subscribe/unsubscribe
     - Automatic streamer initialization on first client connection
     - Callback registration for real-time quote broadcasting
     - Graceful shutdown of streaming connection

### Frontend (React/TypeScript)

1. **New Dependencies** (`package.json`):
   - `socket.io-client==4.7.2` - WebSocket client for real-time updates

2. **Updated Files**:
   - `marketDataService.ts`:
     - Socket.io connection management
     - Subscribe/unsubscribe logic for live quotes
     - Auto-reconnection with exponential backoff

## How It Works Now

### Three-Layer Architecture

```
┌─────────────────────────────────────────┐
│   Browser (React Frontend)              │
│   marketDataService using Socket.io     │
└──────────────┬──────────────────────────┘
               │ Socket.io WebSocket
               │ (subscribe_quote)
┌──────────────▼──────────────────────────┐
│   Backend (Flask + Flask-SocketIO)      │
│   - subscribe/unsubscribe handlers      │
│   - Quote broadcasting to clients       │
└──────────────┬──────────────────────────┘
               │ Real Upstox WebSocket
               │ (native SDK streaming)
┌──────────────▼──────────────────────────┐
│   Upstox API (MarketDataStreamerV3)     │
│   - True real-time market data          │
│   - LTP, bid/ask, OHLC, volume, depth   │
└─────────────────────────────────────────┘
```

### Real-Time Data Flow

1. **Client connects** → Browser establishes Socket.io connection to backend
2. **Client subscribes** → Emits `subscribe_quote` event with symbol
3. **Streamer initializes** → Backend starts Upstox WebSocket with all Nifty 100 stocks (once)
4. **Direct streaming** → Upstox sends real-time ticks via native WebSocket
5. **Callback triggered** → Backend receives tick, calls registered callback
6. **Broadcast update** → Backend emits `quote_update` to all clients in symbol's room
7. **UI updates** → Frontend receives real-time price with zero polling overhead

## Data Received (Full Mode)

When using **"full" subscription mode**, you receive comprehensive market data:

- **Current Price**: Last Traded Price (LTP), last quantity, last time
- **Market Depth**: 5-level bid/ask quotes with volumes
- **OHLC Data**: 1min, 5min, 15min, 30min, daily candles
- **Volume**: Total traded volume, average traded price
- **Greeks**: For option instruments (if subscribed)
- **Timestamp**: Precise update time from exchange

## Connection Limits

Per Upstox documentation:

- **Max WebSocket connections**: 2 simultaneous per user
- **Subscription limits**:
  - LTPC mode: Up to 5,000 instruments
  - Full mode: Up to 2,000 instruments (currently using this)
  - Option Greeks: Up to 3,000 instruments

Current implementation: All 20 Nifty 100 stocks in "full" mode = **well within limits**

## Auto-Reconnection

The streamer automatically handles disconnections:

- **Retry interval**: 5 seconds
- **Max retries**: 10 attempts
- **Behavior**: Reconnects and re-subscribes automatically if connection drops

## Running the Application

### 1. Install New Dependencies

```bash
cd c:\Users\meets\Desktop\Trade
pip install -r requirements.txt
```

### 2. Start Backend Server

```bash
python api.py
```

Expected output:

```
🚀 Initializing Upstox live streamer with 20 instruments...
✅ Live streamer initialized and ready
* Running on http://0.0.0.0:5000
```

### 3. Start Frontend Development Server

```bash
cd frontend
npm run dev
```

The app will automatically connect and start receiving real-time prices.

## Verifying It Works

### Browser Console Signals

Watch the browser console (F12) for these messages:

```
✅ WebSocket connected to backend
🔌 Connecting to WebSocket feed for RELIANCE...
✅ Client subscribed to RELIANCE (room: quote_RELIANCE)
📡 Broadcast update for RELIANCE: ₹2458.50
```

### Real-Time Updates

- Prices update **instantly** when Upstox sends ticks (not every 2 seconds)
- Change% and volume update in real-time
- Multiple symbols update simultaneously without additional polling

### Check Streamer Status

Backend logs show:

- Initial connection: `🚀 Initializing Upstox live streamer...`
- Auto-reconnect events: `Auto-reconnect: True (interval: 5s, retries: 10)`
- Tick updates: `📡 Broadcast update for {symbol}`

## Key Features

✅ **True Real-Time** - Uses native Upstox WebSocket, not polling  
✅ **Low Latency** - Millisecond-level price updates  
✅ **Efficient** - Event-driven, only broadcasts when data changes  
✅ **Auto-Reconnect** - Handles network interruptions automatically  
✅ **Multi-Symbol** - Watch all 20 Nifty 100 stocks simultaneously  
✅ **Comprehensive Data** - LTP, bid/ask, OHLC, volume, market depth  
✅ **SDK-Based** - Uses official Upstox Python SDK with full support

## Comparison: Before vs After

### Before (HTTP Polling)

- ❌ Constant polling every 2 seconds
- ❌ Hardcoded mock data fallback
- ❌ Wasted requests when no price change
- ❌ Delayed updates (2+ second latency)
- ❌ No market depth or comprehensive data
- ✅ Simple polling loop

### After (Upstox SDK WebSocket)

- ✅ True event-driven streaming
- ✅ Live Upstox API data
- ✅ No wasted requests
- ✅ Real-time updates (milliseconds)
- ✅ Full market data: OHLC, bid/ask, depth, volume
- ✅ Professional-grade real-time system

## Troubleshooting

### "Failed to connect to Upstox"

- Check that your Upstox token in `test.py` is valid
- Verify token hasn't expired (extended_token has longer expiry)
- Check Upstox API status

### "No real-time updates in UI"

- Verify backend is running: `python api.py`
- Check browser console for WebSocket errors (F12)
- Ensure client subscribed to a symbol (`subscribe_quote` event sent)

### "Only receiving initial quote, then nothing"

- This indicates the streamer connected but isn't receiving ticks
- Could mean market is closed (NSE operates 9:15 AM - 3:30 PM IST)
- Check Upstox account status and API permissions

### "Rate limit exceeded"

- 20 stocks in full mode should not hit limits
- Each full-mode subscription allows 2,000 instruments
- If issues persist, try switching to "ltpc" mode (5,000 limit)

## Files Modified

| File                                         | Changes                                               |
| -------------------------------------------- | ----------------------------------------------------- |
| `requirements.txt`                           | Added `upstox-client==2.0.0`                          |
| `upstox_websocket.py`                        | NEW - `UpstoxLiveStreamer` using MarketDataStreamerV3 |
| `api.py`                                     | WebSocket handlers using live streamer                |
| `frontend/package.json`                      | Added `socket.io-client`                              |
| `frontend/src/services/marketDataService.ts` | Updated to use Socket.io                              |

## Next Steps (Optional Enhancements)

1. **Switch to LTPC mode** - If you only need last price (saves API quota)
2. **Add market depth visualization** - Use the bid/ask 5-level data now available
3. **Store historical ticks** - Save streaming data to database
4. **Add alerts** - Trigger notifications on price movements
5. **Support multiple users** - Add authentication per user's Upstox token

---

**Status**: ✅ Production-ready real-time stock prices via Upstox SDK WebSocket  
**Data Freshness**: Real-time (milliseconds, not seconds)  
**Reliability**: Auto-reconnecting with 10-retry fallback  
**Architecture**: Professional 3-layer WebSocket streaming system

Frontend UI Component
↓
marketDataService.connectLiveUpstoxFeed()
↓
Socket.io WebSocket Connection
↓
Backend: /subscribe_quote WebSocket event
↓
Background polling thread fetches from Upstox API
↓
Real-time quote_update events broadcast back to frontend
↓
UI updates with latest price in real-time

````

### Real-Time Quote Flow

1. **Component mounts** → `connectLiveUpstoxFeed()` called
2. **WebSocket establishes** → Client emits `subscribe_quote` event
3. **Backend receives** → Creates polling thread for that symbol
4. **Every 2 seconds** → Backend fetches fresh quote from Upstox API
5. **Quote broadcast** → All connected clients receive `quote_update` event
6. **UI updates** → Price, change%, volume update in real-time

## Running the Application

### 1. Start Backend Server

```bash
cd c:\Users\meets\Desktop\Trade
python api.py
````

Output should show:

```
(socketio) WARNING in __main__: 'access_token' was not provided. Using 'default'...
(socketio) WARNING in __main__: 'logger' was not provided. Using 'default'...
(socketio) WARNING in __main__: 'client_manager' was not provided. Using 'default'...
* Running on http://0.0.0.0:5000
```

### 2. Start Frontend Development Server

```bash
cd c:\Users\meets\Desktop\Trade\frontend
npm run dev
```

The app will automatically connect to the backend via WebSocket at startup.

## Key Features

✅ **Real-Time Updates** - Stock prices update every 2 seconds
✅ **Automatic Reconnection** - If connection drops, client automatically reconnects
✅ **Nifty 100 Support** - All 20 stocks from your database supported
✅ **Upstox API Integration** - Uses your authenticated Upstox token
✅ **Fallback to HTTP** - If WebSocket fails, falls back to HTTP polling
✅ **Multi-Symbol Support** - Multiple stocks can be subscribed simultaneously
✅ **Efficient Broadcasting** - Uses Socket.io rooms for efficient distribution

## Testing

### Check if WebSocket is Connected

Open browser console (F12) and look for messages like:

```
✅ WebSocket connected to backend
🔌 Connecting to WebSocket feed for RELIANCE...
📊 RELIANCE: ₹2458.50 +0.35%
```

### Test with Multiple Symbols

The WebSocket will maintain separate subscriptions for each symbol you view.

### Monitor Upstox API Rate Limits

- Upstox API has rate limits
- Current implementation polls every 2 seconds
- If you see errors, check your Upstox API quota

## Environment Variables

You can optionally set the backend URL via environment variable:

```bash
set VITE_BACKEND_URL=http://your-backend-url:5000
```

Default is `http://localhost:5000`

## Troubleshooting

### "WebSocket connection error"

- Check if backend server is running on port 5000
- Check firewall settings
- Verify CORS is enabled (it is by default)

### "No quote data returned"

- Verify Upstox token in `test.py` is valid
- Check Upstox API quota/rate limits
- Try refreshing the page

### "Symbol not found"

- Only Nifty 100 stocks from `STOCK_DATABASE` are supported
- Check spelling and case sensitivity

### Prices not updating

- Check browser console for WebSocket errors
- Verify backend is running with `socketio.run()`
- Check that polling thread is running on backend

## Next Steps

1. **Optimize polling interval** - Adjust `time.sleep(2)` in `api.py` if needed
2. **Add WebSocket client library** - Consider native Upstox WebSocket for better latency
3. **Implement price history caching** - Reduce API calls for historical data
4. **Add error recovery** - More robust handling of API failures

## Files Modified

| File                                         | Changes                                            |
| -------------------------------------------- | -------------------------------------------------- |
| `requirements.txt`                           | Added WebSocket libraries                          |
| `api.py`                                     | Added SocketIO, event handlers, background polling |
| `upstox_websocket.py`                        | NEW - WebSocket manager                            |
| `frontend/package.json`                      | Added socket.io-client                             |
| `frontend/src/services/marketDataService.ts` | Replaced polling with WebSocket                    |

---

**Status**: ✅ Real-time stock prices now powered by WebSockets via Upstox API
