# TradingChart UI Enhancement: Loading & Error States

This guide shows exactly how to add loading indicators and error messages to your TradingChart component.

## Current State

The TradingChart component imports are already updated with:

```typescript
import { ..., AlertCircle, Loader } from 'lucide-react';
```

And state variables are added:

```typescript
const [isLoadingChart, setIsLoadingChart] = useState(false);
const [chartError, setChartError] = useState<string | null>(null);
```

## What to Add Next

### Step 1: Wire Up Loading State in TradingContext

In `TradingContext.tsx`, expose loading/error states:

```typescript
interface TradingContextType {
  // ... existing properties ...

  // Chart data loading states
  chartLoading: boolean;
  chartError: string | null;
  refreshChartData: () => Promise<void>;
}

// In the provider component:
const [chartLoading, setChartLoading] = useState(false);
const [chartError, setChartError] = useState<string | null>(null);

// Update the effect that loads chart data:
useEffect(() => {
  const loadChartData = async () => {
    setChartLoading(true);
    setChartError(null);
    try {
      const upstoxKey =
        STOCK_DATABASE[selectedSymbol.toUpperCase()]?.key ||
        `NSE_EQ|${selectedSymbol}`;

      const isRealToken =
        upstoxAccessToken &&
        upstoxAccessToken.length > 50 &&
        upstoxAccessToken.startsWith("eyJ") &&
        !upstoxAccessToken.includes("Enter your Upstox");

      if (isRealToken) {
        console.log(`Fetching Upstox data for ${selectedSymbol}...`);
        try {
          const history = await marketDataService.fetchUpstoxHistoricalData(
            upstoxAccessToken,
            upstoxKey,
          );
          setChartData(history);
        } catch (e) {
          console.warn("Failed to load live Upstox candles:", e);
          setChartError(
            "Failed to load live data. Using historical mock data instead.",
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
    } catch (error) {
      console.error("Error loading chart:", error);
      setChartError("Error loading chart data. Please try again.");
    } finally {
      setChartLoading(false);
    }
  };

  loadChartData();
}, [selectedSymbol, upstoxAccessToken]);
```

### Step 2: Add Context Values

```typescript
const contextValue: TradingContextType = {
  // ... existing values ...
  chartLoading,
  chartError,
  refreshChartData: async () => {
    // Reload chart data
    setChartLoading(true);
    setChartError(null);
    try {
      // Trigger reload by updating a dependency
      // or directly call the fetch logic
    } finally {
      setChartLoading(false);
    }
  }
};

return (
  <TradingContext.Provider value={contextValue}>
    {children}
  </TradingContext.Provider>
);
```

### Step 3: Update TradingChart Component

```typescript
export const TradingChart = () => {
  const {
    selectedSymbol,
    setSelectedSymbol,
    stockInfo,
    chartData,
    addToWatchlist,
    removeFromWatchlist,
    isWatchlisted,
    chartLoading,      // Add these
    chartError,        // Add these
    refreshChartData   // Add these
  } = useTrading();

  // ... existing state ...

  // Find where you render the chart canvas and wrap with conditional display:

  return (
    <div className="card-premium animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
      overflow: 'visible'
    }}>

      {/* Header section - keep as is */}
      {/* ... */}

      {/* NEW: Loading State Display */}
      {chartLoading && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '400px',
          gap: '12px',
          color: '#64748b',
          backgroundColor: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0'
        }}>
          <Loader
            size={20}
            style={{
              animation: 'spin 1s linear infinite',
              color: '#00b074'
            }}
          />
          <span style={{ fontSize: '14px', fontWeight: 500 }}>
            Loading historical data for {selectedSymbol}...
          </span>
        </div>
      )}

      {/* NEW: Error State Display */}
      {chartError && !chartLoading && (
        <div style={{
          backgroundColor: '#fff1f2',
          border: '1px solid #fecdd3',
          borderRadius: '8px',
          padding: '16px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px',
          color: '#991b1b'
        }}>
          <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, marginBottom: '4px' }}>
              Failed to load chart data
            </div>
            <div style={{ fontSize: '13px', color: '#7c2d12', marginBottom: '12px' }}>
              {chartError}
            </div>
            <button
              onClick={refreshChartData}
              style={{
                padding: '6px 12px',
                backgroundColor: '#fecdd3',
                border: '1px solid #fca5a5',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
                color: '#991b1b',
                transition: 'all 0.15s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.backgroundColor = '#f87171';
                e.currentTarget.style.color = '#fff';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.backgroundColor = '#fecdd3';
                e.currentTarget.style.color = '#991b1b';
              }}
            >
              Retry Loading
            </button>
          </div>
        </div>
      )}

      {/* NEW: Refresh Button in Header */}
      {/* Add this to your header section alongside other buttons */}
      <button
        onClick={refreshChartData}
        disabled={chartLoading}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '8px 12px',
          border: '1px solid #e2e8f0',
          borderRadius: '6px',
          cursor: chartLoading ? 'not-allowed' : 'pointer',
          backgroundColor: chartLoading ? '#f1f5f9' : '#ffffff',
          color: chartLoading ? '#cbd5e1' : '#0f172a',
          fontSize: '13px',
          fontWeight: 600,
          transition: 'all 0.15s ease',
          opacity: chartLoading ? 0.6 : 1
        }}
        onMouseOver={(e) => {
          if (!chartLoading) {
            e.currentTarget.style.backgroundColor = '#f8fafc';
            e.currentTarget.style.borderColor = '#cbd5e1';
          }
        }}
        onMouseOut={(e) => {
          if (!chartLoading) {
            e.currentTarget.style.backgroundColor = '#ffffff';
            e.currentTarget.style.borderColor = '#e2e8f0';
          }
        }}
        title={chartLoading ? 'Loading...' : 'Refresh chart data'}
      >
        <RefreshCw
          size={14}
          style={{
            animation: chartLoading ? 'spin 1s linear infinite' : 'none'
          }}
        />
        <span>{chartLoading ? 'Loading...' : 'Refresh'}</span>
      </button>

      {/* Chart Display - only show when not loading and no error */}
      {!chartLoading && !chartError && chartData.length > 0 && (
        <div style={{ display: 'flex', gap: '12px' }}>
          {/* Your existing SVG chart code goes here */}
          {/* Keep all the chart rendering logic as is */}
        </div>
      )}

      {/* Fallback: No data message */}
      {!chartLoading && !chartError && chartData.length === 0 && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '400px',
          color: '#94a3b8',
          fontSize: '14px'
        }}>
          No chart data available
        </div>
      )}
    </div>
  );
};
```

