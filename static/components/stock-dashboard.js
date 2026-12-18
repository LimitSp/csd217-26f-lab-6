import { LitElement, html, repeat } from 'https://cdn.jsdelivr.net/gh/lit/dist@3/all/lit-all.min.js';
import { stockGridCss } from './stock-grid.css.js';
import './stock-info.js';
import './watch-list.js';

/**
 * The top-level component of the app. Displays a <stock-info> for every stock.
 *
 * This is the 'parent' of all the stock components, so it is the place to keep any state
 * that more than one of them needs to know about.
 */
export class StockDashboard extends LitElement {
    constructor() {
        super();
        this.stocks = [];   // list of { symbol, name }
        this.prices = {};   // latest price for each symbol, e.g. { AAPL: 123.45, ... }
        this.watchList = [];
    }
    static styles = [stockGridCss];
    static properties = {
        stocks: { type: Array },
        prices: { type: Object },
        watchList: { state: true }
    }
    connectedCallback() {
        super.connectedCallback();
        document.addEventListener('stock-update', this.onStockUpdate);
    }

    disconnectedCallback() {
        document.removeEventListener('stock-update', this.onStockUpdate);
        super.disconnectedCallback();
    }

    // The dashboard is the ONLY component that listens for 'stock-update' events. It keeps the latest
    // prices and passes each price down to the <stock-info> elements as a property (see render()).
    // NOTE: An arrow function is used here so that 'this' is bound to this StockDashboard object rather than the caller
    onStockUpdate = (e) => {
        const { stock, value } = e.detail;

        // This creates a NEW object containing all the old prices, plus the new price for one stock:
        //
        //   ...this.prices    The 'spread' syntax copies every key and value from this.prices into the new object.
        //   [stock]: value    A 'computed' key: the square brackets mean "use the VALUE of the variable stock as
        //                     the key", not the word 'stock'. If stock is 'AAPL' and value is 123.45, this
        //                     is the same as writing AAPL: 123.45. It comes after the spread, so it replaces
        //                     the copied price for that stock.
        //
        // So, if this.prices is { AAPL: 100, MSFT: 200 }, and stock is 'AAPL' and value is 101, then
        // this.prices becomes a new object { AAPL: 101, MSFT: 200 }, and the old object is unchanged.
        //
        // Why not just this.prices[stock] = value? That changes the existing object, so this.prices would
        // still refer to the SAME object as before. Lit decides whether to re-render by comparing a
        // property's new value to its old value with !==, and an object is only !== a DIFFERENT object.
        // Lit would not notice the change, so it would never re-render, and the prices on the page
        // would never change.
        this.prices = { ...this.prices, [stock]: value };
    }

    onStarToggle = (e) => {
        const { symbol, starred } = e.detail;

        if (starred) {
            if (!this.watchList.includes(symbol)) {
                this.watchList = [...this.watchList, symbol];
            }
        } else {
            this.watchList = this.watchList.filter(item => item !== symbol);
        }
    }

    render() {
        return html`
        <div @star-toggle=${this.onStarToggle}>
            <watch-list
                .symbols=${this.watchList}
                .stocks=${this.stocks}
                .prices=${this.prices}
            ></watch-list>
        <section>
            <h2>All Stocks</h2>
            <div class="stock-grid">
                ${repeat(this.stocks, s => s.symbol, s => html`
                    <stock-info
                        .name=${s.name}
                        .symbol=${s.symbol}
                        .currentValue=${this.prices[s.symbol]}
                        .starred=${this.watchList.includes(s.symbol)}
                    ></stock-info>
                `)}
            </div>
        </section>
        </div>
        `;
    }
}
customElements.define('stock-dashboard', StockDashboard);
