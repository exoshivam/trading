# Candle Interval Selection Feature - User Guide

## Overview

The TradingChart component now allows you to dynamically change the candle interval and unit to view historical data at different timeframes. This lets you switch between 1-minute, 5-minute, hourly, daily, weekly, and monthly candles on demand.

## How to Use

### 1. Open Candle Settings

Click the **"Settings"** button (gear icon) next to the timeframe buttons at the bottom of the chart to open the candle configuration dropdown.

### 2. Select Unit

Choose the candle unit from:

- **minutes** - Intraday trading (1, 5, 15, 30 minute intervals)
- **hours** - Short-term trading (1, 2, 4 hour intervals)
- **days** - Daily analysis (1 day interval)
- **weeks** - Weekly analysis (1 week interval)
- **months** - Monthly analysis (1 month interval)

### 3. Select Interval

Based on the selected unit, choose the interval:

**For Minutes**: 1m, 5m, 15m, 30m

```
Example: "1 minute" = each candle represents 1 minute of trading
         "5 minutes" = each candle represents 5 minutes of trading
```

**For Hours**: 1h, 2h, 4h

```
Example: "1 hour" = each candle represents 1 hour of trading
         "4 hours" = each candle represents 4 hours of trading
```

**For Days**: 1d

```
Standard daily candles
```

**For Weeks**: 1w

```
One candle per week
```

**For Months**: 1M

```
One candle per month
```

### 4. View Updated Chart

Once you select a unit and interval:

- The component fetches the historical data from Upstox API
- A loading indicator appears while fetching
- The chart updates with the new candles
- The status shows the total number of candles loaded
- Error messages appear if data fetch fails

## Features

### Smart Date Range Selection

The system automatically determines appropriate date ranges based on the unit:

- **Minutes**: Last 1 day of data
- **Hours**: Last 7 days of data
- **Days**: Last 6 months of data
- **Weeks**: Last 2 years of data
- **Months**: Last 5 years of data

### Loading States

- **Loading**: Shows spinner with "Loading candles..." message
- **Error**: Displays error message if fetch fails
- **Success**: Chart updates with new candles

### Timeframe Buttons (1D, 5D, 1M, etc.)

These buttons are **disabled** when using custom candle intervals because:

- Custom intervals already represent specific time periods
- Filtering would not make sense with intraday data
- They're only useful for filtering daily data

### Display Information

The Settings button shows the current candle type:

- `1-minutes` = 1 minute candles
- `5-hours` = 5 hour candles
- `1-days` = 1 day candles
- `1-weeks` = 1 week candles
- `1-months` = 1 month candles

## Technical Details

### API Integration

The feature uses the `apiService.fetchHistoricalCandles()` function which:

- Connects to Upstox API V3
- Uses backend proxy (if available) for better performance
- Falls back to direct API call on proxy failure
- Handles authentication and errors gracefully

### Data Format

Candles are normalized to:

```typescript
{
  time: "2024-06-21",
  open: 3250.50,
  high: 3260.25,
  low: 3245.00,
  close: 3255.75,
  volume: 2500000
}
```

### State Management

- `candleUnit`: Current selected unit
- `candleInterval`: Current selected interval
- `customCandles`: Fetched candle data
- `isLoadingCustomCandles`: Loading state
- `candleLoadError`: Error message (if any)
- `showCandleSettings`: Dropdown visibility

## Common Use Cases

### Day Trading (1-5 Minute Candles)

1. Click Settings
2. Select "minutes"
3. Choose "1m" or "5m"
4. View real-time trading patterns

### Swing Trading (1-4 Hour Candles)

1. Click Settings
2. Select "hours"
3. Choose "1h" or "4h"
4. Analyze medium-term trends

### Position Trading (Daily/Weekly)

1. Click Settings
2. Select "days" or "weeks"
3. Choose appropriate interval
4. Plan long-term positions

### Long-Term Analysis (Monthly)

1. Click Settings
2. Select "months"
3. View yearly trends
4. Identify long-term support/resistance

## Requirements

- **Upstox Access Token**: Must be set in app settings
- **Valid Token**: Token must not be expired or invalid
- **Internet Connection**: Required to fetch data from Upstox API
- **Stock Selection**: Must have a stock selected to fetch candles

## Troubleshooting

### "Failed to fetch candles" Error

**Cause**: API request failed
**Solution**:

1. Check internet connection
2. Verify access token is still valid
3. Try a different unit/interval
4. Check browser console for detailed error

### Chart Shows No Data

**Cause**: No candles returned for selected range
**Solution**:

1. Try a longer date range (select different unit)
2. Verify stock/instrument key is correct
3. Check API limits haven't been exceeded

### Timeframe Buttons Disabled

**Expected Behavior**: Disabled when using custom candles
**Note**: This is intentional - timeframe filters don't apply to intraday data

### Slow Data Loading

**Possible Causes**:

- Large date range requested
- Slow internet connection
- Backend proxy offline
- API rate limiting

**Solution**:

1. Try shorter date range
2. Use backend proxy (if available)
3. Wait before retrying
4. Check API rate limits

## Performance Tips

1. **Start with daily data** - Fastest to load
2. **Use recent date ranges** - Fewer candles = faster loading
3. **Close dropdown when not needed** - Reduces visual updates
4. **Test with one stock first** - Then switch between others

## API Endpoints Used

```
GET /historical-candle/{instrument_key}/{unit}/{interval}/{to_date}/{from_date}
```

All parameters are handled automatically by the component.

## Browser Compatibility

- Chrome/Edge: ✅ Full support
- Firefox: ✅ Full support
- Safari: ✅ Full support
- Mobile browsers: ✅ Full support (dropdown adapts to screen size)

## Security Notes

- Access token is stored in localStorage
- Tokens are passed securely via Authorization header
- All API calls use HTTPS (Upstox requirement)
- No sensitive data cached locally beyond token

## Future Enhancements

Potential improvements:

- [ ] Save preferred candle settings
- [ ] Keyboard shortcuts for quick switches
- [ ] Preset combinations (e.g., "Scalping", "Swing Trading")
- [ ] Multiple candle types overlaid
- [ ] Custom interval input
- [ ] Candle interval history
- [ ] Performance metrics overlay

## Code Examples

### Programmatically Change Candles

```typescript
// Set to 1-hour candles
setCandleUnit("hours");
setCandleInterval("1");

// Set to 5-minute candles
setCandleUnit("minutes");
setCandleInterval("5");

// Set to weekly candles
setCandleUnit("weeks");
setCandleInterval("1");
```

### Check Current Candle Type

```typescript
const currentType = `${candleInterval}-${candleUnit}`;
console.log(
  `Viewing ${currentType} candles with ${customCandles.length} data points`,
);
```

### Reset to Daily

```typescript
setCustomCandles([]);
setCandleUnit("days");
setCandleInterval("1");
```

## Support

For issues or questions:

1. Check the troubleshooting section above
2. Review browser console for error messages
3. Verify access token is valid
4. Check network connectivity
5. Try refreshing the page
