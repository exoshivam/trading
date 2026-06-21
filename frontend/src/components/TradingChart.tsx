import { useState, useRef, useEffect } from "react";
import { useTrading } from "../context/TradingContext";
import { marketDataService, getUpstoxKey } from "../services/marketDataService";
import { apiService } from "../services/apiService";
import type { StockInfo } from "../services/marketDataService";
import {
  Heart,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  BarChart2,
  Eye,
  HelpCircle,
  PenTool,
  Type,
  Activity,
  AlertCircle,
  Loader,
  Settings,
} from "lucide-react";

export const TradingChart = () => {
  const {
    selectedSymbol,
    setSelectedSymbol,
    stockInfo,
    chartData,
    addToWatchlist,
    removeFromWatchlist,
    isWatchlisted,
    upstoxAccessToken,
  } = useTrading();

  const [activeTab, setActiveTab] = useState<"Chart" | "Earnings" | "Options">(
    "Chart",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<StockInfo[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [activeTool, setActiveTool] = useState<string>("cursor");
  const [timeframe, setTimeframe] = useState<
    "1D" | "5D" | "1M" | "3M" | "6M" | "1Y"
  >("3M");

  // Candle configuration state
  const [candleUnit, setCandleUnit] = useState<
    "minutes" | "hours" | "days" | "weeks" | "months"
  >("days");
  const [candleInterval, setCandleInterval] = useState<string>("1");
  const [customCandles, setCustomCandles] = useState<any[]>([]);
  const [isLoadingCustomCandles, setIsLoadingCustomCandles] = useState(false);
  const [candleLoadError, setCandleLoadError] = useState<string | null>(null);

  // Data loading states
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [chartError, setChartError] = useState<string | null>(null);

  // UI state
  const [showCandleSettings, setShowCandleSettings] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const candleSettingsRef = useRef<HTMLDivElement>(null);

  // Close search suggestions on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close candle settings on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        candleSettingsRef.current &&
        !candleSettingsRef.current.contains(event.target as Node)
      ) {
        setShowCandleSettings(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch custom candles when unit/interval changes
  useEffect(() => {
    const fetchCustomCandles = async () => {
      if (!upstoxAccessToken || upstoxAccessToken.includes("Enter your")) {
        // No valid token, use default chartData
        setCustomCandles([]);
        setCandleLoadError(null);
        return;
      }

      setIsLoadingCustomCandles(true);
      setCandleLoadError(null);

      try {
        // Get instrument key for selected symbol
        const upstoxKey =
          getUpstoxKey(selectedSymbol) || `NSE_EQ|${selectedSymbol}`;

        // Calculate date range based on unit and how many candles we want
        const now = new Date();
        let toDate = now.toISOString().split("T")[0];
        let fromDate: string;

        // Estimate date range needed
        if (candleUnit === "minutes") {
          // For intraday, get last 1 day
          fromDate = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0];
        } else if (candleUnit === "hours") {
          // For hourly, get last 7 days
          fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0];
        } else if (candleUnit === "days") {
          // For daily, get last 6 months
          fromDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0];
        } else if (candleUnit === "weeks") {
          // For weekly, get last 2 years
          fromDate = new Date(now.getTime() - 730 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0];
        } else {
          // For monthly, get last 5 years
          fromDate = new Date(now.getTime() - 1825 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0];
        }

        console.log(
          `📊 Fetching ${candleInterval} ${candleUnit} candles for ${selectedSymbol}...`,
        );

        const candles = await apiService.fetchHistoricalCandles(
          upstoxAccessToken,
          upstoxKey,
          candleUnit,
          candleInterval,
          toDate,
          fromDate,
        );

        // Convert to chart format
        const chartCandles = candles.map((c) => ({
          time: c.timestamp.split("T")[0],
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume,
        }));

        console.log(
          `✓ Fetched ${chartCandles.length} ${candleInterval} ${candleUnit} candles`,
        );
        setCustomCandles(chartCandles);
      } catch (error) {
        console.error("Failed to fetch custom candles:", error);
        setCandleLoadError(
          error instanceof Error
            ? error.message
            : "Failed to fetch candles with selected interval",
        );
        setCustomCandles([]);
      } finally {
        setIsLoadingCustomCandles(false);
      }
    };

    fetchCustomCandles();
  }, [candleUnit, candleInterval, selectedSymbol, upstoxAccessToken]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.trim()) {
      setSuggestions(marketDataService.searchSymbols(val));
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSelectSymbol = (symbol: string) => {
    setSelectedSymbol(symbol);
    setSearchQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const handleFavoriteToggle = () => {
    if (isWatchlisted) {
      removeFromWatchlist(selectedSymbol);
    } else {
      addToWatchlist(selectedSymbol);
    }
  };

  // SVG Chart Dimensions & Computations
  const width = 800;
  const height = 380;
  const paddingRight = 60;
  const paddingBottom = 25;
  const chartWidth = width - paddingRight;
  const chartHeight = height - paddingBottom;
  const volumeHeight = 60;

  // Determine which candles to use (custom or default)
  const candles = customCandles.length > 0 ? customCandles : chartData;
  const candleTypeDisplay =
    customCandles.length > 0 ? `${candleInterval}-${candleUnit}` : "Daily (1D)";

  // Filter candles based on timeframe
  const getFilteredData = () => {
    if (!candles || candles.length === 0) return [];
    // If using custom candles, don't apply timeframe filter (use all)
    if (customCandles.length > 0) {
      return candles;
    }
    // Otherwise, apply timeframe filter for default daily data
    switch (timeframe) {
      case "1D":
        return candles.slice(-10);
      case "5D":
        return candles.slice(-20);
      case "1M":
        return candles.slice(-30);
      case "3M":
        return candles.slice(-60);
      case "6M":
        return candles.slice(-90);
      case "1Y":
        return candles;
      default:
        return candles.slice(-60);
    }
  };

  const visibleCandles = getFilteredData();
  const numCandles = visibleCandles.length;

  // Find min/max values for scaling
  const highs = visibleCandles.map((c) => c.high);
  const lows = visibleCandles.map((c) => c.low);
  const maxPrice = Math.max(...highs, 1);
  const minPrice = Math.min(...lows, 0);
  const priceRange = maxPrice - minPrice;

  // Pad price range by 5% on top and bottom
  const paddedMinPrice = Math.max(0, minPrice - priceRange * 0.05);
  const paddedMaxPrice = maxPrice + priceRange * 0.05;
  const paddedPriceRange = paddedMaxPrice - paddedMinPrice;

  const maxVolume = Math.max(...visibleCandles.map((c) => c.volume), 1);

  // Helper: map price coordinate to SVG y
  const getPriceY = (price: number) => {
    return (
      chartHeight -
      ((price - paddedMinPrice) / paddedPriceRange) * (chartHeight - 40) -
      20
    );
  };

  // Helper: map volume coordinate to SVG y
  const getVolumeY = (volume: number) => {
    return height - paddingBottom - (volume / maxVolume) * volumeHeight;
  };

  // Helper: map candle index to SVG x
  const getCandleX = (index: number) => {
    const candleWidth = chartWidth / numCandles;
    return index * candleWidth + candleWidth / 2;
  };

  // Dynamic values based on hover or last index
  const activeIndex =
    hoveredIndex !== null ? hoveredIndex : visibleCandles.length - 1;
  const activeCandle = visibleCandles[activeIndex];

  const priceColor = stockInfo.change >= 0 ? "#00b074" : "#ff4d4d";

  return (
    <div
      className="card-premium animate-fade-in"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        overflow: "visible",
      }}
    >
      {/* Top Header Row of Chart */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid #f1f5f9",
          paddingBottom: "12px",
        }}
      >
        {/* Left Side: Tabs */}
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={() => setActiveTab("Chart")}
            className={`tab-btn ${activeTab === "Chart" ? "active" : ""}`}
            style={{ display: "flex", alignItems: "center", gap: "6px" }}
          >
            <BarChart2 size={16} /> Chart
          </button>
          <button
            onClick={() => setActiveTab("Earnings")}
            className={`tab-btn ${activeTab === "Earnings" ? "active" : ""}`}
          >
            Earnings
          </button>
          <button
            onClick={() => setActiveTab("Options")}
            className={`tab-btn ${activeTab === "Options" ? "active" : ""}`}
          >
            Options
          </button>
        </div>

        {/* Right Side: Search and Favorites */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            onClick={handleFavoriteToggle}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: isWatchlisted ? "#ff4d4d" : "#94a3b8",
              transition: "transform 0.15s ease",
              padding: "6px",
            }}
            onMouseDown={(e) =>
              (e.currentTarget.style.transform = "scale(0.9)")
            }
            onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
          >
            <Heart size={20} fill={isWatchlisted ? "#ff4d4d" : "transparent"} />
          </button>

          {/* Search box with suggestion dropdown */}
          <div
            ref={searchRef}
            className="search-container"
            style={{ width: "220px" }}
          >
            <Search size={16} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search ticker..."
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={() => searchQuery.trim() && setShowSuggestions(true)}
            />

            {showSuggestions && suggestions.length > 0 && (
              <div
                style={{
                  position: "absolute",
                  top: "42px",
                  left: 0,
                  right: 0,
                  backgroundColor: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                  zIndex: 100,
                  maxHeight: "220px",
                  overflowY: "auto",
                }}
              >
                {suggestions.map((item) => (
                  <div
                    key={item.symbol}
                    onClick={() => handleSelectSymbol(item.symbol)}
                    style={{
                      padding: "10px 16px",
                      cursor: "pointer",
                      borderBottom: "1px solid #f1f5f9",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "13px",
                    }}
                    onMouseOver={(e) =>
                      (e.currentTarget.style.backgroundColor = "#f8fafc")
                    }
                    onMouseOut={(e) =>
                      (e.currentTarget.style.backgroundColor = "transparent")
                    }
                  >
                    <div>
                      <span style={{ fontWeight: 600, color: "#0f172a" }}>
                        {item.symbol}
                      </span>
                      <span
                        style={{
                          marginLeft: "8px",
                          color: "#64748b",
                          fontSize: "11px",
                        }}
                      >
                        {item.name}
                      </span>
                    </div>
                    <span
                      style={{
                        fontWeight: 600,
                        color: item.change >= 0 ? "#00b074" : "#ff4d4d",
                      }}
                    >
                      ₹{item.price.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Candlestick OHLC Info Row */}
      {activeTab === "Chart" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <h2
                style={{ fontSize: "20px", fontWeight: 700, color: "#0f172a" }}
              >
                {stockInfo.name}
              </h2>
              <span
                style={{ fontSize: "12px", color: "#64748b", fontWeight: 500 }}
              >
                {stockInfo.symbol} • Interactive Daily Chart
              </span>
            </div>

            <div
              style={{
                display: "flex",
                gap: "16px",
                fontSize: "13px",
                color: "#64748b",
              }}
            >
              {activeCandle ? (
                <>
                  <span>
                    O{" "}
                    <strong style={{ color: "#0f172a" }}>
                      {activeCandle.open.toFixed(2)}
                    </strong>
                  </span>
                  <span>
                    H{" "}
                    <strong style={{ color: "#0f172a" }}>
                      {activeCandle.high.toFixed(2)}
                    </strong>
                  </span>
                  <span>
                    L{" "}
                    <strong style={{ color: "#0f172a" }}>
                      {activeCandle.low.toFixed(2)}
                    </strong>
                  </span>
                  <span>
                    C{" "}
                    <strong style={{ color: "#0f172a" }}>
                      {activeCandle.close.toFixed(2)}
                    </strong>
                  </span>
                  <span>
                    Vol{" "}
                    <strong style={{ color: "#0f172a" }}>
                      {(activeCandle.volume / 1000000).toFixed(3)}M
                    </strong>
                  </span>
                </>
              ) : (
                <span>Loading values...</span>
              )}
            </div>
          </div>

          {/* Current Live Stock Stats */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginTop: "4px",
            }}
          >
            <span
              style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a" }}
            >
              ₹{stockInfo.price.toFixed(2)}
            </span>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                fontWeight: 600,
                color: priceColor,
                backgroundColor: stockInfo.change >= 0 ? "#e6f7f1" : "#fff1f2",
                padding: "2px 8px",
                borderRadius: "6px",
                fontSize: "14px",
              }}
            >
              {stockInfo.change >= 0 ? (
                <ArrowUpRight size={14} style={{ marginRight: "2px" }} />
              ) : (
                <ArrowDownRight size={14} style={{ marginRight: "2px" }} />
              )}
              {stockInfo.change >= 0 ? "+" : ""}
              {stockInfo.change.toFixed(2)} (
              {stockInfo.changePercent.toFixed(2)}%)
            </span>
            <span style={{ color: "#94a3b8", fontSize: "13px" }}>
              Vol: {stockInfo.volume}
            </span>
          </div>
        </div>
      )}

      {/* Main Chart Section with Left Toolbar & Center Canvas */}
      {activeTab === "Chart" ? (
        <div
          style={{
            display: "flex",
            gap: "12px",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            overflow: "hidden",
            backgroundColor: "#ffffff",
          }}
        >
          {/* Left Toolbar */}
          <div
            style={{
              width: "45px",
              backgroundColor: "#ffffff",
              borderRight: "1px solid #e2e8f0",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              padding: "12px 0",
              gap: "14px",
            }}
          >
            {[
              { id: "cursor", icon: <Activity size={18} />, label: "Cursor" },
              { id: "line", icon: <PenTool size={18} />, label: "Draw Line" },
              { id: "text", icon: <Type size={18} />, label: "Add Text" },
              {
                id: "indicator",
                icon: <BarChart2 size={18} />,
                label: "Indicators",
              },
              { id: "view", icon: <Eye size={18} />, label: "Visibility" },
              { id: "help", icon: <HelpCircle size={18} />, label: "Help" },
            ].map((tool) => (
              <button
                key={tool.id}
                onClick={() => setActiveTool(tool.id)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: activeTool === tool.id ? "#00b074" : "#64748b",
                  backgroundColor:
                    activeTool === tool.id ? "#e6f7f1" : "transparent",
                  padding: "6px",
                  borderRadius: "6px",
                  transition: "all 0.15s ease",
                }}
                title={tool.label}
              >
                {tool.icon}
              </button>
            ))}
          </div>

          {/* SVG Canvas Area */}
          <div
            ref={chartContainerRef}
            style={{
              flex: 1,
              padding: "16px 8px 8px 8px",
              position: "relative",
              cursor: "crosshair",
              overflow: "hidden",
            }}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <svg
              width="100%"
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              onMouseMove={(e) => {
                if (!chartContainerRef.current) return;
                const rect = chartContainerRef.current.getBoundingClientRect();
                const x = e.clientX - rect.left - 45; // account for toolbar
                const candleWidth = chartWidth / numCandles;
                const idx = Math.min(
                  numCandles - 1,
                  Math.max(0, Math.floor(x / candleWidth)),
                );
                setHoveredIndex(idx);
              }}
            >
              {/* Horizontal Gridlines & Price Scales */}
              {[4, 3, 2, 1, 0].map((ratio) => {
                const gridPrice =
                  paddedMinPrice + (ratio / 4) * paddedPriceRange;
                const y = getPriceY(gridPrice);
                return (
                  <g key={ratio}>
                    <line
                      x1={0}
                      y1={y}
                      x2={chartWidth}
                      y2={y}
                      stroke="#f1f5f9"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={chartWidth + 6}
                      y={y + 4}
                      fill="#94a3b8"
                      fontSize="10"
                      fontWeight="500"
                    >
                      {gridPrice.toFixed(0)}
                    </text>
                  </g>
                );
              })}

              {/* Vertical Date Gridlines (every ~10 candles) */}
              {visibleCandles.map((c, idx) => {
                if (idx % 10 !== 0) return null;
                const x = getCandleX(idx);
                // format YYYY-MM-DD to DD MMM
                const d = new Date(c.time);
                const label = d.toLocaleDateString("en-US", {
                  day: "numeric",
                  month: "short",
                });
                return (
                  <g key={idx}>
                    <line
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={chartHeight}
                      stroke="#f8fafc"
                    />
                    <text
                      x={x}
                      y={height - 6}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="9"
                      fontWeight="500"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}

              {/* Draw Candlesticks & Volume Bars */}
              {visibleCandles.map((c, idx) => {
                const x = getCandleX(idx);
                const openY = getPriceY(c.open);
                const closeY = getPriceY(c.close);
                const highY = getPriceY(c.high);
                const lowY = getPriceY(c.low);

                const isGreen = c.close >= c.open;
                const candleColor = isGreen ? "#00b074" : "#ff4d4d";

                const candleWidth = chartWidth / numCandles;
                const bodyWidth = Math.max(2, candleWidth * 0.7);
                const bodyHeight = Math.max(1, Math.abs(openY - closeY));

                // Volume bars
                const volY = getVolumeY(c.volume);
                const volHeight = height - paddingBottom - volY;

                return (
                  <g key={idx}>
                    {/* Shadow Wick Line */}
                    <line
                      x1={x}
                      y1={highY}
                      x2={x}
                      y2={lowY}
                      stroke={candleColor}
                      strokeWidth="1.5"
                    />

                    {/* Real Candle Body */}
                    <rect
                      x={x - bodyWidth / 2}
                      y={Math.min(openY, closeY)}
                      width={bodyWidth}
                      height={bodyHeight}
                      fill={candleColor}
                      rx={1}
                    />

                    {/* Volume Bar */}
                    <rect
                      x={x - bodyWidth / 2}
                      y={volY}
                      width={bodyWidth}
                      height={volHeight}
                      fill={candleColor}
                      opacity={hoveredIndex === idx ? 0.35 : 0.18}
                    />
                  </g>
                );
              })}

              {/* Dotted line showing latest stock price */}
              <line
                x1={0}
                y1={getPriceY(stockInfo.price)}
                x2={chartWidth}
                y2={getPriceY(stockInfo.price)}
                stroke={priceColor}
                strokeWidth="1"
                strokeDasharray="2 3"
              />
              <rect
                x={chartWidth}
                y={getPriceY(stockInfo.price) - 9}
                width={paddingRight}
                height={18}
                fill={priceColor}
                rx={3}
              />
              <text
                x={chartWidth + 6}
                y={getPriceY(stockInfo.price) + 4}
                fill="#ffffff"
                fontSize="9"
                fontWeight="700"
              >
                {stockInfo.price.toFixed(2)}
              </text>

              {/* Hover Crosshair dashed lines */}
              {hoveredIndex !== null && (
                <g>
                  {/* Vertical coordinate line */}
                  <line
                    x1={getCandleX(hoveredIndex)}
                    y1={0}
                    x2={getCandleX(hoveredIndex)}
                    y2={chartHeight}
                    stroke="#64748b"
                    strokeWidth="0.8"
                    strokeDasharray="4 4"
                  />
                  {/* Horizontal coordinate line */}
                  <line
                    x1={0}
                    y1={getPriceY(visibleCandles[hoveredIndex].close)}
                    x2={chartWidth}
                    y2={getPriceY(visibleCandles[hoveredIndex].close)}
                    stroke="#64748b"
                    strokeWidth="0.8"
                    strokeDasharray="4 4"
                  />
                  {/* Axis label at hovered crosshair price */}
                  <rect
                    x={chartWidth}
                    y={getPriceY(visibleCandles[hoveredIndex].close) - 8}
                    width={paddingRight}
                    height={16}
                    fill="#475569"
                    rx={3}
                  />
                  <text
                    x={chartWidth + 6}
                    y={getPriceY(visibleCandles[hoveredIndex].close) + 4}
                    fill="#ffffff"
                    fontSize="9"
                    fontWeight="600"
                  >
                    {visibleCandles[hoveredIndex].close.toFixed(2)}
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>
      ) : (
        <div
          style={{
            height: `${height}px`,
            border: "1px dashed #cbd5e1",
            borderRadius: "12px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            color: "#64748b",
            gap: "8px",
            backgroundColor: "#f8fafc",
          }}
        >
          <RefreshCw
            size={24}
            className="pulse-glow"
            style={{ color: "#00b074" }}
          />
          <span style={{ fontWeight: 600 }}>
            {activeTab} Feed Integration Coming Soon
          </span>
          <span style={{ fontSize: "12px", color: "#94a3b8" }}>
            Connects with Python backend option trading scripts
          </span>
        </div>
      )}

      {/* Bottom Chart Status Bar / Timeframes */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "13px",
          color: "#64748b",
        }}
      >
        {/* Candle Settings and Timeframe Buttons */}
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {/* Candle Settings Button */}
          <div ref={candleSettingsRef} style={{ position: "relative" }}>
            <button
              onClick={() => setShowCandleSettings(!showCandleSettings)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                border: "1px solid #e2e8f0",
                backgroundColor: showCandleSettings ? "#f1f5f9" : "#ffffff",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: 500,
                color: "#0f172a",
                transition: "all 0.15s ease",
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.backgroundColor = "#f8fafc";
                e.currentTarget.style.borderColor = "#cbd5e1";
              }}
              onMouseOut={(e) => {
                if (!showCandleSettings) {
                  e.currentTarget.style.backgroundColor = "#ffffff";
                  e.currentTarget.style.borderColor = "#e2e8f0";
                }
              }}
              title="Change candle interval and unit"
            >
              <Settings size={14} />
              <span>{candleTypeDisplay}</span>
            </button>

            {/* Candle Settings Dropdown */}
            {showCandleSettings && (
              <div
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  marginTop: "8px",
                  backgroundColor: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
                  zIndex: 1000,
                  minWidth: "280px",
                  padding: "12px",
                }}
              >
                {/* Loading State */}
                {isLoadingCustomCandles && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      color: "#00b074",
                      padding: "12px",
                      fontSize: "12px",
                    }}
                  >
                    <Loader
                      size={14}
                      style={{ animation: "spin 1s linear infinite" }}
                    />
                    <span>Loading candles...</span>
                  </div>
                )}

                {/* Error State */}
                {candleLoadError && !isLoadingCustomCandles && (
                  <div
                    style={{
                      backgroundColor: "#fff1f2",
                      border: "1px solid #fecdd3",
                      borderRadius: "6px",
                      padding: "8px",
                      color: "#991b1b",
                      fontSize: "11px",
                      marginBottom: "12px",
                    }}
                  >
                    {candleLoadError}
                  </div>
                )}

                {/* Unit Selection */}
                <div style={{ marginBottom: "12px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#0f172a",
                      marginBottom: "6px",
                    }}
                  >
                    Unit
                  </label>
                  <div
                    style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}
                  >
                    {(
                      ["minutes", "hours", "days", "weeks", "months"] as const
                    ).map((unit) => (
                      <button
                        key={unit}
                        onClick={() => {
                          setCandleUnit(unit);
                          setCandleInterval("1");
                        }}
                        style={{
                          padding: "4px 10px",
                          border:
                            candleUnit === unit
                              ? "1px solid #00b074"
                              : "1px solid #e2e8f0",
                          backgroundColor:
                            candleUnit === unit ? "#e6f7f1" : "#ffffff",
                          color: candleUnit === unit ? "#00b074" : "#64748b",
                          borderRadius: "4px",
                          cursor: "pointer",
                          fontSize: "11px",
                          fontWeight: candleUnit === unit ? 600 : 500,
                          transition: "all 0.15s ease",
                        }}
                      >
                        {unit}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interval Selection */}
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#0f172a",
                      marginBottom: "6px",
                    }}
                  >
                    Interval
                  </label>
                  <div
                    style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}
                  >
                    {candleUnit === "minutes" && (
                      <>
                        {["1", "5", "15", "30"].map((interval) => (
                          <button
                            key={interval}
                            onClick={() => setCandleInterval(interval)}
                            style={{
                              padding: "4px 10px",
                              border:
                                candleInterval === interval
                                  ? "1px solid #00b074"
                                  : "1px solid #e2e8f0",
                              backgroundColor:
                                candleInterval === interval
                                  ? "#e6f7f1"
                                  : "#ffffff",
                              color:
                                candleInterval === interval
                                  ? "#00b074"
                                  : "#64748b",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontWeight:
                                candleInterval === interval ? 600 : 500,
                              transition: "all 0.15s ease",
                            }}
                          >
                            {interval}m
                          </button>
                        ))}
                      </>
                    )}
                    {candleUnit === "hours" && (
                      <>
                        {["1", "2", "4"].map((interval) => (
                          <button
                            key={interval}
                            onClick={() => setCandleInterval(interval)}
                            style={{
                              padding: "4px 10px",
                              border:
                                candleInterval === interval
                                  ? "1px solid #00b074"
                                  : "1px solid #e2e8f0",
                              backgroundColor:
                                candleInterval === interval
                                  ? "#e6f7f1"
                                  : "#ffffff",
                              color:
                                candleInterval === interval
                                  ? "#00b074"
                                  : "#64748b",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontWeight:
                                candleInterval === interval ? 600 : 500,
                              transition: "all 0.15s ease",
                            }}
                          >
                            {interval}h
                          </button>
                        ))}
                      </>
                    )}
                    {candleUnit === "days" && (
                      <>
                        {["1"].map((interval) => (
                          <button
                            key={interval}
                            onClick={() => setCandleInterval(interval)}
                            style={{
                              padding: "4px 10px",
                              border:
                                candleInterval === interval
                                  ? "1px solid #00b074"
                                  : "1px solid #e2e8f0",
                              backgroundColor:
                                candleInterval === interval
                                  ? "#e6f7f1"
                                  : "#ffffff",
                              color:
                                candleInterval === interval
                                  ? "#00b074"
                                  : "#64748b",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontWeight:
                                candleInterval === interval ? 600 : 500,
                              transition: "all 0.15s ease",
                            }}
                          >
                            {interval}d
                          </button>
                        ))}
                      </>
                    )}
                    {candleUnit === "weeks" && (
                      <>
                        {["1"].map((interval) => (
                          <button
                            key={interval}
                            onClick={() => setCandleInterval(interval)}
                            style={{
                              padding: "4px 10px",
                              border:
                                candleInterval === interval
                                  ? "1px solid #00b074"
                                  : "1px solid #e2e8f0",
                              backgroundColor:
                                candleInterval === interval
                                  ? "#e6f7f1"
                                  : "#ffffff",
                              color:
                                candleInterval === interval
                                  ? "#00b074"
                                  : "#64748b",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontWeight:
                                candleInterval === interval ? 600 : 500,
                              transition: "all 0.15s ease",
                            }}
                          >
                            {interval}w
                          </button>
                        ))}
                      </>
                    )}
                    {candleUnit === "months" && (
                      <>
                        {["1"].map((interval) => (
                          <button
                            key={interval}
                            onClick={() => setCandleInterval(interval)}
                            style={{
                              padding: "4px 10px",
                              border:
                                candleInterval === interval
                                  ? "1px solid #00b074"
                                  : "1px solid #e2e8f0",
                              backgroundColor:
                                candleInterval === interval
                                  ? "#e6f7f1"
                                  : "#ffffff",
                              color:
                                candleInterval === interval
                                  ? "#00b074"
                                  : "#64748b",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontWeight:
                                candleInterval === interval ? 600 : 500,
                              transition: "all 0.15s ease",
                            }}
                          >
                            {interval}M
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                  <div
                    style={{
                      marginTop: "8px",
                      fontSize: "10px",
                      color: "#94a3b8",
                    }}
                  >
                    {customCandles.length > 0
                      ? `Showing ${customCandles.length} candles`
                      : "Select unit and interval to load"}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Timeframe Buttons */}
          <div
            style={{
              display: "flex",
              gap: "4px",
              backgroundColor: "#f1f5f9",
              padding: "3px",
              borderRadius: "8px",
            }}
          >
            {(["1D", "5D", "1M", "3M", "6M", "1Y"] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                disabled={customCandles.length > 0}
                style={{
                  border: "none",
                  backgroundColor: timeframe === tf ? "#ffffff" : "transparent",
                  color:
                    customCandles.length > 0
                      ? "#cbd5e1"
                      : timeframe === tf
                        ? "#0f172a"
                        : "#64748b",
                  fontWeight: timeframe === tf ? 600 : 500,
                  fontSize: "12px",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  cursor: customCandles.length > 0 ? "not-allowed" : "pointer",
                  boxShadow:
                    timeframe === tf ? "0 1px 3px rgba(0,0,0,0.05)" : "none",
                  transition: "all 0.15s ease",
                  opacity: customCandles.length > 0 ? 0.5 : 1,
                }}
                title={
                  customCandles.length > 0
                    ? "Disabled when using custom candle interval"
                    : `View last ${tf}`
                }
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        {/* Timezone and Log details */}
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <span>07:05:00 (UTC-5)</span>
          <div style={{ display: "flex", gap: "8px", fontWeight: 600 }}>
            <span style={{ color: "#0f172a", cursor: "pointer" }}>Log</span>
            <span style={{ color: "#00b074", cursor: "pointer" }}>Auto</span>
          </div>
        </div>
      </div>
    </div>
  );
};
