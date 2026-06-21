"""
Upstox Real-Time Market Data Streamer
Uses the official Upstox SDK (MarketDataStreamerV3) for WebSocket streaming
Manages live quotes and distributes to connected Socket.io clients
"""

import upstox_client
from upstox_client import ApiClient, Configuration
from upstox_client import MarketDataStreamerV3
import logging
import threading
import os
import re
from typing import Dict, Callable, Optional, List, Set
from datetime import datetime
from queue import Queue
import time

logger = logging.getLogger(__name__)


class UpstoxLiveStreamer:
    """
    Manages real-time market data streaming from Upstox using the official SDK
    Handles WebSocket connections, subscriptions, and data distribution
    """

    def __init__(self, access_token: str = None):
        self.access_token = access_token or self._load_token_from_test()
        self.streamer: Optional[MarketDataStreamerV3] = None
        self.connected = False
        self.subscribed_symbols: Set[str] = set()
        self.callbacks: Dict[str, List[Callable]] = {}  # symbol -> callbacks
        self.message_queue: Queue = Queue()
        self.listener_thread: Optional[threading.Thread] = None
        self.running = False

    def _load_token_from_test(self) -> Optional[str]:
        """Load Upstox token from test.py"""
        try:
            test_py_path = os.path.join(
                os.path.dirname(os.path.abspath(__file__)), "test.py"
            )
            if os.path.exists(test_py_path):
                with open(test_py_path, "r") as f:
                    content = f.read()
                    # Extract extended_token (preferred for longer expiry)
                    match = re.search(
                        r"'extended_token':\s*['\"]([^'\"]+)", content
                    )
                    if match:
                        token = match.group(1)
                        logger.info(
                            f"Loaded Upstox extended token from test.py: {token[:15]}..."
                        )
                        return token
                    # Fallback to access_token
                    match = re.search(r'access_token\s*=\s*["\']([^"\']+)', content)
                    if match:
                        token = match.group(1)
                        logger.info(
                            f"Loaded Upstox access token from test.py: {token[:15]}..."
                        )
                        return token
        except Exception as e:
            logger.warning(f"Could not load token from test.py: {e}")
        return None

    def _on_message(self, message):
        """Callback for WebSocket messages from Upstox"""
        try:
            # message is typically a protobuf object with market data
            # Push to queue for async processing
            self.message_queue.put(message)
        except Exception as e:
            logger.error(f"Error in message handler: {e}")

    def _on_error(self, *args, **kwargs):
        """Handle WebSocket errors - accepts variable arguments for compatibility"""
        error = args[0] if args else "Unknown error"
        logger.error(f"Upstox WebSocket error: {error}")
        self.connected = False

    def _on_close(self, *args, **kwargs):
        """Handle WebSocket closure - accepts variable arguments for compatibility"""
        logger.warning("Upstox WebSocket closed")
        self.connected = False

    def connect(self, instrument_keys: List[str], mode: str = "full"):
        """
        Connect to Upstox WebSocket and subscribe to instruments

        Args:
            instrument_keys: List of NSE_EQ|ISIN format keys
            mode: Subscription mode - 'ltpc', 'full', 'option_greeks', 'full_d30'
        """
        if not self.access_token:
            logger.error("No Upstox access token available")
            return False

        try:
            logger.info(f"Connecting to Upstox WebSocket for {len(instrument_keys)} instruments in '{mode}' mode...")

            # Configure API client
            configuration = Configuration()
            configuration.access_token = self.access_token

            api_client = ApiClient(configuration)

            # Create market data streamer
            self.streamer = MarketDataStreamerV3(
                api_client, instrument_keys, mode
            )

            # Set callbacks
            self.streamer.on("message", self._on_message)
            self.streamer.on("error", self._on_error)
            self.streamer.on("close", self._on_close)

            # Connect to WebSocket
            self.streamer.connect()
            self.connected = True
            self.subscribed_symbols.update(
                [key.split("|")[1] for key in instrument_keys]
            )

            logger.info(f"✅ Connected to Upstox WebSocket")
            logger.info(f"📊 Subscribed to: {', '.join(self.subscribed_symbols)}")

            # Start message processing thread
            if not self.listener_thread or not self.listener_thread.is_alive():
                self.running = True
                self.listener_thread = threading.Thread(
                    target=self._process_messages, daemon=True
                )
                self.listener_thread.name = "upstox_message_processor"
                self.listener_thread.start()

            return True

        except Exception as e:
            logger.error(f"Failed to connect to Upstox: {e}")
            self.connected = False
            return False

    def _process_messages(self):
        """Process messages from Upstox WebSocket in background"""
        logger.info("Started Upstox message processor thread")
        last_log = time.time()

        while self.running:
            try:
                # Get message with timeout to check if we should exit
                message = self.message_queue.get(timeout=1)

                if message is None:
                    break

                # Extract market data from message
                # MarketDataStreamerV3 provides data in different formats depending on mode
                # Typically contains: ltp, ltq, ltt, volume, bid/ask, OHLC, etc.
                self._process_market_data(message)

                # Log periodically (not every tick)
                now = time.time()
                if now - last_log > 10:
                    logger.debug(f"Processing live quotes... ({len(self.subscribed_symbols)} symbols)")
                    last_log = now

            except Exception as e:
                # Queue timeout is normal, continue
                pass

    def _process_market_data(self, message):
        """
        Process market data message from Upstox

        The message object contains:
        - last_price: Latest traded price
        - ltt: Last trade time
        - ltq: Last trade quantity
        - volume: Total volume
        - bid/ask: 5-level market depth
        - ohlc: 1min, 5min, 15min, 30min, daily OHLC
        """
        try:
            # Extract key data from message
            # Note: The exact field names depend on the protobuf message structure
            # This is a typical parsing approach

            if not hasattr(message, "ltp"):
                return

            symbol = getattr(message, "instrument_token", None)
            last_price = float(getattr(message, "ltp", 0))
            volume = int(getattr(message, "volume", 0))
            timestamp = datetime.now().isoformat()

            # Build quote object
            quote = {
                "symbol": symbol,
                "last_price": last_price,
                "volume": volume,
                "timestamp": timestamp,
            }

            # Extract additional data if available
            if hasattr(message, "ltq"):
                quote["last_quantity"] = int(getattr(message, "ltq", 0))

            if hasattr(message, "bid"):
                quote["bid"] = float(getattr(message, "bid", 0))

            if hasattr(message, "ask"):
                quote["ask"] = float(getattr(message, "ask", 0))

            if hasattr(message, "cp"):
                quote["close_price"] = float(getattr(message, "cp", 0))
                quote["change"] = last_price - quote["close_price"]
                quote["change_percent"] = (
                    (quote["change"] / quote["close_price"] * 100)
                    if quote["close_price"] > 0
                    else 0
                )

            # OHLC data for different intervals
            ohlc = {}
            for interval in ["1min", "5min", "15min", "30min", "daily"]:
                ohlc_key = f"ohlc_{interval}"
                if hasattr(message, ohlc_key):
                    ohlc_data = getattr(message, ohlc_key)
                    ohlc[interval] = {
                        "open": float(getattr(ohlc_data, "open", 0)),
                        "high": float(getattr(ohlc_data, "high", 0)),
                        "low": float(getattr(ohlc_data, "low", 0)),
                        "close": float(getattr(ohlc_data, "close", 0)),
                    }
            if ohlc:
                quote["ohlc"] = ohlc

            # Call registered callbacks
            if symbol in self.callbacks:
                for callback in self.callbacks[symbol]:
                    try:
                        callback(quote)
                    except Exception as e:
                        logger.error(f"Error in callback for {symbol}: {e}")

        except Exception as e:
            logger.error(f"Error processing market data: {e}")

    def subscribe(self, instrument_keys: List[str], mode: str = "full"):
        """Subscribe to additional instruments"""
        if not self.streamer or not self.connected:
            logger.warning("Not connected to Upstox WebSocket")
            return False

        try:
            logger.info(f"Subscribing to {len(instrument_keys)} instruments...")
            self.streamer.subscribe(instrument_keys, mode)
            self.subscribed_symbols.update(
                [key.split("|")[1] for key in instrument_keys]
            )
            return True
        except Exception as e:
            logger.error(f"Error subscribing to instruments: {e}")
            return False

    def unsubscribe(self, instrument_keys: List[str]):
        """Unsubscribe from instruments"""
        if not self.streamer or not self.connected:
            return False

        try:
            logger.info(f"Unsubscribing from {len(instrument_keys)} instruments...")
            self.streamer.unsubscribe(instrument_keys)
            for key in instrument_keys:
                symbol = key.split("|")[1]
                self.subscribed_symbols.discard(symbol)
            return True
        except Exception as e:
            logger.error(f"Error unsubscribing from instruments: {e}")
            return False

    def change_mode(self, instrument_keys: List[str], mode: str):
        """Change subscription mode for instruments"""
        if not self.streamer or not self.connected:
            return False

        try:
            logger.info(f"Changing mode to '{mode}' for instruments...")
            self.streamer.changeMode(instrument_keys, mode)
            return True
        except Exception as e:
            logger.error(f"Error changing subscription mode: {e}")
            return False

    def enable_auto_reconnect(
        self, enable: bool = True, interval: int = 5, retry_count: int = 10
    ):
        """Enable automatic reconnection on disconnect"""
        if not self.streamer:
            logger.warning("Streamer not initialized")
            return False

        try:
            self.streamer.auto_reconnect(enable, interval, retry_count)
            logger.info(f"Auto-reconnect: {enable} (interval: {interval}s, retries: {retry_count})")
            return True
        except Exception as e:
            logger.error(f"Error enabling auto-reconnect: {e}")
            return False

    def register_callback(self, symbol: str, callback: Callable):
        """Register callback for symbol updates"""
        if symbol not in self.callbacks:
            self.callbacks[symbol] = []
        self.callbacks[symbol].append(callback)
        logger.info(f"Registered callback for {symbol}")

    def unregister_callback(self, symbol: str, callback: Callable):
        """Unregister callback"""
        if symbol in self.callbacks:
            try:
                self.callbacks[symbol].remove(callback)
                if not self.callbacks[symbol]:
                    del self.callbacks[symbol]
                logger.info(f"Unregistered callback for {symbol}")
            except ValueError:
                pass

    def disconnect(self):
        """Disconnect from Upstox WebSocket"""
        self.running = False
        if self.streamer:
            try:
                self.streamer.disconnect()
                logger.info("Disconnected from Upstox WebSocket")
            except Exception as e:
                logger.error(f"Error disconnecting: {e}")
        self.connected = False
        self.subscribed_symbols.clear()

    def is_connected(self) -> bool:
        """Check connection status"""
        return self.connected and self.streamer is not None


# Global instance
_streamer = None


def get_live_streamer(access_token: str = None) -> UpstoxLiveStreamer:
    """Get or create global streamer instance"""
    global _streamer
    if _streamer is None:
        _streamer = UpstoxLiveStreamer(access_token)
    return _streamer

