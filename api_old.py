"""
Position Doctor API - Historical Data Only
Flask API to expose historical market data and rule engine
Simplified to show historical candles (1 day to 1 year back) from Upstox
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from rule_engine import RuleEngine, Signal
from data_fetcher import create_fetcher
from llm_integration import generate_analysis_narrative
from typing import Dict, Any, Optional
import logging
from datetime import datetime
import os
import atexit

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

rule_engine = RuleEngine()

# Alpha Vantage API Key
# Get from environment variable or use default
API_KEY = os.getenv('ALPHA_VANTAGE_API_KEY', 'RLF89MURGT1GUPN0')
#8EM1S3CHMX9SIKXZ
try:
    data_fetcher = create_fetcher(API_KEY)
    logger.info("Data fetcher initialized with Alpha Vantage API")
except Exception as e:
    logger.error(f"Failed to initialize data fetcher: {str(e)}")
    data_fetcher = None
# Load Upstox access token dynamically from test.py
DEFAULT_UPSTOX_TOKEN = None
try:
    import re
    test_py_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test.py')
    if os.path.exists(test_py_path):
        with open(test_py_path, 'r') as f:
            content = f.read()
            # Match double or single quoted token string dynamically
            match = re.search(r'access_token\s*=\s*(["\'])(.*?)\1', content, re.DOTALL)
            if match:
                token_str = match.group(2)
                if "extended_token" in token_str:
                    ext_match = re.search(r"extended_token':\s*['\"]([^'\"]+)", token_str)
                    if ext_match:
                        DEFAULT_UPSTOX_TOKEN = ext_match.group(1)
                    else:
                        DEFAULT_UPSTOX_TOKEN = token_str.split("',")[0]
                else:
                    DEFAULT_UPSTOX_TOKEN = token_str
                logger.info(f"Dynamically loaded default Upstox token from test.py: {DEFAULT_UPSTOX_TOKEN[:15]}...")
            else:
                logger.warning("access_token assignment not found in test.py")
except Exception as e:
    logger.warning(f"Could not load default Upstox token from test.py: {str(e)}")

UPSTOX_INSTRUMENT_MAP = {
    'RELIANCE': 'NSE_EQ|INE002A01018',
    'TCS': 'NSE_EQ|INE467B01029',
    'INFY': 'NSE_EQ|INE009A01021',
    'HDFCBANK': 'NSE_EQ|INE040A01034',
    'ICICIBANK': 'NSE_EQ|INE090A01021',
    'TATAMOTORS': 'NSE_EQ|INE155A01022',
    'SBIN': 'NSE_EQ|INE062A01020',
    'ITC': 'NSE_EQ|INE154A01025',
    'LT': 'NSE_EQ|INE018A01030',
    'BHARTIARTL': 'NSE_EQ|INE397D01024',
    'AXISBANK': 'NSE_EQ|INE238A01034',
    'KOTAKBANK': 'NSE_EQ|INE237A01028',
    'WIPRO': 'NSE_EQ|INE075A01022',
    'ASIANPAINT': 'NSE_EQ|INE021A01026',
    'MARUTI': 'NSE_EQ|INE585B01010',
    'TATASTEEL': 'NSE_EQ|INE081A01020',
    'HINDUNILVR': 'NSE_EQ|INE030A01027',
    'BAJFINANCE': 'NSE_EQ|INE296A01024',
    'M&M': 'NSE_EQ|INE101A01026',
    'SUNPHARMA': 'NSE_EQ|INE044A01045'
}

# ==================== WebSocket Event Handlers ====================

def _initialize_live_streamer():
    """Initialize live streamer with all Nifty 100 stocks (one-time setup)"""
    global streamer_initialized
    
    with streamer_init_lock:
        if streamer_initialized:
            return
        
        try:
            # Get all instrument keys from UPSTOX_INSTRUMENT_MAP
            instrument_keys = list(UPSTOX_INSTRUMENT_MAP.values())
            
            logger.info(f"🚀 Initializing Upstox live streamer with {len(instrument_keys)} instruments...")
            
            # Connect to Upstox WebSocket with 'full' mode for comprehensive data
            # full mode includes: LTP, bid/ask, 5-level depth, OHLC, volume, etc.
            success = live_streamer.connect(instrument_keys, mode="full")
            
            if success:
                # Enable auto-reconnect: retry every 5 seconds, up to 10 times
                live_streamer.enable_auto_reconnect(enable=True, interval=5, retry_count=10)
                streamer_initialized = True
                logger.info("✅ Live streamer initialized and ready")
            else:
                logger.error("❌ Failed to initialize live streamer")
                
        except Exception as e:
            logger.error(f"Error initializing live streamer: {e}")


def _register_symbol_callback(symbol: str):
    """Register callback for a symbol to broadcast updates to connected clients"""
    def callback(quote: Dict[str, Any]):
        """Emit quote update to all clients watching this symbol"""
        try:
            room = f"quote_{symbol}"
            socketio.emit('quote_update', quote, room=room, skip_sid=False)
            logger.debug(f"📡 Broadcast update for {symbol}: ₹{quote.get('last_price', 0)}")
        except Exception as e:
            logger.error(f"Error broadcasting quote: {e}")
    
    live_streamer.register_callback(symbol, callback)


@socketio.on('subscribe_quote')
def handle_subscribe_quote(data):
    """
    Subscribe to real-time quotes for a symbol via WebSocket
    Expects: {'symbol': 'RELIANCE'}
    Uses the Upstox SDK live streamer for true real-time updates
    """
    symbol = data.get('symbol', '').upper().strip()
    
    if not symbol:
        emit('error', {'message': 'Symbol is required'})
        return
    
    # Get instrument key
    instrument_key = UPSTOX_INSTRUMENT_MAP.get(symbol)
    if not instrument_key:
        emit('error', {'message': f'Symbol {symbol} not found in Nifty 100 database'})
        return
    
    # Initialize streamer on first subscription
    if not streamer_initialized:
        _initialize_live_streamer()
    
    # Join room for this symbol
    room = f"quote_{symbol}"
    join_room(room)
    
    logger.info(f"✅ Client subscribed to {symbol} (room: {room})")
    
    # Register callback if not already registered
    if symbol not in live_streamer.callbacks:
        _register_symbol_callback(symbol)
    
    # Send connection confirmation
    emit('subscription_confirmed', {
        'symbol': symbol,
        'message': f'Subscribed to live {symbol} updates'
    })


@socketio.on('unsubscribe_quote')
def handle_unsubscribe_quote(data):
    """Unsubscribe from real-time quotes"""
    symbol = data.get('symbol', '').upper().strip()
    if symbol:
        room = f"quote_{symbol}"
        leave_room(room)
        logger.info(f"❌ Client unsubscribed from {symbol}")


@socketio.on('connect')
def handle_connect():
    """Handle new WebSocket connection"""
    logger.info(f"🔌 Client connected: {request.sid}")
    emit('connection_response', {
        'status': 'connected',
        'message': 'Connected to Upstox real-time market data',
        'mode': 'SDK MarketDataStreamerV3 (true WebSocket)',
        'instruments_available': len(UPSTOX_INSTRUMENT_MAP)
    })


@socketio.on('disconnect')
def handle_disconnect():
    """Handle WebSocket disconnection"""
    logger.info(f"🔌 Client disconnected: {request.sid}")

# ========================================================================


def fetch_data_from_upstox(instrument_key: str, lookback_days: int = 25):
    import requests
    import urllib.parse
    from datetime import datetime, timedelta
    
    headers = {
        "Authorization": f"Bearer {DEFAULT_UPSTOX_TOKEN}",
        "Accept": "application/json"
    }
    
    # 1. Fetch current quote
    quote_url = "https://api.upstox.com/v2/market-quote/quotes"
    quote_res = requests.get(quote_url, params={"instrument_key": instrument_key}, headers=headers, timeout=5)
    if quote_res.status_code != 200:
        raise Exception(f"Upstox quote fetch failed with status {quote_res.status_code}: {quote_res.text}")
        
    quote_data = quote_res.json()
    upstox_quote = quote_data.get('data', {}).get(instrument_key)
    if not upstox_quote:
        raise Exception(f"No quote data returned for key {instrument_key}")
        
    last_price = float(upstox_quote.get('last_price', 0))
    volume = int(float(upstox_quote.get('volume', 0)))
    open_price = float(upstox_quote.get('ohlc', {}).get('open', last_price))
    prev_close = float(upstox_quote.get('cp', upstox_quote.get('close_price', last_price)))
    change = last_price - prev_close
    change_percent = (change / prev_close * 100) if prev_close > 0 else 0
    
    global_quote = {
        '05. price': str(last_price),
        '06. volume': str(volume),
        '02. open': str(open_price),
        '08. previous close': str(prev_close),
        '09. change': str(change),
        '10. change percent': f"{change_percent:.2f}%",
        '07. latest trading day': datetime.now().strftime('%Y-%m-%d')
    }
    
    quote = {'Global Quote': global_quote}
    
    # 2. Fetch historical candle data
    encoded_key = urllib.parse.quote(instrument_key)
    to_date = datetime.now().strftime('%Y-%m-%d')
    from_date = (datetime.now() - timedelta(days=120)).strftime('%Y-%m-%d')
    
    hist_url = f"https://api.upstox.com/v2/historical-candle/{encoded_key}/day/{to_date}/{from_date}"
    hist_res = requests.get(hist_url, headers=headers, timeout=5)
    if hist_res.status_code != 200:
        raise Exception(f"Upstox historical fetch failed with status {hist_res.status_code}: {hist_res.text}")
        
    hist_data = hist_res.json()
    if hist_data.get('status') != 'success' or 'candles' not in hist_data.get('data', {}):
        raise Exception("Invalid historical data response from Upstox")
        
    candles = hist_data['data']['candles']
    candles.reverse()
    candles = candles[-lookback_days:]
    
    price_history = [float(c[4]) for c in candles]
    volume_history = [float(c[5]) for c in candles]
    
    return quote, price_history, volume_history


# ========================================================================
# COMMENTED OUT: /analyze endpoint - will implement later
# Currently focusing on live market data display
# ========================================================================
# @app.route('/analyze', methods=['POST'])
# def analyze_position():
    """
    Analyze stock position and return trading signal with health score
    
    Request body (minimum):
    {
        "symbol": "RELIANCE.BSE"
    }
    
    Request body (with position data for enhanced health score):
    {
        "symbol": "RELIANCE.BSE",
        "entry_price": 2200.00,
        "stop_loss": 2150.00,
        "target": 2300.00
    }
    
    Response includes:
    - Rule engine analysis (signal, confidence, triggered rules)
    - Technical indicators (MA5/14/20, RSI, trend)
    - Health score (0-100, incorporating P&L and position metrics if provided)
    - Optional position metrics (P&L%, distance to stop/target, risk-reward ratio)
    - LLM narrative analysis (if local LLM is running)
    """
    # try:
    #     if not data_fetcher:
    #         return jsonify({
    #             'error': 'Data fetcher not initialized. Check API key.'
    #         }), 500
    #     
    #     request_data = request.get_json()
    #     
    #     if not request_data or 'symbol' not in request_data:
    #         return jsonify({
    #             'error': 'Invalid request. Expected "symbol" in request body'
    #         }), 400
    #     
    #     symbol = request_data.get('symbol', '').strip()
    #     
    #     if not symbol:
    #         return jsonify({'error': 'Symbol cannot be empty'}), 400
    #     
    #     # Extract optional position data
    #     position_data = None
    #     if 'entry_price' in request_data and 'stop_loss' in request_data and 'target' in request_data:
    #         position_data = {
    #             'entry_price': request_data.get('entry_price'),
    #             'stop_loss': request_data.get('stop_loss'),
    #             'target': request_data.get('target')
    #         }
    #         logger.info(f"Position data provided for {symbol}: entry={position_data['entry_price']}, stop={position_data['stop_loss']}, target={position_data['target']}")
    #     
    #     # Fetch data: Try Upstox first if symbol is supported and we have a token
    #     clean_symbol = symbol.split('.')[0].upper().strip()
    #     upstox_key = UPSTOX_INSTRUMENT_MAP.get(clean_symbol)
    #     
    #     quote, price_history, volume_history = None, None, None
    #     
    #     if upstox_key and DEFAULT_UPSTOX_TOKEN:
    #         logger.info(f"Fetching data for {symbol} ({upstox_key}) from Upstox")
    #         try:
    #             quote, price_history, volume_history = fetch_data_from_upstox(upstox_key, lookback_days=25)
    #         except Exception as e:
    #             logger.warning(f"Upstox fetch failed for {symbol}: {str(e)}. Falling back to Alpha Vantage.")
    #             
    #     if not quote:
    #         if not data_fetcher:
    #             return jsonify({
    #                 'error': 'Data fetcher not initialized. Check API key.'
    #             }), 500
    #         logger.info(f"Fetching data for symbol: {symbol} from Alpha Vantage")
    #         try:
    #             quote, price_history, volume_history = data_fetcher.get_price_history_and_quote(
    #                 symbol, lookback_days=25
    #             )
    #         except Exception as e:
    #             logger.error(f"Failed to fetch data for {symbol}: {str(e)}")
    #             return jsonify({
    #                 'error': f'Failed to fetch data for {symbol}: {str(e)}'
    #             }), 400
    #     
    #     # Extract quote data
    #     global_quote = quote.get('Global Quote', {})
    #     
    #     if not global_quote:
    #         return jsonify({
    #             'error': f'No data available for symbol {symbol}'
    #         }), 404
    #     
    #     # Parse quote
    #     try:
    #         current_price = float(global_quote.get('05. price', 0))
    #         volume = int(float(global_quote.get('06. volume', 0)))
    #     except (ValueError, KeyError) as e:
    #         return jsonify({
    #             'error': f'Invalid data format in API response: {str(e)}'
    #         }), 400
    #     
    #     if current_price == 0:
    #         return jsonify({
    #             'error': f'Invalid price data for symbol {symbol}'
    #         }), 400
    #     
    #     if not price_history or len(price_history) < 20:
    #         return jsonify({
    #             'error': f'Insufficient historical data for {symbol}. Need at least 20 days of data.'
    #         }), 400
    #     
    #     # Calculate average volume
    #     avg_volume = sum(volume_history[-10:]) / len(volume_history[-10:]) if volume_history else volume
    #     
    #     # Get open price from API data
    #     open_price = float(global_quote.get('02. open', current_price))
    #     
    #     # Run analysis
    #     result = rule_engine.analyze_stock(
    #         symbol=symbol,
    #         current_price=current_price,
    #         current_open=open_price,
    #         volume=volume,
    #         avg_volume=avg_volume,
    #         price_history=price_history,
    #         volume_history=volume_history,
    #         position_data=position_data
    #     )
    #     
    #     # Format triggered rules
    #     triggered_rules_data = []
    #     for rule in result.triggered_rules:
    #         triggered_rules_data.append({
    #             'rule_name': rule.rule_name,
    #             'passed': rule.passed,
    #             'signal': rule.signal.value,
    #             'confidence': rule.confidence,
    #             'reasoning': rule.reasoning
    #         })
    #     
    #     # Prepare rule engine output for LLM
    #     rule_engine_output = {
    #         'symbol': result.symbol,
    #         'final_signal': result.final_signal.value,
    #         'confidence': result.confidence,
    #         'overall_reasoning': result.overall_reasoning,
    #         'health_score': round(result.health_score, 2),
    #         'indicators': result.indicators,
    #         'triggered_rules': triggered_rules_data,
    #         'timestamp': datetime.now().isoformat(),
    #         'api_data': {
    #             'current_price': current_price,
    #             'volume': volume,
    #             'avg_volume': round(avg_volume, 0),
    #             'volume_ratio': round(volume / avg_volume, 2),
    #             'latest_trading_day': global_quote.get('07. latest trading day'),
    #             'previous_close': global_quote.get('08. previous close'),
    #             'change': global_quote.get('09. change'),
    #             'change_percent': global_quote.get('10. change percent')
    #         }
    #     }
    #     
    #     # Add position metrics if position data provided
    #     if position_data:
    #         entry_price = float(position_data.get('entry_price', 0))
    #         stop_loss = float(position_data.get('stop_loss', 0))
    #         target = float(position_data.get('target', 0))
    #         
    #         pnl_pct = ((current_price - entry_price) / entry_price * 100) if entry_price > 0 else 0
    #         dist_to_stop = ((current_price - stop_loss) / current_price * 100) if current_price > 0 else 0
    #         dist_to_target = ((target - current_price) / current_price * 100) if current_price > 0 else 0
    #         reward = abs(target - entry_price)
    #         risk = abs(entry_price - stop_loss)
    #         risk_reward = (reward / risk) if risk > 0 else 0
    #         
    #         rule_engine_output['position_metrics'] = {
    #         rule_engine_output['position_metrics'] = {
    #             'entry_price': entry_price,
    #             'stop_loss': stop_loss,
    #             'target': target,
    #             'pnl_percent': round(pnl_pct, 2),
    #             'distance_to_stop_percent': round(dist_to_stop, 2),
    #             'distance_to_target_percent': round(dist_to_target, 2),
    #             'risk_reward_ratio': round(risk_reward, 2)
    #         }
    #     
    #     # Get LLM narrative if requested
    #     generate_llm = request_data.get('generate_llm', False)
    #     llm_narrative = None
    #     if generate_llm:
    #         logger.info(f"Requesting LLM narrative for {symbol}")
    #         llm_narrative = generate_analysis_narrative(rule_engine_output)
    #     
    #     # Build final response with both rule engine and LLM analysis
    #     response = rule_engine_output.copy()
    #     if llm_narrative:
    #         response['llm_analysis'] = llm_narrative
    #         logger.info(f"LLM narrative added to response for {symbol}")
    #     else:
    #         logger.warning(f"LLM narrative unavailable for {symbol}. Local LLM may not be running.")
    #         response['llm_analysis'] = None
    #     
    #     logger.info(f"Analysis complete for {symbol}: {result.final_signal.value}")
    #     
    #     return jsonify(response), 200
    # 
    # except Exception as e:
    #     logger.error(f"Unexpected error: {str(e)}")
    #     return jsonify({'error': f'Server error: {str(e)}'}), 500


# Dynamic Upstox token is now loaded at startup above
# DEFAULT_UPSTOX_TOKEN is used as fallback for all proxy and analysis calls


# ========================================================================
# LIVE MARKET DATA ENDPOINTS (For Dashboard Display)
# ========================================================================

@app.route('/positions', methods=['GET'])
def get_positions():
    """
    Get current positions with live market data
    Returns positions with real-time prices from Upstox
    """
    try:
        # Hardcoded positions for now (can be extended to load from a database)
        positions_data = [
            {
                'symbol': 'RELIANCE',
                'name': 'Reliance Industries Ltd.',
                'qty': 10,
                'costBasis': 2420.00,
            },
            {
                'symbol': 'TCS',
                'name': 'Tata Consultancy Services Ltd.',
                'qty': 5,
                'costBasis': 3200.00,
            },
            {
                'symbol': 'INFY',
                'name': 'Infosys Ltd.',
                'qty': 15,
                'costBasis': 1400.00,
            }
        ]
        
        # Fetch live prices from Upstox
        instrument_keys = [UPSTOX_INSTRUMENT_MAP.get(pos['symbol'], f"NSE_EQ|{pos['symbol']}") for pos in positions_data]
        
        if DEFAULT_UPSTOX_TOKEN:
            try:
                import requests
                headers = {
                    "Authorization": f"Bearer {DEFAULT_UPSTOX_TOKEN}",
                    "Accept": "application/json"
                }
                
                quote_url = "https://api.upstox.com/v2/market-quote/quotes"
                quote_res = requests.get(quote_url, params={"instrument_key": ",".join(instrument_keys)}, headers=headers, timeout=5)
                
                if quote_res.status_code == 200:
                    quote_data = quote_res.json()
                    prices_map = {}
                    
                    for key in instrument_keys:
                        quote = quote_data.get('data', {}).get(key)
                        if quote:
                            prices_map[key] = {
                                'last': float(quote.get('last_price', 0)),
                                'volume': int(float(quote.get('volume', 0)))
                            }
                    
                    # Enrich positions with live prices
                    for pos in positions_data:
                        key = UPSTOX_INSTRUMENT_MAP.get(pos['symbol'])
                        if key in prices_map:
                            live_price = prices_map[key]['last']
                            pos['last'] = live_price
                            pos['marketValue'] = round(pos['qty'] * live_price, 2)
                            pos['plAll'] = round((live_price - pos['costBasis']) * pos['qty'], 2)
                            pos['plAllPercent'] = round((live_price - pos['costBasis']) / pos['costBasis'] * 100, 2)
                            # Mock today's P&L (would need intraday data for accuracy)
                            pos['plToday'] = round(pos['plAll'] * 0.5, 2)
                        else:
                            # Fallback to cost basis if live price not available
                            pos['last'] = pos['costBasis']
                            pos['marketValue'] = round(pos['qty'] * pos['costBasis'], 2)
                            pos['plAll'] = 0
                            pos['plAllPercent'] = 0
                            pos['plToday'] = 0
                else:
                    logger.warning(f"Upstox quote fetch failed with status {quote_res.status_code}")
                    # Use cost basis as fallback
                    for pos in positions_data:
                        pos['last'] = pos['costBasis']
                        pos['marketValue'] = round(pos['qty'] * pos['costBasis'], 2)
                        pos['plAll'] = 0
                        pos['plAllPercent'] = 0
                        pos['plToday'] = 0
            except Exception as e:
                logger.warning(f"Failed to fetch live prices from Upstox: {e}")
                # Use cost basis as fallback
                for pos in positions_data:
                    pos['last'] = pos['costBasis']
                    pos['marketValue'] = round(pos['qty'] * pos['costBasis'], 2)
                    pos['plAll'] = 0
                    pos['plAllPercent'] = 0
                    pos['plToday'] = 0
        else:
            # Use cost basis as fallback
            for pos in positions_data:
                pos['last'] = pos['costBasis']
                pos['marketValue'] = round(pos['qty'] * pos['costBasis'], 2)
                pos['plAll'] = 0
                pos['plAllPercent'] = 0
                pos['plToday'] = 0
        
        return jsonify({
            'positions': positions_data,
            'timestamp': datetime.now().isoformat()
        }), 200
    
    except Exception as e:
        logger.error(f"Error fetching positions: {e}")
        return jsonify({'error': f'Failed to fetch positions: {str(e)}'}), 500


@app.route('/upstox-quotes', methods=['GET'])
def get_upstox_quotes():
    """
    Fetch real-time quote for a specific instrument from Upstox (bypasses browser CORS)
    """
    import requests
    auth_header = request.headers.get('Authorization')
    
    # Fallback to test.py token if header is missing, empty, or placeholder
    if not auth_header or 'Enter your Upstox' in auth_header or auth_header == 'Bearer':
        if DEFAULT_UPSTOX_TOKEN:
            auth_header = f"Bearer {DEFAULT_UPSTOX_TOKEN}"
        else:
            return jsonify({'error': 'Missing Authorization header and no default token in test.py'}), 401
            
    instrument_keys = request.args.get('keys')
    if not instrument_keys:
        return jsonify({'error': 'Missing keys query parameter'}), 400
        
    try:
        url = "https://api.upstox.com/v2/market-quote/quotes"
        params = {
            "instrument_key": instrument_keys
        }
        headers = {
            "Authorization": auth_header,
            "Accept": "application/json"
        }
        response = requests.get(url, params=params, headers=headers, timeout=5)
        if response.status_code == 200:
            return jsonify(response.json()), 200
        else:
            return jsonify({
                'error': f'Upstox API returned status {response.status_code}', 
                'details': response.text
            }), response.status_code
    except Exception as e:
        return jsonify({'error': f'Failed to fetch Upstox quotes: {str(e)}'}), 500


@app.route('/upstox-historical', methods=['GET'])
def get_upstox_historical():
    """
    Fetch historical daily candle data from Upstox for charting (bypasses browser CORS)
    """
    import requests
    from datetime import datetime, timedelta
    auth_header = request.headers.get('Authorization')
    
    # Fallback to test.py token if header is missing, empty, or placeholder
    if not auth_header or 'Enter your Upstox' in auth_header or auth_header == 'Bearer':
        if DEFAULT_UPSTOX_TOKEN:
            auth_header = f"Bearer {DEFAULT_UPSTOX_TOKEN}"
        else:
            return jsonify({'error': 'Missing Authorization header and no default token in test.py'}), 401
            
    instrument_key = request.args.get('key')
    if not instrument_key:
        return jsonify({'error': 'Missing key query parameter'}), 400
        
    try:
        import urllib.parse
        encoded_key = urllib.parse.quote(instrument_key)
        to_date = datetime.now().strftime('%Y-%m-%d')
        from_date = (datetime.now() - timedelta(days=180)).strftime('%Y-%m-%d')
        
        url = f"https://api.upstox.com/v2/historical-candle/{encoded_key}/day/{to_date}/{from_date}"
        headers = {
            "Authorization": auth_header,
            "Accept": "application/json"
        }
        response = requests.get(url, headers=headers, timeout=5)
        if response.status_code == 200:
            return jsonify(response.json()), 200
        else:
            return jsonify({
                'error': f'Upstox API returned status {response.status_code}', 
                'details': response.text
            }), response.status_code
    except Exception as e:
        return jsonify({'error': f'Failed to fetch Upstox historical data: {str(e)}'}), 500


def _cleanup():
    """Cleanup handler for graceful shutdown"""
    global _streamer_cleaned_up
    if _streamer_cleaned_up:
        return
    _streamer_cleaned_up = True
    
    try:
        if live_streamer:
            logger.info("Shutting down live streamer...")
            live_streamer.disconnect()
            logger.info("Live streamer disconnected")
    except Exception as e:
        logger.error(f"Error during cleanup: {e}")

# Register cleanup handler to run before Flask shutdown
atexit.register(_cleanup)

if __name__ == '__main__':
    try:
        socketio.run(app, debug=True, host='0.0.0.0', port=5000, allow_unsafe_werkzeug=True)
    except KeyboardInterrupt:
        pass
    finally:
        # Ensure cleanup runs (atexit will skip if already called)
        _cleanup()
