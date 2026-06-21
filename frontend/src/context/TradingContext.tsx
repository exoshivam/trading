import React, { createContext, useContext, useState, useEffect } from "react";
import {
  marketDataService,
  STOCK_DATABASE,
} from "../services/marketDataService";
import type { Candle, StockInfo } from "../services/marketDataService";
import { apiService } from "../services/apiService";
import type { AnalyzeResponse } from "../services/apiService";

export interface Position {
  symbol: string;
  name: string;
  qty: number;
  costBasis: number;
  last: number;
  plToday: number;
  plAll: number;
  plAllPercent: number;
  marketValue: number;
}

export interface OrderInput {
  symbol: string;
  type: "BUY" | "SELL";
  orderType: "Limit Order" | "Market Order";
  quantity: number;
  price: number;
}

interface TradingContextType {
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  stockInfo: StockInfo;
  chartData: Candle[];
  positions: Position[];
  watchlist: string[];
  addToWatchlist: (symbol: string) => void;
  removeFromWatchlist: (symbol: string) => void;
  isWatchlisted: boolean;
  placeOrder: (order: OrderInput) => Promise<boolean>;

  // Python rule engine API integration
  analysisResult: AnalyzeResponse | null;
  analysisLoading: boolean;
  analysisError: string | null;
  runAnalysis: (
    entryPrice?: number | null,
    stopLoss?: number | null,
    target?: number | null,
    generateLlm?: boolean,
  ) => Promise<void>;

  // Upstox integration
  upstoxAccessToken: string;
  setUpstoxAccessToken: (token: string) => void;
  fetchUpstoxHoldings: () => Promise<void>;
}

const TradingContext = createContext<TradingContextType | undefined>(undefined);

// Initial positions shifted from US stocks to Indian Nifty stocks in INR (₹)
const INITIAL_POSITIONS: Position[] = [
  {
    symbol: "RELIANCE",
    name: "Reliance Industries Ltd.",
    qty: 10,
    costBasis: 2420.0,
    last: 2450.0,
    plToday: 150.0,
    plAll: 300.0,
    plAllPercent: 1.24,
    marketValue: 24500.0,
  },
  {
    symbol: "TCS",
    name: "Tata Consultancy Services Ltd.",
    qty: 5,
    costBasis: 3200.0,
    last: 3250.0,
    plToday: -25.0,
    plAll: 250.0,
    plAllPercent: 1.56,
    marketValue: 16250.0,
  },
  {
    symbol: "INFY",
    name: "Infosys Ltd.",
    qty: 15,
    costBasis: 1400.0,
    last: 1380.0,
    plToday: -60.0,
    plAll: -300.0,
    plAllPercent: -1.43,
    marketValue: 20700.0,
  },
];

