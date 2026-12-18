import { LitElement, html } from 'https://cdn.jsdelivr.net/gh/lit/dist@3/all/lit-all.min.js';
import { stockInfoCss } from './stock-info.css.js';
export class StockInfo extends LitElement {
    constructor() {
        super();
        this.currentValue = null;  // current price (passed down from the parent component)
        this.previousValue = null; // previous price (worked out in willUpdate)
        this.history = [];         // last {maxHistory} prices (worked out in willUpdate)
        this.maxHistory = 6;       // how many previous values do we want to keep
        this.starred = false;
    }
    static styles = [stockInfoCss];
    static properties = {
        currentValue: { type: Number },
        name: { type: String },
        symbol: { type: String },
        starred: { type: Boolean },
        // Internal state: worked out by this component itself, never set from outside
        previousValue: { state: true },
        history: { state: true }
    }

    onStarClick() {
        this.dispatchEvent(new CustomEvent('star-toggle', {
            detail: {
                symbol: this.symbol,
                starred: !this.starred
            },
            bubbles: true,
            composed: true
        }));
    }

    // NOTE: This component does NOT listen for 'stock-update' events. Its parent listens for them and
    // passes the new price down to us by setting our currentValue property, which makes Lit re-render us.

    // Lit calls willUpdate just before each render. changedProperties is a Map containing each property
    // that has changed since the last render, mapped to its OLD value. This lets us work out the
    // previous price and history from the change in currentValue.
    willUpdate(changedProperties) {
        if (!changedProperties.has('currentValue')) return;

        const oldValue = changedProperties.get('currentValue');
        if (oldValue == null) {
            // This is the first price we've been given, so there is no 'previous' price yet; use the current one
            this.previousValue = this.currentValue;
        } else {
            this.previousValue = oldValue;
            this.history.push(oldValue);
            if(this.history.length >= this.maxHistory) {
                this.history.shift()
            }
        }
    }

    render() {
        const change = this.currentValue - this.previousValue;
        const changePct = ((change / this.previousValue) * 100) || 0;
        const sign = change >= 0 ? '+' : '-';
        const colorCls = change >= 0 ? 'green' : 'red';
        if(!this.name) {
            return html`<p>Oh noo no name!</p>`;
        }
        return html`
        <div class="stock-info">
            <div class="name">
                <strong>${this.name} ${this.symbol}</strong>
                <button
                    class="star"
                    title=${this.starred ? 'Remove from watch list' : 'Add to watch list'}
                    aria-label=${this.starred ? 'Remove from watch list' : 'Add to watch list'}
                    @click=${() => this.onStarClick()}
                >${this.starred ? '★' : '☆'}</button>
            </div>
            <div class="stock-details">
                <div>
                    <div class="value">
                        ${this.currentValue != null
                        ? '$' + this.currentValue.toFixed(2)
                        : '—'}
                    </div>
                    <div class="change ${colorCls}">
                        ${this.currentValue != null
                        ? sign + Math.abs(changePct).toFixed(2) + '%'
                        : ''}
                    </div>
                </div>
                <div>
                    <ul class="history">
                    ${this.history.toReversed().map(v => html`<li>$${v.toFixed(2)}</li>`)}
                    </ul>
                </div>
            </div>
        </div>
        `;
    }
}
customElements.define('stock-info', StockInfo);
