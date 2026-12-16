# streamlit-highcharts

A Streamlit component for Highcharts with dynamic module management.

This is a fork of [aalteirac/streamlit_highcharts](https://github.com/aalteirac/streamlit_highcharts) with the following new features:
 * Support Highcharts Stock charts (pass `chart_type="stock"` to `streamlit_highcharts`)
 * Support passing custom javascript into the chart options (by encapsulating it between `%JS%` and `%/JS%` tags; supported but not recommended, see [Custom JavaScript](#custom-javascript))
 * Local Highcharts javascript includes (to avoid CDN fair usage violation)
 * User-specified selection of Highcharts version to download
 * User-specified selection of Highcharts modules to include
 * Fixes for race conditions when displaying multiple charts

## Installation

1. Clone the repository and install venv with `uv sync`
2. Edit `modules.json`
3. Run `uv run build_assets.py`

## Quick Start

```python
import streamlit as st
from streamlit_highcharts import streamlit_highcharts

# Basic chart
options = {
    "title": {"text": "My Chart"},
    "series": [{"data": [1, 2, 3, 4, 5]}]
}

streamlit_highcharts(options, height=400)

# Stock chart
stock_options = {
    "rangeSelector": {"selected": 1},
    "title": {"text": "Stock Price"},
    "series": [{
        "name": "Price",
        "data": [[1609459200000, 100], [1609545600000, 102]]
    }]
}

streamlit_highcharts(stock_options, height=400, chart_type="stock")
```

## Custom JavaScript

Chart options travel from Python to the browser as JSON, which cannot hold functions. To pass one (an event handler, a formatter), wrap its source in `%JS%` ... `%/JS%` and the component compiles it in the browser:

```python
options = {"tooltip": {"formatter": "%JS%function () { return this.y.toFixed(2); }%/JS%"}}
```

This works in stock Streamlit, but it is **not recommended**:

* It compiles strings with `new Function`, so it fails with an `EvalError` and the chart does not render when the page is served with a Content Security Policy that does not allow `'unsafe-eval'`, as hardened reverse proxies (Caddy, nginx, etc.) often set.
* Only pass code you wrote yourself, never text derived from user input: it runs with the same rights as the rest of the page.

Prefer Highcharts' declarative options where they exist, e.g. format strings (`"pointFormat": "{point.y:.2f}"`) instead of formatter functions, or `rangeSelector` buttons with `type`/`count` instead of click handlers.

## Configuration

### Managing Highcharts Modules

1. Edit `modules.json`:
   - Add module names to the `modules` array
   - Update version and URLs if needed
2. Rebuild assets:
   ```sh
   uv run build_assets.py
   ```

### Changing Highcharts Version

Update the URLs in `modules.json`:

```json
"sources": {
  "highcharts": "https://code.highcharts.com/zips/Highcharts-12.5.0.zip",
}
```

Then run `uv run build_assets.py`.
