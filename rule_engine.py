"""
Position Doctor - Rule Engine v2
Applies comprehensive technical analysis rules for trading signals
Rule Groups: MA Crossover, RSI, Volume, Combined Confluence
"""

from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple
import pandas as pd
import numpy as np
from enum import Enum


class Signal(Enum):
    """Trading signal types"""
    STRONG_BUY = "STRONG BUY"
    BUY = "BUY"
    BUY_WATCH = "BUY WATCH"
    HOLD = "HOLD"
    CAUTION = "CAUTION"
    SELL = "SELL"
    STRONG_SELL = "STRONG SELL"


@dataclass
class TechnicalIndicators:
    """Container for calculated technical indicators"""
    ma5: float
    ma14: float
    ma20: float
    rsi: float
    current_price: float
    current_open: float
    volume: float
    avg_volume: float
    trend: str  # "bullish", "bearish", "neutral"
    price_history: List[float]
    volume_history: List[float]


@dataclass
class RuleResult:
    """Result from applying a single rule"""
    rule_id: str
    rule_name: str
    group: str
    signal: Signal
    confidence: str  # "HIGH", "MEDIUM", "LOW"
    reasoning: str
    passed: bool


@dataclass
class AnalysisResult:
    """Final analysis result"""
    symbol: str
    final_signal: Signal
    confidence: str
    overall_reasoning: str
    triggered_rules: List[RuleResult]
    indicators: Dict
    health_score: float  # 0-100


