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
from datetime import datetime, timedelta
import os
import atexit

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

rule_engine = RuleEngine()

# Alpha Vantage API Key
API_KEY = os.getenv('ALPHA_VANTAGE_API_KEY', 'RLF89MURGT1GUPN0')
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

# ========================================================================
# HELPER FUNCTIONS FOR FETCHING HISTORICAL DATA
# ========================================================================

def fetch_data_from_upstox(instrument_key: str, lookback_days: int = 365):
    """Fetch historical candle data from Upstox API"""
    import requests
    import urllib.parse
    
    headers = {
        "Authorization": f"Bearer {DEFAULT_UPSTOX_TOKEN}",
        "Accept": "application/json"
    }
    
    # Fetch historical candle data
    encoded_key = urllib.parse.quote(instrument_key)
    to_date = datetime.now().strftime('%Y-%m-%d')
    from_date = (datetime.now() - timedelta(days=lookback_days)).strftime('%Y-%m-%d')
    
    hist_url = f"https://api.upstox.com/v2/historical-candle/{encoded_key}/day/{to_date}/{from_date}"
    hist_res = requests.get(hist_url, headers=headers, timeout=5)
    
    if hist_res.status_code != 200:
        raise Exception(f"Upstox historical fetch failed with status {hist_res.status_code}: {hist_res.text}")
    
    hist_data = hist_res.json()
    if hist_data.get('status') != 'success' or 'candles' not in hist_data.get('data', {}):
        raise Exception("Invalid historical data response from Upstox")
    
    candles = hist_data['data']['candles']
    candles.reverse()  # Oldest first
    
    return candles

# ========================================================================
# API ENDPOINTS
# ========================================================================

@app.route('/positions', methods=['GET'])
def get_positions():
    """
    Get current positions with latest prices from historical data
    Returns positions with last closing prices from Upstox
    """
    try:
        # Hardcoded positions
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
        
        # Fetch latest closing prices from historical data
        instrument_keys = [UPSTOX_INSTRUMENT_MAP.get(pos['symbol'], f"NSE_EQ|{pos['symbol']}") for pos in positions_data]
        
        if DEFAULT_UPSTOX_TOKEN:
            try:
                for i, pos in enumerate(positions_data):
                    key = instrument_keys[i]
                    candles = fetch_data_from_upstox(key, lookback_days=365)
                    
                    if candles:
                        latest = candles[-1]  # Most recent candle
                        last_price = float(latest[4])  # Close price
                        pos['last'] = last_price
                        pos['marketValue'] = round(pos['qty'] * last_price, 2)
                        pos['plAll'] = round((last_price - pos['costBasis']) * pos['qty'], 2)
                        pos['plAllPercent'] = round((last_price - pos['costBasis']) / pos['costBasis'] * 100, 2)
                        pos['plToday'] = 0  # Historical data doesn't have intraday
                    else:
                        # Fallback to cost basis
                        pos['last'] = pos['costBasis']
                        pos['marketValue'] = round(pos['qty'] * pos['costBasis'], 2)
                        pos['plAll'] = 0
                        pos['plAllPercent'] = 0
                        pos['plToday'] = 0
                        
            except Exception as e:
                logger.warning(f"Failed to fetch historical prices from Upstox: {e}")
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


@app.route('/upstox-historical', methods=['GET'])
def get_upstox_historical():
    """
    Fetch historical candle data from Upstox (bypasses browser CORS)
    Query params: key (instrument key), days (optional, default 365)
    """
    try:
        instrument_key = request.args.get('key')
        days = int(request.args.get('days', 365))
        
        if not instrument_key:
            return jsonify({'error': 'Missing required parameter: key'}), 400
        
        if not DEFAULT_UPSTOX_TOKEN:
            return jsonify({'error': 'Upstox token not configured'}), 500
        
        candles = fetch_data_from_upstox(instrument_key, lookback_days=days)
        
        # Convert to frontend format
        formatted_candles = []
        for candle in candles:
            formatted_candles.append({
                'time': candle[0],
                'open': float(candle[1]),
                'high': float(candle[2]),
                'low': float(candle[3]),
                'close': float(candle[4]),
                'volume': int(candle[5])
            })
        
        return jsonify({
            'status': 'success',
            'data': formatted_candles,
            'count': len(formatted_candles)
        }), 200
        
    except Exception as e:
        logger.error(f"Error fetching Upstox historical data: {e}")
        return jsonify({'error': f'Failed to fetch historical data: {str(e)}'}), 500


@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'message': 'Position Doctor API - Historical Data Mode',
        'upstox_configured': DEFAULT_UPSTOX_TOKEN is not None
    }), 200


# ========================================================================
# CLEANUP
# ========================================================================

def _cleanup():
    """Cleanup handler for graceful shutdown"""
    logger.info("API shutdown")

atexit.register(_cleanup)

if __name__ == '__main__':
    try:
        app.run(debug=True, host='0.0.0.0', port=5000)
    except KeyboardInterrupt:
        pass
    finally:
        _cleanup()
