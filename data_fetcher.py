"""
Data Fetcher - Alpha Vantage Integration
Fetches real stock data and calculates technical indicators
"""

import requests
import logging
from typing import Dict, List, Optional, Tuple
from datetime import datetime
import json
from functools import lru_cache

logger = logging.getLogger(__name__)

# Alpha Vantage API Configuration
ALPHA_VANTAGE_BASE_URL = "https://www.alphavantage.co/query"


class AlphaVantageDataFetcher:
    """
    Fetches stock data from Alpha Vantage API
    Supports both real-time quotes and historical data
    """
    
    def __init__(self, api_key: str, timeout: int = 30):
        """
        Initialize fetcher with API key
        
        Args:
            api_key: Alpha Vantage API key
            timeout: Request timeout in seconds
        """
        self.api_key = api_key
        self.timeout = timeout
        self._request_cache = {}  # Simple in-memory cache
        self._cache_timestamp = {}
        self.cache_duration = 300  # 5 minutes cache
    
    def get_global_quote(self, symbol: str) -> Dict:
        """
        Get current stock quote
        
        Args:
            symbol: Stock symbol (e.g., 'RELIANCE.BSE', 'TCS.BSE')
        
        Returns:
            Dict with 'Global Quote' data
        
        Raises:
            Exception: If API call fails or symbol is invalid
        """
        
        params = {
            'function': 'GLOBAL_QUOTE',
            'symbol': symbol,
            'apikey': self.api_key
        }
        
        try:
            response = requests.get(ALPHA_VANTAGE_BASE_URL, params=params, timeout=self.timeout)
            response.raise_for_status()
            data = response.json()
            
            # Check for API errors
            if 'Error Message' in data:
                raise Exception(f"API Error: {data['Error Message']}")
            
            if 'Note' in data:
                raise Exception(f"API Rate Limit: {data['Note']}")
            
            if 'Information' in data:
                logger.warning(f"API Info: {data['Information']}")
                raise Exception(f"API Limit: {data['Information']}")
            
            return data
        
        except requests.exceptions.Timeout:
            raise Exception(f"Request timeout for symbol {symbol}")
        except requests.exceptions.RequestException as e:
            raise Exception(f"Network error: {str(e)}")
    
    def get_daily_prices(
        self,
        symbol: str,
        outputsize: str = 'compact'  # 'compact' for 100 data points, 'full' for all
    ) -> Dict:
        """
        Get historical daily price data
        
        Args:
            symbol: Stock symbol
            outputsize: 'compact' (100 days) or 'full' (all available)
        
        Returns:
            Dict with 'Time Series (Daily)' data
        
        Raises:
            Exception: If API call fails or symbol is invalid
        """
        
        cache_key = f"{symbol}_daily_{outputsize}"
        
        # Check cache
        if cache_key in self._request_cache:
            cache_time = self._cache_timestamp.get(cache_key, 0)
            if datetime.now().timestamp() - cache_time < self.cache_duration:
                logger.info(f"Using cached data for {symbol}")
                return self._request_cache[cache_key]
        
        params = {
            'function': 'TIME_SERIES_DAILY',
            'symbol': symbol,
            'outputsize': outputsize,
            'apikey': self.api_key
        }
        
        try:
            response = requests.get(ALPHA_VANTAGE_BASE_URL, params=params, timeout=self.timeout)
            response.raise_for_status()
            data = response.json()
            
            # Check for API errors
            if 'Error Message' in data:
                raise Exception(f"API Error: {data['Error Message']}")
            
            if 'Note' in data:
                raise Exception(f"API Rate Limit: {data['Note']}")
            
            if 'Information' in data:
                logger.warning(f"API Info: {data['Information']}")
                raise Exception(f"API Limit: {data['Information']}")
            
            # Cache the result
            self._request_cache[cache_key] = data
            self._cache_timestamp[cache_key] = datetime.now().timestamp()
            
            return data
        
        except requests.exceptions.Timeout:
            raise Exception(f"Request timeout for symbol {symbol}")
        except requests.exceptions.RequestException as e:
            raise Exception(f"Network error: {str(e)}")
    
    def get_price_history_and_quote(
        self,
        symbol: str,
        lookback_days: int = 25
    ) -> Tuple[Dict, List[float], List[float]]:
        """
        Get both current quote and historical prices for indicator calculation
        
        Args:
            symbol: Stock symbol
            lookback_days: Number of historical days to fetch (default 25 for MA20+)
        
        Returns:
            Tuple of:
            - current quote dict
            - price history list (oldest to newest)
            - volume history list (oldest to newest)
        
        Raises:
            Exception: If API call fails
        """
        
        # Fetch daily data
        daily_data = self.get_daily_prices(symbol, outputsize='compact')
        
        if 'Time Series (Daily)' not in daily_data:
            raise Exception(f"No time series data for {symbol}")
        
        time_series = daily_data['Time Series (Daily)']
        
        # Extract historical data
        dates = sorted(time_series.keys())[-lookback_days:]  # Get last N days
        
        price_history = []
        volume_history = []
        
        for date in dates:
            day_data = time_series[date]
            price = float(day_data['4. close'])
            volume = int(day_data['5. volume'])  # Time Series Daily uses '5. volume'
            
            price_history.append(price)
            volume_history.append(volume)
        
        # Get current quote
        quote = self.get_global_quote(symbol)
        
        return quote, price_history, volume_history
    
    def validate_symbol(self, symbol: str) -> bool:
        """
        Validate if symbol exists and is accessible
        
        Args:
            symbol: Stock symbol to validate
        
        Returns:
            True if symbol is valid, False otherwise
        """
        
        try:
            quote = self.get_global_quote(symbol)
            return 'Global Quote' in quote and '05. price' in quote.get('Global Quote', {})
        except:
            return False


def create_fetcher(api_key: str) -> AlphaVantageDataFetcher:
    """Factory function to create a data fetcher"""
    return AlphaVantageDataFetcher(api_key)