class RuleEngine:
    """
    Comprehensive rule engine with 4 rule groups:
    1. MA Crossover Rules (trend direction)
    2. RSI Rules (momentum & divergence)
    3. Volume Rules (confirmation)
    4. Combined Confluence (highest confidence)
    """
    
    def __init__(self):
        self.rules = [
            # Group 1: MA Crossover Rules
            self.rule_ma5_crosses_ma20_up,
            self.rule_ma5_crosses_ma20_down,
            self.rule_ma_alignment,
            self.rule_price_vs_ma20,
            
            # Group 2: RSI Rules
            self.rule_rsi_overbought,
            self.rule_rsi_oversold,
            self.rule_rsi_midline_cross,
            
            # Group 3: Volume Rules
            self.rule_volume_surge_up,
            self.rule_volume_surge_down,
            self.rule_low_volume_rally,
            
            # Group 4: Combined Confluence
            self.rule_triple_buy_confluence,
            self.rule_triple_sell_confluence,
            self.rule_conflicted_signal,
        ]
    
    def analyze_stock(
        self,
        symbol: str,
        current_price: float,
        current_open: float,
        volume: float,
        avg_volume: float,
        price_history: List[float],
        volume_history: List[float],
        position_data: Optional[Dict] = None
    ) -> AnalysisResult:
        """
        Main analysis method
        
        Args:
            symbol: Stock symbol
            current_price: Current stock price (close)
            current_open: Current day open price
            volume: Current day volume
            avg_volume: Average volume (recent)
            price_history: List of past close prices (min 20 elements)
            volume_history: List of past volumes (min 20 elements)
            position_data: Optional dict with {entry_price, stop_loss, target}
        
        Returns:
            AnalysisResult with signal, confidence, and reasoning
        """
        
        # Calculate indicators
        indicators = self._calculate_indicators(
            current_price, current_open, price_history, volume, avg_volume, volume_history
        )
        
        # Apply all rules
        triggered_rules = []
        for rule_func in self.rules:
            result = rule_func(indicators)
            triggered_rules.append(result)
        
        # Determine final signal
        final_signal, confidence, reasoning, health_score = self._synthesize_signals(
            triggered_rules, indicators, position_data
        )
        
        return AnalysisResult(
            symbol=symbol,
            final_signal=final_signal,
            confidence=confidence,
            overall_reasoning=reasoning,
            triggered_rules=triggered_rules,
            indicators={
                'ma5': round(indicators.ma5, 2),
                'ma14': round(indicators.ma14, 2),
                'ma20': round(indicators.ma20, 2),
                'rsi': round(indicators.rsi, 2),
                'current_price': current_price,
                'volume': volume,
                'volume_ratio': round(volume / avg_volume, 2),
                'trend': indicators.trend,
            },
            health_score=health_score,
        )
    
    def _calculate_indicators(
        self,
        current_price: float,
        current_open: float,
        price_history: List[float],
        volume: float,
        avg_volume: float,
        volume_history: List[float]
    ) -> TechnicalIndicators:
        """Calculate all technical indicators"""
        
        # Convert to numpy arrays
        prices = np.array(price_history + [current_price])
        
        # Calculate Moving Averages
        ma5 = np.mean(prices[-5:])
        ma14 = np.mean(prices[-14:])
        ma20 = np.mean(prices[-20:])
        
        # Determine trend
        if ma5 > ma14 > ma20:
            trend = "bullish"
        elif ma5 < ma14 < ma20:
            trend = "bearish"
        else:
            trend = "neutral"
        
        # Calculate RSI
        rsi = self._calculate_rsi(price_history, period=14)
        
        return TechnicalIndicators(
            ma5=ma5,
            ma14=ma14,
            ma20=ma20,
            rsi=rsi,
            current_price=current_price,
            current_open=current_open,
            volume=volume,
            avg_volume=avg_volume,
            trend=trend,
            price_history=list(prices),
            volume_history=volume_history,
        )
    
    def _calculate_rsi(self, prices: List[float], period: int = 14) -> float:
        """Calculate RSI (Relative Strength Index)"""
        prices = np.array(prices[-period-1:])
        
        if len(prices) < 2:
            return 50.0
        
        deltas = np.diff(prices)
        seed = deltas[:period+1]
        
        up = seed[seed >= 0].sum() / period
        down = -seed[seed < 0].sum() / period
        
        rs = up / down if down != 0 else 0
        rsi = 100.0 - (100.0 / (1.0 + rs))
        
        return rsi
    
    # ========================
    # GROUP 1: MA Crossover Rules
    # ========================
    
    def rule_ma5_crosses_ma20_up(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 1.1: Golden Cross (MA5 crosses above MA20 with volume)"""
        prices = indicators.price_history
        
        # Check if MA5 crossed above MA20 (check last 2 candles)
        if len(prices) >= 2:
            prev_ma5 = np.mean(prices[-6:-1])
            prev_ma20 = np.mean(prices[-21:-1])
            curr_ma5 = indicators.ma5
            curr_ma20 = indicators.ma20
            
            ma5_above_ma20 = curr_ma5 > curr_ma20
            was_below = prev_ma5 <= prev_ma20
            volume_confirmed = indicators.volume > 1.2 * indicators.avg_volume
            
            if ma5_above_ma20 and was_below and volume_confirmed:
                strength = "STRONG" if indicators.ma14 > np.mean(indicators.price_history[-15:-1]) else "MEDIUM"
                reasoning = f"Golden Cross: MA5 ({curr_ma5:.2f}) crossed above MA20 ({curr_ma20:.2f}) with {indicators.volume/indicators.avg_volume:.2f}x volume"
                return RuleResult(
                    rule_id="1.1",
                    rule_name="Golden Cross (Bullish)",
                    group="MA Crossover",
                    signal=Signal.BUY if strength == "MEDIUM" else Signal.STRONG_BUY,
                    confidence="HIGH" if strength == "STRONG" else "MEDIUM",
                    reasoning=reasoning,
                    passed=True,
                )
        
        return RuleResult(
            rule_id="1.1",
            rule_name="Golden Cross (Bullish)",
            group="MA Crossover",
            signal=Signal.BUY,
            confidence="HIGH",
            reasoning="Golden Cross not triggered",
            passed=False,
        )
    
    def rule_ma5_crosses_ma20_down(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 1.2: Death Cross (MA5 crosses below MA20 with volume)"""
        prices = indicators.price_history
        
        if len(prices) >= 2:
            prev_ma5 = np.mean(prices[-6:-1])
            prev_ma20 = np.mean(prices[-21:-1])
            curr_ma5 = indicators.ma5
            curr_ma20 = indicators.ma20
            
            ma5_below_ma20 = curr_ma5 < curr_ma20
            was_above = prev_ma5 >= prev_ma20
            volume_confirmed = indicators.volume > 1.2 * indicators.avg_volume
            
            if ma5_below_ma20 and was_above and volume_confirmed:
                strength = "STRONG" if indicators.ma14 < np.mean(indicators.price_history[-15:-1]) else "MEDIUM"
                reasoning = f"Death Cross: MA5 ({curr_ma5:.2f}) crossed below MA20 ({curr_ma20:.2f}) with {indicators.volume/indicators.avg_volume:.2f}x volume"
                return RuleResult(
                    rule_id="1.2",
                    rule_name="Death Cross (Bearish)",
                    group="MA Crossover",
                    signal=Signal.SELL if strength == "MEDIUM" else Signal.STRONG_SELL,
                    confidence="HIGH" if strength == "STRONG" else "MEDIUM",
                    reasoning=reasoning,
                    passed=True,
                )
        
        return RuleResult(
            rule_id="1.2",
            rule_name="Death Cross (Bearish)",
            group="MA Crossover",
            signal=Signal.SELL,
            confidence="HIGH",
            reasoning="Death Cross not triggered",
            passed=False,
        )
    
    def rule_ma_alignment(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 1.3: MA Alignment (Full stacking confirmation)"""
        
        if indicators.ma5 > indicators.ma14 > indicators.ma20:
            reasoning = f"Full bullish alignment: MA5 ({indicators.ma5:.2f}) > MA14 ({indicators.ma14:.2f}) > MA20 ({indicators.ma20:.2f}) — trend intact"
            return RuleResult(
                rule_id="1.3a",
                rule_name="MA Alignment Bullish",
                group="MA Crossover",
                signal=Signal.HOLD,
                confidence="HIGH",
                reasoning=reasoning,
                passed=True,
            )
        
        if indicators.ma5 < indicators.ma14 < indicators.ma20:
            reasoning = f"Full bearish alignment: MA5 ({indicators.ma5:.2f}) < MA14 ({indicators.ma14:.2f}) < MA20 ({indicators.ma20:.2f}) — trend broken"
            return RuleResult(
                rule_id="1.3b",
                rule_name="MA Alignment Bearish",
                group="MA Crossover",
                signal=Signal.SELL,
                confidence="HIGH",
                reasoning=reasoning,
                passed=True,
            )
        
        return RuleResult(
            rule_id="1.3",
            rule_name="MA Alignment",
            group="MA Crossover",
            signal=Signal.HOLD,
            confidence="LOW",
            reasoning="MAs not aligned",
            passed=False,
        )
    
    def rule_price_vs_ma20(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 1.4: Price vs MA20 support/resistance"""
        
        price_above_ma20 = indicators.current_price > indicators.ma20
        distance_to_ma20 = abs(indicators.current_price - indicators.ma20) / indicators.ma20
        
        if price_above_ma20 and distance_to_ma20 < 0.02 and indicators.rsi > 40:
            reasoning = f"Price ({indicators.current_price:.2f}) near MA20 ({indicators.ma20:.2f}) support with RSI {indicators.rsi:.1f} — pullback buy opportunity"
            return RuleResult(
                rule_id="1.4a",
                rule_name="Price Bouncing at MA20",
                group="MA Crossover",
                signal=Signal.BUY,
                confidence="MEDIUM",
                reasoning=reasoning,
                passed=True,
            )
        
        if not price_above_ma20:
            reasoning = f"Price ({indicators.current_price:.2f}) broke below MA20 ({indicators.ma20:.2f}) — support weakening"
            return RuleResult(
                rule_id="1.4b",
                rule_name="Price Below MA20",
                group="MA Crossover",
                signal=Signal.SELL,
                confidence="MEDIUM",
                reasoning=reasoning,
                passed=True,
            )
        
        return RuleResult(
            rule_id="1.4",
            rule_name="Price vs MA20",
            group="MA Crossover",
            signal=Signal.HOLD,
            confidence="LOW",
            reasoning="Price not at critical MA20 level",
            passed=False,
        )
    
    # ========================
    # GROUP 2: RSI Rules
    # ========================
    
    def rule_rsi_overbought(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 2.1: RSI Overbought"""
        
        if indicators.rsi > 80:
            reasoning = f"RSI {indicators.rsi:.1f} extremely overbought — high reversal risk"
            return RuleResult(
                rule_id="2.1a",
                rule_name="RSI Extreme Overbought",
                group="RSI",
                signal=Signal.SELL,
                confidence="HIGH",
                reasoning=reasoning,
                passed=True,
            )
        
        if indicators.rsi > 70:
            reasoning = f"RSI {indicators.rsi:.1f} overbought — book 30-50% profit"
            return RuleResult(
                rule_id="2.1b",
                rule_name="RSI Overbought",
                group="RSI",
                signal=Signal.CAUTION,
                confidence="MEDIUM",
                reasoning=reasoning,
                passed=True,
            )
        
        return RuleResult(
            rule_id="2.1",
            rule_name="RSI Overbought",
            group="RSI",
            signal=Signal.HOLD,
            confidence="LOW",
            reasoning="RSI not overbought",
            passed=False,
        )
    
    def rule_rsi_oversold(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 2.2: RSI Oversold"""
        
        if indicators.rsi < 20:
            reasoning = f"RSI {indicators.rsi:.1f} deeply oversold — high bounce probability"
            return RuleResult(
                rule_id="2.2a",
                rule_name="RSI Deeply Oversold",
                group="RSI",
                signal=Signal.BUY_WATCH,
                confidence="HIGH",
                reasoning=reasoning,
                passed=True,
            )
        
        if indicators.rsi < 30 and indicators.current_price <= indicators.ma20:
            reasoning = f"RSI {indicators.rsi:.1f} oversold near MA20 — potential reversal zone"
            return RuleResult(
                rule_id="2.2b",
                rule_name="RSI Oversold at Support",
                group="RSI",
                signal=Signal.BUY,
                confidence="MEDIUM",
                reasoning=reasoning,
                passed=True,
            )
        
        return RuleResult(
            rule_id="2.2",
            rule_name="RSI Oversold",
            group="RSI",
            signal=Signal.HOLD,
            confidence="LOW",
            reasoning="RSI not oversold",
            passed=False,
        )
    
    def rule_rsi_midline_cross(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 2.4: RSI Crosses 50 midline"""
        
        if len(indicators.price_history) >= 2:
            prev_rsi_approx = self._calculate_rsi(indicators.price_history[:-1], period=14)
            
            rsi_above_50 = indicators.rsi > 50
            was_below_50 = prev_rsi_approx <= 50
            
            if rsi_above_50 and was_below_50 and indicators.ma5 > indicators.ma20:
                reasoning = f"RSI crossed above 50 ({indicators.rsi:.1f}) with bullish MA — momentum turning positive"
                return RuleResult(
                    rule_id="2.4a",
                    rule_name="RSI Crosses Above 50",
                    group="RSI",
                    signal=Signal.BUY,
                    confidence="MEDIUM",
                    reasoning=reasoning,
                    passed=True,
                )
            
            rsi_below_50 = indicators.rsi < 50
            was_above_50 = prev_rsi_approx >= 50
            
            if rsi_below_50 and was_above_50:
                reasoning = f"RSI crossed below 50 ({indicators.rsi:.1f}) — momentum weakening, protect position"
                return RuleResult(
                    rule_id="2.4b",
                    rule_name="RSI Crosses Below 50",
                    group="RSI",
                    signal=Signal.CAUTION,
                    confidence="MEDIUM",
                    reasoning=reasoning,
                    passed=True,
                )
        
        return RuleResult(
            rule_id="2.4",
            rule_name="RSI Midline Cross",
            group="RSI",
            signal=Signal.HOLD,
            confidence="LOW",
            reasoning="RSI not crossing midline",
            passed=False,
        )
    
    # ========================
    # GROUP 3: Volume Rules
    # ========================
    
    def rule_volume_surge_up(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 3.1: Volume surge on up-move"""
        
        is_green = indicators.current_price > indicators.current_open
        volume_surge = indicators.volume > 1.5 * indicators.avg_volume
        price_above_ma5 = indicators.current_price > indicators.ma5
        
        if is_green and volume_surge and price_above_ma5:
            reasoning = f"Green candle ({indicators.current_price:.2f}) > open ({indicators.current_open:.2f}) with {indicators.volume/indicators.avg_volume:.2f}x volume — strong buying confirmed"
            return RuleResult(
                rule_id="3.1",
                rule_name="Volume Surge on Up-move",
                group="Volume",
                signal=Signal.HOLD,
                confidence="HIGH",
                reasoning=reasoning,
                passed=True,
            )
        
        return RuleResult(
            rule_id="3.1",
            rule_name="Volume Surge on Up-move",
            group="Volume",
            signal=Signal.HOLD,
            confidence="LOW",
            reasoning="No bullish volume surge",
            passed=False,
        )
    
    def rule_volume_surge_down(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 3.2: Volume surge on down-move"""
        
        is_red = indicators.current_price < indicators.current_open
        volume_surge = indicators.volume > 1.5 * indicators.avg_volume
        
        if is_red and volume_surge:
            reasoning = f"Red candle ({indicators.current_price:.2f}) < open ({indicators.current_open:.2f}) with {indicators.volume/indicators.avg_volume:.2f}x volume — high-volume selling, institutional exit likely"
            return RuleResult(
                rule_id="3.2",
                rule_name="Volume Surge on Down-move",
                group="Volume",
                signal=Signal.SELL,
                confidence="HIGH",
                reasoning=reasoning,
                passed=True,
            )
        
        return RuleResult(
            rule_id="3.2",
            rule_name="Volume Surge on Down-move",
            group="Volume",
            signal=Signal.SELL,
            confidence="LOW",
            reasoning="No bearish volume surge",
            passed=False,
        )
    
    def rule_low_volume_rally(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 3.3: Low volume rally warning"""
        
        is_green = indicators.current_price > indicators.current_open
        low_volume = indicators.volume < 0.7 * indicators.avg_volume
        
        if is_green and low_volume:
            reasoning = f"Rally on weak volume ({indicators.volume/indicators.avg_volume:.2f}x avg) — not confirmed, trail stop-loss"
            return RuleResult(
                rule_id="3.3",
                rule_name="Low Volume Rally",
                group="Volume",
                signal=Signal.CAUTION,
                confidence="MEDIUM",
                reasoning=reasoning,
                passed=True,
            )
        
        return RuleResult(
            rule_id="3.3",
            rule_name="Low Volume Rally",
            group="Volume",
            signal=Signal.HOLD,
            confidence="LOW",
            reasoning="Rally has adequate volume",
            passed=False,
        )
    
    # ========================
    # GROUP 4: Combined Confluence
    # ========================
    
    def rule_triple_buy_confluence(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 4.1: Triple BUY Confluence"""
        
        conditions = {
            "ma_bullish": indicators.ma5 > indicators.ma14 > indicators.ma20,
            "rsi_optimal": 50 <= indicators.rsi <= 65,
            "volume_confirmed": indicators.volume > 1.2 * indicators.avg_volume,
            "price_above_ma20": indicators.current_price > indicators.ma20,
        }
        
        all_passed = all(conditions.values())
        
        if all_passed:
            reasoning = (
                f"Triple BUY Confluence: MA bullish (MA5: {indicators.ma5:.2f} > MA14: {indicators.ma14:.2f} > MA20: {indicators.ma20:.2f}), "
                f"RSI optimal ({indicators.rsi:.1f}), "
                f"Volume confirmed ({indicators.volume/indicators.avg_volume:.2f}x), "
                f"Price > MA20 ({indicators.current_price:.2f} > {indicators.ma20:.2f})"
            )
            return RuleResult(
                rule_id="4.1",
                rule_name="Triple BUY Confluence",
                group="Combined Confluence",
                signal=Signal.STRONG_BUY,
                confidence="HIGH",
                reasoning=reasoning,
                passed=True,
            )
        
        return RuleResult(
            rule_id="4.1",
            rule_name="Triple BUY Confluence",
            group="Combined Confluence",
            signal=Signal.STRONG_BUY,
            confidence="HIGH",
            reasoning=f"Failed conditions: {[k for k, v in conditions.items() if not v]}",
            passed=False,
        )
    
    def rule_triple_sell_confluence(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 4.2: Triple SELL Confluence"""
        
        conditions = {
            "ma_bearish": indicators.ma5 < indicators.ma14 < indicators.ma20,
            "rsi_weak": indicators.rsi < 50,
            "volume_confirmed": indicators.volume > 1.2 * indicators.avg_volume,
        }
        
        all_passed = all(conditions.values())
        
        if all_passed:
            reasoning = (
                f"Triple SELL Confluence: MA bearish (MA5: {indicators.ma5:.2f} < MA14: {indicators.ma14:.2f} < MA20: {indicators.ma20:.2f}), "
                f"RSI weak ({indicators.rsi:.1f}), "
                f"Volume confirmed ({indicators.volume/indicators.avg_volume:.2f}x) — high exit urgency"
            )
            return RuleResult(
                rule_id="4.2",
                rule_name="Triple SELL Confluence",
                group="Combined Confluence",
                signal=Signal.STRONG_SELL,
                confidence="HIGH",
                reasoning=reasoning,
                passed=True,
            )
        
        return RuleResult(
            rule_id="4.2",
            rule_name="Triple SELL Confluence",
            group="Combined Confluence",
            signal=Signal.STRONG_SELL,
            confidence="HIGH",
            reasoning=f"Failed conditions: {[k for k, v in conditions.items() if not v]}",
            passed=False,
        )
    
    def rule_conflicted_signal(self, indicators: TechnicalIndicators) -> RuleResult:
        """Rule 4.3: Conflicted Signal (HOLD)"""
        
        ma_bullish = indicators.ma5 > indicators.ma14 > indicators.ma20
        rsi_overbought = indicators.rsi > 70
        low_volume = indicators.volume < indicators.avg_volume
        
        if ma_bullish and rsi_overbought and low_volume:
            reasoning = (
                f"Conflicted Signal: Trend bullish but RSI overbought ({indicators.rsi:.1f}) "
                f"and volume weak ({indicators.volume/indicators.avg_volume:.2f}x) — hold, tighten stop"
            )
            return RuleResult(
                rule_id="4.3",
                rule_name="Conflicted Signal",
                group="Combined Confluence",
                signal=Signal.HOLD,
                confidence="MEDIUM",
                reasoning=reasoning,
                passed=True,
            )
        
        return RuleResult(
            rule_id="4.3",
            rule_name="Conflicted Signal",
            group="Combined Confluence",
            signal=Signal.HOLD,
            confidence="MEDIUM",
            reasoning="No conflicted signals detected",
            passed=False,
        )
    
    def _synthesize_signals(
        self,
        triggered_rules: List[RuleResult],
        indicators: TechnicalIndicators,
        position_data: Optional[Dict] = None
    ) -> tuple[Signal, str, str, float]:
        """
        Synthesize multiple rule results into final signal
        Priority: STRONG_BUY/STRONG_SELL > BUY/SELL > CAUTION > HOLD
        
        Args:
            triggered_rules: List of rule results
            indicators: Technical indicators
            position_data: Optional position data for P&L calculation
        """
        
        # Count passed rules by type
        strong_buys = [r for r in triggered_rules if r.passed and r.signal == Signal.STRONG_BUY]
        strong_sells = [r for r in triggered_rules if r.passed and r.signal == Signal.STRONG_SELL]
        buys = [r for r in triggered_rules if r.passed and r.signal == Signal.BUY]
        sells = [r for r in triggered_rules if r.passed and r.signal == Signal.SELL]
        buy_watches = [r for r in triggered_rules if r.passed and r.signal == Signal.BUY_WATCH]
        cautions = [r for r in triggered_rules if r.passed and r.signal == Signal.CAUTION]
        holds = [r for r in triggered_rules if r.passed and r.signal == Signal.HOLD]
        
        # Priority-based synthesis
        if strong_buys:
            health_score = 85.0
            reasoning = strong_buys[0].reasoning
            return Signal.STRONG_BUY, "HIGH", reasoning, health_score
        
        if strong_sells:
            health_score = 15.0
            reasoning = strong_sells[0].reasoning
            return Signal.STRONG_SELL, "HIGH", reasoning, health_score
        
        if len(buys) >= 2 or (len(buys) >= 1 and len(buy_watches) >= 1):
            health_score = 70.0
            reasoning = f"Multiple buy signals: {', '.join([r.rule_name for r in buys[:2]])}"
            return Signal.BUY, "MEDIUM", reasoning, health_score
        
        if len(sells) >= 2:
            health_score = 30.0
            reasoning = f"Multiple sell signals: {', '.join([r.rule_name for r in sells[:2]])}"
            return Signal.SELL, "MEDIUM", reasoning, health_score
        
        if buy_watches:
            health_score = 60.0
            reasoning = buy_watches[0].reasoning
            return Signal.BUY_WATCH, "MEDIUM", reasoning, health_score
        
        if cautions:
            health_score = 45.0
            reasoning = cautions[0].reasoning
            return Signal.CAUTION, "MEDIUM", reasoning, health_score
        
        # Default: weak signal
        health_score = self._calculate_health_score(indicators, position_data)
        reasoning = f"No high-confidence rules triggered. Trend: {indicators.trend}"
        return Signal.HOLD, "LOW", reasoning, health_score
    
    def _calculate_health_score(self, indicators: TechnicalIndicators, position_data: Optional[Dict] = None) -> float:
        """
        Calculate position health score (0-100)
        Factors: 
          - Technical: trend strength, RSI, volume
          - Position: P&L, distance to stop/target, risk-reward ratio
        
        Args:
            indicators: Technical indicators
            position_data: Optional dict with {entry_price, stop_loss, target}
        """
        score = 50.0
        
        # ==================== TECHNICAL COMPONENT ====================
        
        # Trend component (±15 points)
        if indicators.trend == "bullish":
            score += 15
        elif indicators.trend == "bearish":
            score -= 15
        
        # RSI component (±10-15 points)
        if 45 <= indicators.rsi <= 55:
            score += 0
        elif 50 <= indicators.rsi <= 65:
            score += 15
        elif indicators.rsi > 70:
            score -= 10
        elif indicators.rsi < 30:
            score -= 10
        elif 30 <= indicators.rsi < 50:
            score -= 15
        
        # Volume component (±15 points)
        volume_ratio = indicators.volume / indicators.avg_volume
        if volume_ratio > 1.5:
            score += 15
        elif volume_ratio > 1.2:
            score += 10
        elif volume_ratio < 0.7:
            score -= 10
        
        # ==================== POSITION COMPONENT ====================
        
        if position_data:
            try:
                entry_price = float(position_data.get('entry_price', 0))
                stop_loss = float(position_data.get('stop_loss', 0))
                target = float(position_data.get('target', 0))
                current = indicators.current_price
                
                if entry_price > 0 and stop_loss > 0 and target > 0:
                    # P&L calculation
                    pnl_pct = ((current - entry_price) / entry_price * 100) if entry_price else 0
                    
                    # Distance to stop/target (as % of current price)
                    dist_to_stop_pct = ((current - stop_loss) / current * 100) if current > 0 else 0
                    dist_to_target_pct = ((target - current) / current * 100) if current > 0 else 0
                    
                    # Risk-Reward ratio
                    reward = abs(target - entry_price)
                    risk = abs(entry_price - stop_loss)
                    risk_reward_ratio = (reward / risk) if risk > 0 else 0
                    
                    # P&L Impact (±20 points)
                    if pnl_pct > 5:
                        score += 15  # Profitable, good momentum
                    elif pnl_pct > 0:
                        score += 8
                    elif pnl_pct > -3:
                        score += 2
                    elif pnl_pct > -5:
                        score -= 5
                    else:
                        score -= 15  # Heavy loss
                    
                    # Distance to Stop-Loss Impact (±15 points)
                    if dist_to_stop_pct > 10:
                        score += 10  # Safe distance from stop
                    elif dist_to_stop_pct > 5:
                        score += 5
                    elif dist_to_stop_pct > 2:
                        score -= 5  # Close to stop
                    else:
                        score -= 15  # Very close to stop
                    
                    # Risk-Reward Impact (±10 points)
                    if risk_reward_ratio > 2:
                        score += 10  # Excellent risk-reward
                    elif risk_reward_ratio > 1.5:
                        score += 5
                    elif risk_reward_ratio < 1:
                        score -= 10  # Risk > Reward (bad setup)
            
            except (TypeError, ValueError):
                pass  # Position data invalid, skip P&L calculation
        
        return max(0, min(100, score))
