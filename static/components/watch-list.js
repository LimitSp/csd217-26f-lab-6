import { LitElement, html, repeat } from 'https://cdn.jsdelivr.net/gh/lit/dist@3/all/lit-all.min.js';
import { stockGridCss } from './stock-grid.css.js';
import './stock-info.js';

export class WatchList extends LitElement {
    constructor() {
        super();
        this.symbols = [];
        this.stocks = [];
        this.prices = {};
    }

    static styles = [stockGridCss];
    static properties = {
        symbols: { type: Array },
        stocks: { type: Array },
        prices: { type: Object }
    };

    render() {
        return html`
        <section>
            <h2>Watch List</h2>
            ${this.symbols.length === 0
                ? html`<p>Star a stock to add it to your watch list.</p>`
                : html`
                    <div class="stock-grid">
                        ${repeat(this.symbols, symbol => symbol, symbol => {
                            const stock = this.stocks.find(item => item.symbol === symbol);
                            return html`
                                <stock-info
                                    .name=${stock?.name ?? ''}
                                    .symbol=${symbol}
                                    .currentValue=${this.prices[symbol]}
                                    .starred=${true}
                                ></stock-info>
                            `;
                        })}
                    </div>
                `
            }
        </section>
        `;
    }
}

customElements.define('watch-list', WatchList);
