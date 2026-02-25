# Solbrief Improvements

## P0 - Critical (Revenue & Core Value)

- [ ] Stripe integration - **enables monetization**, no revenue without this
- [ ] Mobile responsive - significant portion of crypto users are mobile-first
- [x] Dark mode - dark theme implemented
- [x] Token logos - showing in trending cards and digest
- [x] Color-coded price changes - green/red for gains/losses

## P1 - High Impact (Retention & Stickiness)

- [ ] Price alerts - #1 reason users return daily, push notifications drive engagement
- [ ] Price charts - users need context, not just numbers; TradingView embed or lightweight-charts
- [ ] Sparklines - quick visual trend in watchlist, reduces cognitive load
- [ ] Email delivery - Pro users expect digest in inbox, reduces churn
- [x] Rate limiting - protect from abuse before it happens
- [x] Better loading states - skeleton loaders implemented

## P2 - Medium Impact (Differentiation)

- [ ] Portfolio tracking - P&L tracking makes it a daily driver vs occasional check
- [x] Quick filters on trending - All/Verified/Strict filter chips
- [ ] Token discovery feed - personalized suggestions increase watchlist engagement
- [ ] Real-time prices - nice but not critical; polling every 30s is usually fine
- [ ] Error tracking (Sentry) - catch issues before users report them
- [ ] Analytics - understand user behavior, inform roadmap
- [x] Historical digests - browse past AI digests with date navigation
- [x] Social buzz indicator - X/Twitter mentions on trending tokens via Grok x_search
- [x] Token safety badges - verified status, audit info with tooltips
- [x] Quick swap buttons - direct links to Jupiter swap

## P3 - Nice to Have (Future Growth)

- [ ] Custom alert rules - power user feature, complex to build
- [ ] Share watchlists - social features are sticky but need critical mass
- [ ] Discord/Telegram bot - alternative distribution, splits focus
- [ ] PWA support - quick win but limited value over bookmark
- [ ] Drag-and-drop reordering - minor UX win
- [ ] Mobile app - only after web is mature, high maintenance cost
- [ ] Performance monitoring - premature optimization at current scale
- [x] Animations - framer-motion added for digest insights