## CSS for Loading Animation

Add this to your global styles or component CSS-in-JS:

```css
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.chart-loading-spinner {
  animation: spin 1s linear infinite;
}

.chart-error-message {
  animation: fade-in 0.3s ease-out;
}
```

## Usage Flow

```
1. User selects stock
   ↓
2. chartLoading = true
   ↓
3. Show spinner: "Loading historical data..."
   ↓
4. TradingContext calls marketDataService
   ↓
5. Success → setChartData(), chartLoading = false, show chart
   Error → setChartError(), chartLoading = false, show error message
   ↓
6. User can click "Retry Loading" to refresh
   OR click Refresh button to retry
```

## Error Messages to Handle

```typescript
// Different errors for different scenarios:

if (error.message.includes("token")) {
  setChartError(
    "Invalid or expired Upstox token. Please update it in settings.",
  );
}

if (error.message.includes("forbidden")) {
  setChartError(
    "No permission to access this data. Check your API permissions.",
  );
}

if (error.message.includes("not found")) {
  setChartError("Stock data not available. Try a different stock.");
}

if (error.message.includes("Connection")) {
  setChartError(
    "Cannot connect to Upstox API. Check your internet connection.",
  );
}

// Default
setChartError("Failed to load chart data. Please try again.");
```

## Testing the UI States

### Test Loading State:

1. Add artificial delay in fetch function
2. Observe spinner display
3. Verify "Cancel" button works

### Test Error State:

1. Use invalid token
2. Select invalid stock
3. Force offline mode
4. Verify error message displays
5. Click "Retry" to attempt reload

### Test Success State:

1. Use valid token
2. Select valid stock
3. Observe chart renders after loading

## Styling Customization

Change colors to match your theme:

```typescript
// Loading colors
backgroundColor: '#f8fafc',        // Background
color: '#64748b',                  // Text
// Change to your color scheme

// Error colors
backgroundColor: '#fff1f2',        // Light red background
border: '1px solid #fecdd3',       // Red border
color: '#991b1b',                  // Dark red text
// Change to your error colors

// Spinner color
color: '#00b074'                   // Green spinner
// Change to your primary color
```

## Responsive Design

For mobile, adjust the layout:

```typescript
const isMobile = window.innerWidth < 768;

style={{
  padding: isMobile ? '12px' : '16px',
  gap: isMobile ? '8px' : '12px',
  height: isMobile ? '300px' : '400px'
}}
```

## Accessibility

Make sure to include:

- `aria-label` on buttons
- `role="status"` on loading messages
- `role="alert"` on error messages

```typescript
<div role="alert" aria-label="Chart loading error">
  {chartError}
</div>

<div role="status" aria-live="polite" aria-label="Chart is loading">
  Loading chart data...
</div>
```

## Complete Working Example

Save this as a separate component if needed:

```typescript
// ChartStatus.tsx
import { Loader, AlertCircle } from 'lucide-react';

interface ChartStatusProps {
  loading: boolean;
  error: string | null;
  selectedSymbol: string;
  onRetry: () => void;
}

export const ChartStatus: React.FC<ChartStatusProps> = ({
  loading,
  error,
  selectedSymbol,
  onRetry
}) => {
  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '400px',
        gap: '12px',
        color: '#64748b'
      }}>
        <Loader size={20} style={{ animation: 'spin 1s linear infinite' }} />
        <span>Loading {selectedSymbol} historical data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        backgroundColor: '#fff1f2',
        border: '1px solid #fecdd3',
        borderRadius: '8px',
        padding: '16px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '12px',
        color: '#991b1b'
      }}>
        <AlertCircle size={20} style={{ flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600 }}>Failed to load chart</div>
          <div style={{ fontSize: '13px', margin: '8px 0' }}>{error}</div>
          <button onClick={onRetry} style={{
            padding: '6px 12px',
            backgroundColor: '#fecdd3',
            border: '1px solid #fca5a5',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 600
          }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return null;
};

// Usage:
<ChartStatus
  loading={chartLoading}
  error={chartError}
  selectedSymbol={selectedSymbol}
  onRetry={refreshChartData}
/>
```

This implementation provides a professional, user-friendly experience for data loading states in your trading chart.
