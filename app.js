// Paper Trading App - Main Logic
class PaperTradingApp {
    constructor() {
        this.apiKey = localStorage.getItem('apiKey') || '';
        this.wallet = parseFloat(localStorage.getItem('wallet')) || 100000;
        this.portfolio = JSON.parse(localStorage.getItem('portfolio')) || {};
        this.watchlist = JSON.parse(localStorage.getItem('watchlist')) || [];
        this.stocks = {};
        this.tradeHistory = JSON.parse(localStorage.getItem('tradeHistory')) || [];
        this.currentTradeMode = 'buy';
        this.currentStock = null;
        
        this.initializeEventListeners();
        this.loadDashboard();
    }

    initializeEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchView(e.target.closest('.nav-item').dataset.view));
        });

        // API Key
        document.getElementById('saveApiKey').addEventListener('click', () => this.saveApiKey());

        // Add Funds
        document.getElementById('addFunds').addEventListener('click', () => this.openAddFundsModal());
        document.getElementById('confirmAddFunds').addEventListener('click', () => this.confirmAddFunds());

        // Trading Modal
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            modal.querySelector('.modal-close').addEventListener('click', () => this.closeModal(modal));
            modal.querySelector('.btn-trade.cancel').addEventListener('click', () => this.closeModal(modal));
        });

        // Trading Modal specific
        document.getElementById('increaseQty').addEventListener('click', () => this.increaseQty());
        document.getElementById('decreaseQty').addEventListener('click', () => this.decreaseQty());
        document.getElementById('qty').addEventListener('input', () => this.updateTotalCost());
        document.getElementById('buyBtn').addEventListener('click', () => this.executeTrade('buy'));
        document.getElementById('sellBtn').addEventListener('click', () => this.executeTrade('sell'));

        // Search
        document.getElementById('searchStocks').addEventListener('input', (e) => this.searchStocks(e.target.value));
    }

    switchView(viewName) {
        // Update active nav
        document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
        document.querySelector(`[data-view="${viewName}"]`).classList.add('active');

        // Show view
        document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
        document.getElementById(viewName).classList.add('active');

        // Load view specific data
        if (viewName === 'dashboard') this.loadDashboard();
        if (viewName === 'market') this.loadMarket();
        if (viewName === 'portfolio') this.loadPortfolio();
        if (viewName === 'watchlist') this.loadWatchlist();
    }

    saveApiKey() {
        const key = document.getElementById('apiKey').value.trim();
        if (!key) {
            this.showNotification('Please enter an API key', 'error');
            return;
        }
        localStorage.setItem('apiKey', key);
        this.apiKey = key;
        this.showNotification('API key saved successfully', 'success');
        this.loadMarket();
    }

    async loadMarket() {
        const marketList = document.getElementById('marketList');
        marketList.innerHTML = '<div class="empty-state"><p>Search for a stock to get started</p></div>';
    }

    async fetchStockDataFinnhub(symbol) {
        try {
            if (!this.apiKey) {
                console.log('No API key found');
                return null;
            }
            
            const url = `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${this.apiKey}`;
            console.log(`Fetching: ${symbol}...`);
            
            const response = await fetch(url);
            
            if (!response.ok) {
                console.error(`Failed to fetch ${symbol} - Status: ${response.status}`);
                return null;
            }
            
            const data = await response.json();
            console.log(`Got data for ${symbol}:`, data);
            
            if (data && data.c) {
                const cleanSymbol = symbol.replace('.NS', '');
                const result = {
                    symbol: cleanSymbol,
                    fullSymbol: symbol,
                    name: cleanSymbol,
                    price: data.c || 0,
                    change: data.d || 0,
                    changePercent: data.dp || 0,
                    high: data.h || 0,
                    low: data.l || 0,
                    open: data.o || 0,
                    volume: data.v || 0
                };
                console.log(`Processed ${symbol}:`, result);
                return result;
            }
            
            console.warn(`No price data for ${symbol}`, data);
            return null;
        } catch (error) {
            console.error(`Error fetching ${symbol}:`, error);
            return null;
        }
    }

    generateMockStockData(symbol) {
        const names = {
            'RELIANCE': 'Reliance Industries',
            'INFY': 'Infosys',
            'TCS': 'Tata Consultancy',
            'HUL': 'Hindustan Unilever',
            'ITC': 'ITC Limited',
            'LT': 'Larsen & Toubro',
            'SBIN': 'State Bank of India',
            'MARUTI': 'Maruti Suzuki',
            'WIPRO': 'Wipro',
            'DMART': 'Avenue Supermarts'
        };

        const basePrices = {
            'RELIANCE': 2500,
            'INFY': 1800,
            'TCS': 3800,
            'HUL': 2600,
            'ITC': 450,
            'LT': 3200,
            'SBIN': 650,
            'MARUTI': 9200,
            'WIPRO': 500,
            'DMART': 3500
        };

        const basePrice = basePrices[symbol] || 2000;
        const changePercent = (Math.random() - 0.5) * 4;
        
        return {
            symbol,
            name: names[symbol] || symbol,
            price: basePrice + (Math.random() - 0.5) * (basePrice * 0.1),
            change: (changePercent / 100) * basePrice,
            changePercent,
            volume: Math.floor(Math.random() * 10000000),
            marketCap: Math.floor(Math.random() * 500000000000)
        };
    }

    renderMarketList(stocks) {
        const marketList = document.getElementById('marketList');
        
        if (stocks.length === 0) {
            marketList.innerHTML = '<div class="empty-state"><p>No stocks available</p></div>';
            return;
        }

        marketList.innerHTML = stocks.map(stock => `
            <div class="stock-item">
                <div class="stock-left">
                    <div>
                        <div class="stock-symbol">${stock.symbol}</div>
                        <div class="stock-details">
                            <div class="stock-name">${stock.name || stock.symbol}</div>
                        </div>
                    </div>
                </div>
                <div class="stock-price-section">
                    <div>
                        <div class="stock-current-price">₹${stock.price.toFixed(2)}</div>
                        <div class="stock-change ${stock.changePercent >= 0 ? 'positive' : 'negative'}">
                            ${stock.changePercent >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}%
                        </div>
                    </div>
                </div>
                <button class="stock-watchlist-btn ${this.watchlist.includes(stock.symbol) ? 'added' : ''}" onclick="app.toggleWatchlist('${stock.symbol}')">
                    ${this.watchlist.includes(stock.symbol) ? 'Remove' : 'Add'}
                </button>
                <button class="stock-trade-btn" onclick="app.openTradeModal('${stock.symbol}', 'buy')">Buy</button>
            </div>
        `).join('');
    }

    toggleWatchlist(symbol) {
        const index = this.watchlist.indexOf(symbol);
        if (index > -1) {
            this.watchlist.splice(index, 1);
        } else {
            this.watchlist.push(symbol);
        }
        localStorage.setItem('watchlist', JSON.stringify(this.watchlist));
        this.renderMarketList(Object.values(this.stocks));
    }

    openTradeModal(symbol, mode) {
        if (!this.stocks[symbol]) {
            this.showNotification('Stock data not available', 'error');
            return;
        }

        this.currentStock = this.stocks[symbol];
        this.currentTradeMode = mode;

        document.getElementById('modalTitle').textContent = mode === 'buy' ? 'Buy Stock' : 'Sell Stock';
        document.getElementById('modalStockName').textContent = symbol;
        document.getElementById('modalStockPrice').textContent = this.currentStock.price.toFixed(2);
        document.getElementById('qty').value = 1;
        document.getElementById('buyBtn').style.display = mode === 'buy' ? 'block' : 'none';
        document.getElementById('sellBtn').style.display = mode === 'sell' ? 'block' : 'none';

        this.updateTotalCost();
        this.openModal(document.getElementById('tradingModal'));
    }

    updateTotalCost() {
        if (!this.currentStock) return;
        
        const qty = parseInt(document.getElementById('qty').value) || 1;
        const total = qty * this.currentStock.price;
        document.getElementById('totalCost').textContent = total.toFixed(2);
    }

    increaseQty() {
        const qty = document.getElementById('qty');
        qty.value = parseInt(qty.value) + 1;
        this.updateTotalCost();
    }

    decreaseQty() {
        const qty = document.getElementById('qty');
        const current = parseInt(qty.value);
        if (current > 1) {
            qty.value = current - 1;
            this.updateTotalCost();
        }
    }

    executeTrade(mode) {
        const qty = parseInt(document.getElementById('qty').value);
        const symbol = this.currentStock.symbol;
        const price = this.currentStock.price;
        const totalCost = qty * price;

        if (mode === 'buy') {
            if (totalCost > this.wallet) {
                this.showNotification('Insufficient wallet balance', 'error');
                return;
            }
            this.wallet -= totalCost;
        } else {
            // Sell mode
            if (!this.portfolio[symbol] || this.portfolio[symbol].quantity < qty) {
                this.showNotification('Insufficient stock quantity', 'error');
                return;
            }
            this.wallet += totalCost;
        }

        // Update portfolio
        if (mode === 'buy') {
            if (!this.portfolio[symbol]) {
                this.portfolio[symbol] = {
                    symbol,
                    quantity: 0,
                    avgBuyPrice: 0,
                    currentPrice: price,
                    buyHistory: []
                };
            }
            
            const current = this.portfolio[symbol];
            const totalQuantity = current.quantity + qty;
            current.avgBuyPrice = ((current.quantity * current.avgBuyPrice) + (qty * price)) / totalQuantity;
            current.quantity += qty;
            current.buyHistory.push({ qty, price, date: new Date().toISOString() });
        } else {
            // Sell
            this.portfolio[symbol].quantity -= qty;
            if (this.portfolio[symbol].quantity === 0) {
                delete this.portfolio[symbol];
            }
        }

        // Record trade
        this.tradeHistory.push({
            symbol,
            type: mode,
            quantity: qty,
            price,
            total: totalCost,
            date: new Date().toISOString()
        });

        this.saveData();
        this.showNotification(`${mode === 'buy' ? 'Bought' : 'Sold'} ${qty} shares of ${symbol}`, 'success');
        this.closeModal(document.getElementById('tradingModal'));
        this.loadDashboard();
    }

    loadDashboard() {
        // Update wallet
        document.getElementById('walletAmount').textContent = this.wallet.toFixed(2);

        // Calculate portfolio value
        let portfolioValue = 0;
        let totalInvested = 0;
        let gains = 0;

        Object.entries(this.portfolio).forEach(([symbol, holding]) => {
            const currentValue = holding.quantity * holding.currentPrice;
            const investedValue = holding.quantity * holding.avgBuyPrice;
            portfolioValue += currentValue;
            totalInvested += investedValue;
            gains += (holding.currentPrice - holding.avgBuyPrice) * holding.quantity;
        });

        const totalValue = this.wallet + portfolioValue;
        const gainPercent = totalInvested > 0 ? (gains / totalInvested) * 100 : 0;

        document.getElementById('portfolioValue').textContent = portfolioValue.toFixed(2);
        document.getElementById('totalReturn').textContent = gains.toFixed(2);
        document.getElementById('returnPercent').textContent = `${gainPercent >= 0 ? '+' : ''}${gainPercent.toFixed(2)}%`;
        
        if (gainPercent >= 0) {
            document.getElementById('returnPercent').classList.remove('negative');
        } else {
            document.getElementById('returnPercent').classList.add('negative');
        }

        // Update holdings list
        this.renderHoldingsList();

        // Simulate price changes
        this.updateStockPrices();
    }

    updateStockPrices() {
        // Update prices from current stocks data
        if (this.stocks) {
            Object.keys(this.portfolio).forEach(symbol => {
                if (this.stocks[symbol]) {
                    this.portfolio[symbol].currentPrice = this.stocks[symbol].price;
                }
            });
        }
        
        localStorage.setItem('portfolio', JSON.stringify(this.portfolio));
    }

    async refreshAllPrices() {
        // Periodically refresh only portfolio stock prices to save API calls
        try {
            if (Object.keys(this.portfolio).length === 0) {
                return; // Don't fetch if no holdings
            }
            
            // Only fetch stocks in portfolio
            const symbolsToFetch = Object.keys(this.portfolio);
            
            console.log('Refreshing prices for:', symbolsToFetch);
            
            const stockPromises = symbolsToFetch.map(symbol => 
                this.fetchStockDataFinnhub(symbol)
            );
            
            const stocksData = await Promise.all(stockPromises);
            
            stocksData.forEach((data) => {
                if (data && data.symbol) {
                    this.stocks[data.symbol] = data;
                }
            });
            
            // Update portfolio prices
            this.updateStockPrices();
            
            // Refresh dashboard if active
            if (document.getElementById('dashboard').classList.contains('active')) {
                this.loadDashboard();
            }
        } catch (error) {
            console.error('Error refreshing prices:', error);
        }
    }

    renderHoldingsList() {
        const holdingsList = document.getElementById('holdingsList');
        
        if (Object.keys(this.portfolio).length === 0) {
            holdingsList.innerHTML = '<div class="empty-state"><p>No holdings yet. Start trading!</p></div>';
            return;
        }

        holdingsList.innerHTML = Object.entries(this.portfolio).map(([symbol, holding]) => {
            const currentValue = holding.quantity * holding.currentPrice;
            const investedValue = holding.quantity * holding.avgBuyPrice;
            const gain = currentValue - investedValue;
            const gainPercent = (gain / investedValue) * 100;

            return `
                <div class="holding-item">
                    <div class="holding-info">
                        <div class="holding-symbol">${symbol}</div>
                        <div class="holding-details">
                            <div class="holding-qty">${holding.quantity} shares @ ₹${holding.avgBuyPrice.toFixed(2)}</div>
                            <div class="holding-qty">Current: ₹${holding.currentPrice.toFixed(2)}</div>
                        </div>
                    </div>
                    <div class="holding-value">
                        <div class="holding-value-amount">₹${currentValue.toFixed(2)}</div>
                        <div class="holding-value-gain ${gain >= 0 ? 'positive' : 'negative'}">
                            ${gain >= 0 ? '+' : ''}₹${gain.toFixed(2)} (${gainPercent >= 0 ? '+' : ''}${gainPercent.toFixed(2)}%)
                        </div>
                    </div>
                    <div class="holding-actions">
                        <button class="buy-more" onclick="app.openTradeModal('${symbol}', 'buy')">Buy More</button>
                        <button class="sell" onclick="app.openTradeModal('${symbol}', 'sell')">Sell</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    loadPortfolio() {
        let totalInvested = 0;
        let currentValue = 0;
        let gains = 0;

        Object.values(this.portfolio).forEach(holding => {
            const invested = holding.quantity * holding.avgBuyPrice;
            const current = holding.quantity * holding.currentPrice;
            totalInvested += invested;
            currentValue += current;
            gains += current - invested;
        });

        const gainPercent = totalInvested > 0 ? (gains / totalInvested) * 100 : 0;

        document.getElementById('totalInvested').textContent = totalInvested.toFixed(2);
        document.getElementById('currentValue').textContent = currentValue.toFixed(2);
        document.getElementById('profitLoss').textContent = `${gains >= 0 ? '+' : ''}₹${gains.toFixed(2)}`;
        document.getElementById('returnPercentPortfolio').textContent = `${gainPercent >= 0 ? '+' : ''}${gainPercent.toFixed(2)}%`;

        // Render portfolio table
        const portfolioList = document.getElementById('portfolioList');
        
        if (Object.keys(this.portfolio).length === 0) {
            portfolioList.innerHTML = '<div class="empty-state"><p>No holdings</p></div>';
            return;
        }

        portfolioList.innerHTML = Object.entries(this.portfolio).map(([symbol, holding]) => {
            const currentValue = holding.quantity * holding.currentPrice;
            const investedValue = holding.quantity * holding.avgBuyPrice;
            const gain = currentValue - investedValue;
            const gainPercent = (gain / investedValue) * 100;

            return `
                <div class="table-row">
                    <div>${symbol}</div>
                    <div>${holding.quantity}</div>
                    <div>₹${holding.avgBuyPrice.toFixed(2)}</div>
                    <div>₹${holding.currentPrice.toFixed(2)}</div>
                    <div class="table-gain ${gain >= 0 ? 'positive' : 'negative'}">
                        ${gain >= 0 ? '+' : ''}₹${gain.toFixed(2)} (${gainPercent >= 0 ? '+' : ''}${gainPercent.toFixed(2)}%)
                    </div>
                    <div>₹${currentValue.toFixed(2)}</div>
                    <div class="table-actions">
                        <button class="sell-btn" onclick="app.openTradeModal('${symbol}', 'sell')">Sell</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    loadWatchlist() {
        const watchlistContainer = document.getElementById('watchlistContainer');
        
        if (this.watchlist.length === 0) {
            watchlistContainer.innerHTML = '<div class="empty-state"><p>No stocks in watchlist</p></div>';
            return;
        }

        watchlistContainer.innerHTML = this.watchlist.map(symbol => {
            const stock = this.stocks[symbol];
            if (!stock) return '';

            return `
                <div class="watchlist-item">
                    <div class="watchlist-info">
                        <div class="watchlist-symbol">${symbol}</div>
                        <div class="watchlist-price">
                            ₹${stock.price.toFixed(2)} 
                            <span class="${stock.changePercent >= 0 ? 'positive' : 'negative'}">
                                ${stock.changePercent >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}%
                            </span>
                        </div>
                    </div>
                    <div class="watchlist-actions">
                        <button class="watchlist-trade-btn" onclick="app.openTradeModal('${symbol}', 'buy')">Buy</button>
                        <button class="watchlist-remove-btn" onclick="app.toggleWatchlist('${symbol}')">Remove</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    searchStocks(query) {
        if (!query || query.trim().length === 0) {
            document.getElementById('marketList').innerHTML = '<div class="empty-state"><p>Search for a stock</p></div>';
            return;
        }

        const marketList = document.getElementById('marketList');
        marketList.innerHTML = '<div class="loading">Searching...</div>';

        this.fetchIndianStock(query.toUpperCase().trim());
    }

    async fetchIndianStock(symbol) {
        try {
            if (!this.apiKey) {
                document.getElementById('marketList').innerHTML = '<div class="empty-state"><p>Please add API key in settings</p></div>';
                return;
            }

            const marketList = document.getElementById('marketList');
            
            // Try with .NS suffix for Indian stocks
            const nsSymbol = symbol.includes('.') ? symbol : symbol + '.NS';
            
            console.log('Searching for:', nsSymbol);
            
            const response = await fetch(
                `https://finnhub.io/api/v1/quote?symbol=${nsSymbol}&token=${this.apiKey}`
            );

            if (!response.ok) {
                console.error(`Failed: ${response.status}`);
                // Try without .NS
                const response2 = await fetch(
                    `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${this.apiKey}`
                );
                if (response2.ok) {
                    const data = await response2.json();
                    if (data && data.c) {
                        this.stocks = {};
                        this.stocks[symbol] = {
                            symbol: symbol,
                            name: symbol,
                            price: data.c,
                            change: data.d || 0,
                            changePercent: data.dp || 0,
                            high: data.h || 0,
                            low: data.l || 0
                        };
                        this.renderMarketList([this.stocks[symbol]]);
                        return;
                    }
                }
                marketList.innerHTML = '<div class="empty-state"><p>Stock not found. Try: RELIANCE, INFY, TCS, HUL, ITC, LT, SBIN, MARUTI, WIPRO, DMART</p></div>';
                return;
            }

            const data = await response.json();
            console.log('Got data:', data);

            if (data && data.c) {
                this.stocks = {};
                this.stocks[symbol] = {
                    symbol: symbol,
                    name: symbol,
                    price: data.c,
                    change: data.d || 0,
                    changePercent: data.dp || 0,
                    high: data.h || 0,
                    low: data.l || 0
                };
                this.renderMarketList([this.stocks[symbol]]);
            } else {
                marketList.innerHTML = '<div class="empty-state"><p>No data found. Try: RELIANCE, INFY, TCS, HUL, ITC, LT, SBIN, MARUTI, WIPRO, DMART</p></div>';
            }
        } catch (error) {
            console.error('Search error:', error);
            document.getElementById('marketList').innerHTML = '<div class="empty-state"><p>Error searching. Check console.</p></div>';
        }
    }

    openAddFundsModal() {
        document.getElementById('fundsAmount').value = '';
        this.openModal(document.getElementById('addFundsModal'));
    }

    confirmAddFunds() {
        const amount = parseFloat(document.getElementById('fundsAmount').value);
        
        if (!amount || amount <= 0) {
            this.showNotification('Please enter a valid amount', 'error');
            return;
        }

        this.wallet += amount;
        this.saveData();
        this.showNotification(`Added ₹${amount.toFixed(2)} to wallet`, 'success');
        this.closeModal(document.getElementById('addFundsModal'));
        this.loadDashboard();
    }

    openModal(modal) {
        modal.classList.add('active');
    }

    closeModal(modal) {
        modal.classList.remove('active');
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification show ${type}`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }

    saveData() {
        localStorage.setItem('wallet', this.wallet.toString());
        localStorage.setItem('portfolio', JSON.stringify(this.portfolio));
        localStorage.setItem('watchlist', JSON.stringify(this.watchlist));
        localStorage.setItem('tradeHistory', JSON.stringify(this.tradeHistory));
    }
}

// Initialize app
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new PaperTradingApp();
    
    // Refresh prices every 60 seconds (only portfolio stocks)
    setInterval(() => {
        app.refreshAllPrices();
    }, 60000);
});
