# SPORTS SITUATION MONITOR

A government-style operations center dashboard for live sports scores and game situations.

![Preview](preview.png)

## Features

- **Live Score Tracking** - Real-time scores from ESPN API
- **Multi-League Support** - NHL, NBA, NFL, MLB, NCAAF, NCAAB
- **Game Situations** - Down & distance (football), count & bases (baseball)
- **Priority Sorting** - Live games surface to top
- **Auto-Refresh** - 30-second polling interval
- **Government Aesthetic** - CRT scanlines, monospace typography, status indicators

## Quick Deploy to Vercel

### Option 1: One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/sports-situation-monitor)

### Option 2: Manual Deploy

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   gh repo create sports-situation-monitor --public --push
   ```

2. **Deploy via Vercel**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Import your GitHub repository
   - Click "Deploy"
   - Done! Vercel auto-detects Next.js

### Option 3: Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Deploy to production
vercel --prod
```

## Local Development

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Open http://localhost:3000
```

## Data Source

Uses ESPN's unofficial API endpoints:
- `site.api.espn.com/apis/site/v2/sports/{sport}/{league}/scoreboard`

This is the same API that powers ESPN's website. It's free and doesn't require authentication, but:
- Not officially documented or supported
- Could change without notice
- Rate limits are generous but undefined

For production use, consider:
- [balldontlie.io](https://balldontlie.io) - Free tier, official API
- [MySportsFeeds](https://mysportsfeeds.com) - Free for non-commercial
- [SportsDataIO](https://sportsdata.io) - Paid, enterprise-grade

## Configuration

Edit `lib/sports.js` to:
- Add/remove leagues
- Change refresh interval
- Customize data parsing

Edit `styles/globals.css` to:
- Modify color scheme
- Adjust CRT effects
- Change typography

## Project Structure

```
├── pages/
│   ├── api/
│   │   └── scores.js      # API route for fetching scores
│   ├── _app.js            # App wrapper
│   └── index.js           # Main dashboard
├── lib/
│   └── sports.js          # ESPN API utilities
├── styles/
│   └── globals.css        # Global styles + CRT effects
├── package.json
├── next.config.js
├── tailwind.config.js
└── postcss.config.js
```

## Customization Ideas

- Add team logos (ESPN provides URLs in the API)
- Implement WebSocket for true real-time updates
- Add news/injury feeds
- Create team-specific filters
- Add notification sounds for score changes
- Integrate with sports betting APIs for odds

## License

MIT