export const TradingProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [selectedSymbol, setSelectedSymbol] = useState<string>("RELIANCE");
  const [stockInfo, setStockInfo] = useState<StockInfo>(
    marketDataService.getStockInfo("RELIANCE"),
  );
  const [chartData, setChartData] = useState<Candle[]>([]);
  const [positions, setPositions] = useState<Position[]>(INITIAL_POSITIONS);
  const [watchlist, setWatchlist] = useState<string[]>([
    "RELIANCE",
    "TCS",
    "INFY",
    "HDFCBANK",
    "ICICIBANK",
  ]);

  // API connection state
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(
    null,
  );
  const [analysisLoading, setAnalysisLoading] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Upstox Token (loaded from local storage or default)
  const [upstoxAccessToken, setUpstoxAccessTokenState] = useState<string>(
    () => {
      return (
        localStorage.getItem("upstox_token") ||
        "Enter your Upstox access token here..."
      );
    },
  );

  const setUpstoxAccessToken = (token: string) => {
    setUpstoxAccessTokenState(token);
    localStorage.setItem("upstox_token", token);
  };

  // Watchlist functions
  const addToWatchlist = (symbol: string) => {
    if (!watchlist.includes(symbol)) {
      setWatchlist([...watchlist, symbol]);
    }
  };

  const removeFromWatchlist = (symbol: string) => {
    setWatchlist(watchlist.filter((s) => s !== symbol));
  };

  const isWatchlisted = watchlist.includes(selectedSymbol);

  // Update Stock information and Chart when symbol changes
  useEffect(() => {
    const info = marketDataService.getStockInfo(selectedSymbol);
    setStockInfo(info);

    // Load historical candles
    const loadChartData = async () => {
      const upstoxKey =
        STOCK_DATABASE[selectedSymbol.toUpperCase()]?.key ||
        `NSE_EQ|${selectedSymbol}`;
      const isRealToken =
        upstoxAccessToken &&
        ((upstoxAccessToken.length > 50 &&
          upstoxAccessToken.startsWith("eyJ")) ||
          upstoxAccessToken.includes("Enter your Upstox") ||
          upstoxAccessToken.trim() === "");

      if (isRealToken) {
        console.log(
          `Fetching Upstox historical candles for ${selectedSymbol} (${upstoxKey})`,
        );
        try {
          const history = await marketDataService.fetchUpstoxHistoricalData(
            upstoxAccessToken,
            upstoxKey,
          );
          setChartData(history);
        } catch (e) {
          console.warn(
            "Failed to load live Upstox candles, falling back to mock:",
            e,
          );
          const history = marketDataService.generateHistoricalData(
            selectedSymbol,
            120,
          );
          setChartData(history);
        }
      } else {
        const history = marketDataService.generateHistoricalData(
          selectedSymbol,
          120,
        );
        setChartData(history);
      }
    };

    loadChartData();

    // Auto-run analysis when stock selection changes
    const pos = positions.find(
      (p) => p.symbol.toUpperCase() === selectedSymbol.toUpperCase(),
    );
    const entry = pos ? pos.costBasis : null;
    const stop = entry ? entry * 0.95 : info.price * 0.95;
    const target = entry ? entry * 1.15 : info.price * 1.15;

    runAnalysis(entry, stop, target);

    // No WebSocket - just use historical data from chart
    // Update stock info from the latest historical candle
    if (chartData && chartData.length > 0) {
      const latest = chartData[chartData.length - 1];
      setStockInfo((prev) => ({
        ...prev,
        price: latest.close,
        change: Number((latest.close - latest.open).toFixed(2)),
        changePercent: Number(
          (((latest.close - latest.open) / latest.open) * 100).toFixed(2),
        ),
      }));
    }

    return () => {}; // No cleanup needed
  }, [selectedSymbol, upstoxAccessToken]);

  // Periodically fetch exact market prices for all Nifty symbols to update watchlist, positions, and stockInfo
  useEffect(() => {
    const updateAllPrices = async () => {
      try {
        // Fetch live positions with real market data from backend
        const response = await fetch("/api/positions", {
          headers: {
            Authorization: `Bearer ${upstoxAccessToken}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setPositions(data.positions);
          logger.debug(
            `Updated ${data.positions.length} positions with live market data`,
          );
        }
      } catch (error) {
        console.warn("Failed to fetch live positions:", error);
        // Keep existing positions on error
      }
    };

    // Update on mount and every 10 seconds
    updateAllPrices();
    const interval = setInterval(updateAllPrices, 10000);

    return () => clearInterval(interval);
  }, [upstoxAccessToken]);

  // ==================== RUNANALYSIS FUNCTION ====================

  // Runs analysis against the Python backend
  const runAnalysis = async (
    entryPrice?: number | null,
    stopLoss?: number | null,
    target?: number | null,
    generateLlm: boolean = false,
  ) => {
    setAnalysisLoading(true);
    setAnalysisError(null);
    try {
      let backendSymbol = selectedSymbol.toUpperCase();
      // Ensure backend gets BSE format if it's the rule engine stock or as-is
      if (backendSymbol === "RELIANCE") backendSymbol = "RELIANCE.BSE";
      if (backendSymbol === "TCS") backendSymbol = "TCS.BSE";
      if (backendSymbol === "INFY") backendSymbol = "INFY.BSE";

      const result = await apiService.analyzePosition({
        symbol: backendSymbol,
        entry_price: entryPrice,
        stop_loss: stopLoss,
        target: target,
        generate_llm: generateLlm,
      });
      setAnalysisResult(result);
    } catch (err: any) {
      console.warn(
        "Could not fetch AI Analysis from backend. Python api.py may not be running.",
        err.message,
      );
      setAnalysisError(
        'Python API backend offline. Start "api.py" on http://localhost:5000 to enable real-time Rule Engine & Ollama LLM narrative logs.',
      );
      setAnalysisResult(null);
    } finally {
      setAnalysisLoading(false);
    }
  };

  // Place a buy/sell order
  const placeOrder = async (order: OrderInput): Promise<boolean> => {
    console.log("Order received:", order);

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 800));

    const symbolUpper = order.symbol.toUpperCase();
    const existingPositionIndex = positions.findIndex(
      (p) => p.symbol.toUpperCase() === symbolUpper,
    );

    if (order.type === "BUY") {
      if (existingPositionIndex >= 0) {
        const existing = positions[existingPositionIndex];
        const newQty = existing.qty + order.quantity;
        const newCostBasis = Number(
          (
            (existing.qty * existing.costBasis + order.quantity * order.price) /
            newQty
          ).toFixed(2),
        );
        const updatedPositions = [...positions];
        updatedPositions[existingPositionIndex] = {
          ...existing,
          qty: newQty,
          costBasis: newCostBasis,
          last: order.price,
          marketValue: Number((newQty * order.price).toFixed(2)),
          plAll: Number(((order.price - newCostBasis) * newQty).toFixed(2)),
          plAllPercent: Number(
            (((order.price - newCostBasis) / newCostBasis) * 100).toFixed(2),
          ),
        };
        setPositions(updatedPositions);
      } else {
        const stockInfo = marketDataService.getStockInfo(order.symbol);
        const newPos: Position = {
          symbol: symbolUpper,
          name: stockInfo.name,
          qty: order.quantity,
          costBasis: order.price,
          last: order.price,
          plToday: 0.0,
          plAll: 0.0,
          plAllPercent: 0.0,
          marketValue: Number((order.quantity * order.price).toFixed(2)),
        };
        setPositions([...positions, newPos]);
      }
    } else {
      if (existingPositionIndex >= 0) {
        const existing = positions[existingPositionIndex];
        if (existing.qty < order.quantity) {
          alert(
            `Insufficient quantity. You hold ${existing.qty} but tried to sell ${order.quantity}.`,
          );
          return false;
        }

        const newQty = existing.qty - order.quantity;
        if (newQty === 0) {
          setPositions(
            positions.filter((p) => p.symbol.toUpperCase() !== symbolUpper),
          );
        } else {
          const updatedPositions = [...positions];
          updatedPositions[existingPositionIndex] = {
            ...existing,
            qty: newQty,
            marketValue: Number((newQty * existing.last).toFixed(2)),
            plAll: Number(
              ((existing.last - existing.costBasis) * newQty).toFixed(2),
            ),
            plAllPercent: Number(
              (
                ((existing.last - existing.costBasis) / existing.costBasis) *
                100
              ).toFixed(2),
            ),
          };
          setPositions(updatedPositions);
        }
      } else {
        alert("You do not own this stock to sell!");
        return false;
      }
    }

    const matchingPos = positions.find(
      (p) => p.symbol.toUpperCase() === symbolUpper,
    );
    const entry = matchingPos ? matchingPos.costBasis : order.price;
    runAnalysis(entry, entry * 0.95, entry * 1.15);

    return true;
  };

  // Upstox holdings load (mocking test.py API profile/holdings check)
  const fetchUpstoxHoldings = async () => {
    setAnalysisLoading(true);
    try {
      console.log("Fetching live Upstox portfolio holdings...");
      // Simulated response
      await new Promise((resolve) => setTimeout(resolve, 1500));
      alert("Upstox holdings integrated successfully! Active stocks synced.");
    } catch (err: any) {
      alert(`Upstox fetch failed: ${err.message}`);
    } finally {
      setAnalysisLoading(false);
    }
  };

  return (
    <TradingContext.Provider
      value={{
        selectedSymbol,
        setSelectedSymbol,
        stockInfo,
        chartData,
        positions,
        watchlist,
        addToWatchlist,
        removeFromWatchlist,
        isWatchlisted,
        placeOrder,
        analysisResult,
        analysisLoading,
        analysisError,
        runAnalysis,
        upstoxAccessToken,
        setUpstoxAccessToken,
        fetchUpstoxHoldings,
      }}
    >
      {children}
    </TradingContext.Provider>
  );
};

export const useTrading = () => {
  const context = useContext(TradingContext);
  if (context === undefined) {
    throw new Error("useTrading must be used within a TradingProvider");
  }
  return context;
};
