# Reflections

---

## Answers to Reflection Questions

### The starter code

1. Trace what happens from the moment the server sends a `price-update` message until the new price, its percentage change, and its history are shown in a `<stock-info>`. Name each function and component involved, and say where information is passed by an *event* and where it is passed by a *property*. Be sure to explain how `<stock-info>` works out its previous price and history.

The server's `broadcastPriceUpdates()` function compares the current price snapshot with `lastPriceSnapshot`. When at least one price changed, `broadcastSSE()` sends a Server-Sent Event named `price-update`. The browser's `EventSource` listener in `static/index.html` receives that message and parses its `sse.data` array. For every update, the listener creates a `CustomEvent` named `stock-update` with `{ stock, value }` in `detail` and dispatches it on `document`.

This is the event-up and browser-publishing step. `<stock-dashboard>` is the only component that listens for `stock-update`, through `document.addEventListener` in `connectedCallback()`. Its `onStockUpdate()` method reads `e.detail` and assigns a new `prices` object using the spread syntax. Assigning a new object makes Lit notice the state change and schedule a render.

During rendering, `<stock-dashboard>` uses the `repeat` directive to create or reuse a keyed `<stock-info>` for every stock. It passes the stock's name and symbol and sets `.currentValue=${this.prices[s.symbol]}`. This is a property-down flow, not an event flow.

In `<stock-info>`, assigning `currentValue` triggers Lit's reactive update and calls `willUpdate(changedProperties)` before rendering. The map contains `currentValue` and its old value. If there was no old value, the component treats the first price as both the current and previous price. Otherwise, it assigns `previousValue` to the old value and adds that old value to `history`. The template computes `change = currentValue - previousValue`, the percentage, the sign and color, and renders the newest history values. Therefore, the SSE message starts in an event, the dashboard stores and forwards the price as a property, and the stock card derives its change and history locally.

### Validation with Zod

2. Your `refreshRateSchema` is used by both the browser and the server. What are the benefits of defining the validation rules once and sharing them? Since the browser now uses *exactly* the same rules as the server, why does the server still need to validate the data?

One shared Zod schema gives the browser and server exactly the same rules and custom messages. It removes duplicated hand-written checks, so a future limit or integer rule only needs to be changed in one place. Zod also normalizes input: `z.coerce.number()` turns strings such as `"200"` into a real number. The browser can display a clear first issue before a request is sent, while the server can use the same schema to produce structured field errors.

The server still has to validate because client-side validation is a convenience and cannot be trusted as a security boundary. Browser code can be bypassed with DevTools, modified, skipped by a stale cache, or called by a separate HTTP client. The server is the authoritative copy of the application state, so it must validate every request before changing `refreshRate`. Sharing the browser and server schema keeps the two checks consistent without treating client validation as sufficient.

### The watch list

3. Why does `<stock-info>` dispatch a `star-toggle` event instead of setting `this.starred` itself? Describe a specific problem that could happen if each `<stock-info>` managed its own `starred` value.

The watch list is shared application state owned by `<stock-dashboard>`, and both the All Stocks grid and watch list contain `<stock-info>` instances for the same stock. If a stock card changed only its own `starred` value, the other card could disagree and the watch list would not have a reliable source of truth. For example, clicking the grid star could fill that card while the watch-list card remained empty, or removing a stock through the watch list might not update the grid.

Dispatching `star-toggle` communicates the user's requested change upward. The dashboard receives the event, adds or removes the symbol in `watchList`, and then passes the resulting starred state back down to every relevant card. This makes the dashboard the one owner of the watch list and keeps every duplicate card synchronized.

4. Explain in detail what happens from the moment the user clicks the empty star on a stock in the "All Stocks" grid until that stock appears in the watch list with a filled star in both places. Name each component involved, and identify which steps are "props down" and which are "events up".

1. The user clicks an empty star inside stock info.
2. The onStarClick() method dispatches a star-toggle custom event containing the stock symbol and starred: true.
3. The event uses bubbles: true and composed: true so it can travel up through ancestor elements and across shadow DOM boundaries. This is events up.

## Learnings

I learned that shared schemas are useful for keeping client and server behavior consistent while still allowing each side to perform validation for its own purpose. I also learned a concrete Lit pattern for parent-owned state: children emit custom events for intent, and ancestors assign immutable state updates that flow back down as properties.

## Frustrations

The shadow DOM and the sequence of Lit updates required careful attention. It was easy to confuse a local card's state with the dashboard's shared state, and the repeat keys showed why keyed rendering matters when an array is reordered or filtered.

## Observations

The watch list was effective only because all star controls used the same event shape and the dashboard was the sole owner ofwatchList. Once that data flow was consistent, the grid and watch-list cards stayed synchronized even though they were separate component instances.


## AI Statement
Used claude in the assistance of this lab
https://claude.ai/share/5911ec86-402f-44fa-9bb0-faf248e1097b

