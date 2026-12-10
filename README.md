# Validation with Zod & Component Communication in Lit

## Setup

1. Click the 'Use this template' button near the top right of this repo.
2. Create a new PRIVATE repo under YOUR GitHub account with the name csd217-26f-lab-6
3. Add your instructor as a collaborator in your repo
4. Clone that repo to your dev machine (either your own machine or a Codespace)
5. Switch to a branch named lab-6

## Assignment Objectives

Continue developing your stock ticker application.

In the previous labs, you built a server that manages the refresh rate through `GET`, `PUT` and `DELETE` `/refreshRate` endpoints and pushes price updates to the client using Server-Sent Events. The refresh rate is validated by hand-written checks, once in the browser and again on the server.

In this lab, you will...

- Replace the hand-written refresh rate validation with a single [Zod](https://zod.dev/) schema that is shared by the browser and the server.
- Add a **watch list** to the app: users can 'star' any stock to add it to their watch list, and 'unstar' it to remove it.

### What's changed since lab 4

The starter code is a working solution to lab 4, with some important changes to prepare for this lab:

- The grid of `<stock-info>` elements is no longer built in `index.html`. It is now rendered by a new `<stock-dashboard>` component (`static/components/stock-dashboard.js`). `index.html` creates one `<stock-dashboard>` and gives it the list of stocks and their starting prices. `<stock-dashboard>` is the *parent* of all the stock components, so it is where you'll keep the watch list.
- **Price updates now flow *down* through properties.** In lab 4, every `<stock-info>` listened for `stock-update` events on `document` and ignored the ones for other stocks. Now, `<stock-dashboard>` is the **only** component that listens for `stock-update` events. It stores each new price in its `prices` property, which makes Lit re-render it, and passes each price down to the matching `<stock-info>` by setting its `currentValue` property.
- `<stock-info>` no longer listens for any events. It works out its `previousValue` and `history` itself in Lit's [`willUpdate`](https://lit.dev/docs/components/lifecycle/#willupdate) lifecycle method, whenever its `currentValue` changes.
- The grid's CSS has moved into `static/components/stock-grid.css.js` so that more than one component can use it.
- All the components import Lit from `lit-all.min.js` rather than `lit-core.min.js`. `lit-all` also includes Lit's *directives*, such as [`repeat`](https://lit.dev/docs/templates/lists/#the-repeat-directive), which you'll need in Part B.

### Before you start: study the starter code

> **Read the starter code thoroughly before you write any code for this lab.** Part B asks you to extend the design used in the starter, and it will be very difficult to do that without understanding how the starter works. The first reflection question is also about the starter code.

Read every file in `static/` (`index.html` and everything in `static/components/`) and the comments in them, then make sure you can answer these questions:

- Where is the `EventSource` created, and what happens when a `price-update` message arrives from the server?
- Which component listens for `stock-update` events, and what does it do with each one?
- What does `{ ...this.prices, [stock]: value }` in `stock-dashboard.js` create, and why is it used instead of `this.prices[stock] = value`? (Read the comment above it carefully. This syntax is new, and you will need the same idea in Part B.)
- How does a new price get from `<stock-dashboard>` into a `<stock-info>`?
- How does `<stock-info>` know its previous price? (See [`willUpdate`](https://lit.dev/docs/components/lifecycle/#willupdate) and the comments above it.)
- What does `repeat(...)` in `stock-dashboard.js` do, and what are its three arguments for?

**TIP**: To watch it happen, add `console.log` statements to `onStockUpdate` in `stock-dashboard.js` and to `willUpdate` in `stock-info.js`, turn on updates, and watch the Devtools Console. You can also set breakpoints in the Devtools **Sources** tab. (Remove your `console.log`s once you're done: there are a lot of updates!)

## Running the App

Make sure dependencies are installed with `npm install`.

Run the app server using `npm start` and browse to http://localhost:8080 once the server is running. (If you're using a devcontainer or Codespace, VS Code *forwards* port 8080 to your machine; see the **Ports** tab.)

`npm start` uses `nodemon`, so the server restarts whenever you save a server-side `.js` file such as `index.js`. (It checks the files for changes every second or so, because file-change notifications don't reach a container when the project is in a Windows folder.) It doesn't restart for changes to `static/components/`, because those files only run in the browser: just refresh the page.

## Part A - Validation with Zod

Right now, the refresh rate rules (a number between 50 and 5000) are written twice: once in `validateInput` in `index.html`, and again in the `PUT /refreshRate` endpoint in `index.js`. The two versions are already slightly different, and keeping them in sync as rules change is error-prone.

[Zod](https://zod.dev/) is a library for describing the *shape* of your data as a **schema**. You can then ask the schema to check (*parse*) any value. Zod either gives you back clean, correctly-typed data or tells you exactly what was wrong with it. Because Zod runs in both Node.js and the browser, you can write the schema **once** and use it on both sides.

1. Install Zod: `npm install zod@4.6.7`
2. Create a new file `static/schemas.js`. It's in `static/` so that the browser can load it, but the server will import it too. In it:
    1. Import Zod: `import { z } from 'zod';`
    2. Export a schema named `refreshRateSchema` that describes the body of a `PUT /refreshRate` request: an object with a `refreshRate` property that must be...
        - a number. Values from an `<input>` and from JSON request bodies may be strings such as `"200"`, so use [`z.coerce.number()`](https://zod.dev/api#coercion) to convert them to numbers first
        - a whole number (`.int()`)
        - at least 50 and at most 5000 (`.min()` and `.max()`)
    3. Give each rule a helpful, human-readable [custom error message](https://zod.dev/error-customization), e.g. `Refresh rate must be at least 50 ms`. (To customize the 'not a number' message, pass `{ error: '...' }` to `z.coerce.number()`.)
    4. **TIP**: You can try out your schema in a Node.js REPL. Run `node`, then `const { refreshRateSchema } = await import('./static/schemas.js')`, then `refreshRateSchema.safeParse({ refreshRate: 'abc' })`.
3. In `index.js`, replace the hand-written validation in the `PUT /refreshRate` endpoint:
    1. Import `z` from `zod` and `refreshRateSchema` from `./static/schemas.js`
    2. Use [`refreshRateSchema.safeParse(...)`](https://zod.dev/basics#handling-errors) to validate `req.body`. (Use `safeParse`, which returns a result object, not `parse`, which throws an error.)
    3. If the data is invalid, respond with status 400 and a JSON body of the form `{ error: "Invalid request body", details: ... }`, where `details` is the `fieldErrors` property of [`z.flattenError(...)`](https://zod.dev/error-formatting#zflattenerror) for the parse error.
    4. If the data is valid, update the refresh rate using the **parsed** value (`result.data`), not `req.body`. (Why? `result.data.refreshRate` is guaranteed to be a number, even if the client sent the string `"200"`.)
    5. Remove anything left over from the old validation that is no longer used.
4. In `index.html`:
    1. The browser doesn't know where to find the package `'zod'` that `schemas.js` imports. Tell it, by adding an [import map](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script/type/importmap) **above** the existing `<script type="module">`:
        ```html
        <script type="importmap">
          {
            "imports": {
              "zod": "https://cdn.jsdelivr.net/npm/zod@4.6.7/+esm"
            }
          }
        </script>
        ```
        (Notice that this is the same version of Zod that you installed for the server.)
    2. Import `refreshRateSchema` from `./schemas.js`
    3. Replace the hand-written checks in `validateInput` with `refreshRateSchema.safeParse(...)`. If the input is invalid, display the `message` of the first issue in the parse error (`result.error.issues`) in the `#input-errors` element. If it's valid, send the **parsed** data in the body of the `PUT` request.
5. **OBSERVE**: Try entering `abc`, `20`, `12.5`, and `9000` in the refresh rate input. You should see a different, helpful error message for each, and no `PUT` request should be sent. A valid value should still update the refresh rate.
6. **DELIVERABLE**: Your client now refuses to send invalid data, so the only way to test the server's validation is to bypass the client. In your browser Devtools **Console**, use `fetch` to send a `PUT /refreshRate` request with an invalid body, and log the JSON response. Take a screenshot showing your `fetch` code and the `400` response with its `details`, and add it to this repository.

## Part B - A watch list

Users want to keep an eye on a few favourite stocks without scrolling through the whole grid. You will let them **star** a stock to add it to a **watch list** at the top of the page, and **unstar** it (in either place) to remove it.

When you're done, the components will be arranged like this:

```
<stock-dashboard>             owns the watch list (an array of symbols)
├── <watch-list>              shows a <stock-info> for each symbol on the watch list
│   ├── <stock-info>  ★
│   └── ...
└── <div class="stock-grid">  shows a <stock-info> for every stock
    ├── <stock-info>  ☆
    ├── <stock-info>  ★
    └── ...
```

Several components need to know what's on the watch list, so the list must live in a component that is an ancestor of all of them: `<stock-dashboard>`. Information will flow in two directions:

- **Props down**: the dashboard passes the watch list (or whether a stock is starred) *down* to its children as properties, just as the starter code already does for prices.
- **Events up**: when the user clicks a star, the `<stock-info>` doesn't change anything itself. It dispatches an event that travels *up* to the dashboard, which updates the watch list. Lit then re-renders, and the new values flow back down.

### Starring a stock

1. In `static/components/stock-info.js`:
    1. Add a Boolean property named `starred` (default `false`).
    2. Add a `<button>` with the class `star` inside the `<div class="name">`, right after the `<strong>` that shows the stock's name. (The CSS for it is already in `stock-info.css.js`.) It should show `★` when the stock is starred and `☆` when it isn't. Also give it a `title` that describes what clicking it will do (e.g. `Add to watch list`).
    3. When the button is clicked, dispatch a `CustomEvent` named `star-toggle` from the `<stock-info>` element (`this.dispatchEvent(...)`).
        - Its `detail` must be `{ symbol: <this stock's symbol>, starred: <the NEW starred value the user wants> }`.
        - Set `bubbles: true` so that the event travels up to ancestor elements.
        - Set `composed: true` so that the event can also travel out of the *shadow DOM* of whichever component contains this `<stock-info>`. (See [Lit: Dispatching events](https://lit.dev/docs/components/events/#dispatching-events).)
    4. **Do not** change `this.starred` in the click handler. The dashboard decides what's starred, and will pass the new value back down to you.
2. In `static/components/stock-dashboard.js`:
    1. Add a `watchList` property that holds an array of symbols (default `[]`). Nothing outside the dashboard should set it, so make it [internal reactive state](https://lit.dev/docs/components/properties/#internal-reactive-state) (`{ state: true }`).
    2. Add an `onStarToggle(e)` method that adds `e.detail.symbol` to the watch list if `e.detail.starred` is `true`, or removes it if it's `false`. Don't add a symbol that's already on the list. **Important**: assign a *new* array to `this.watchList`; don't `push` to, or `splice`, the existing one. This is the same reason `onStockUpdate` creates a new `prices` object: Lit only re-renders when a property is assigned a value that is different from the old value (`!==`). Arrays have a spread syntax too: `[...this.watchList, symbol]` creates a new array containing everything in `this.watchList`, followed by `symbol`. To remove a symbol, [`filter`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter) also returns a new array.
    3. Wrap everything in the dashboard's template in a `<div>`, and listen for `star-toggle` events on it [declaratively](https://lit.dev/docs/components/events/#adding-event-listeners-in-the-element-template) with `@star-toggle=${...}`.
    4. Pass each `<stock-info>` in the grid a `.starred` property that is `true` if its symbol is on the watch list.
3. **OBSERVE**: Clicking a star in the grid should now fill it in, and clicking it again should empty it. If it doesn't, check the Devtools Console for errors, and add a `console.log` to `onStarToggle` to see whether the event is reaching the dashboard.

### The `<watch-list>` component

4. Create a new component in `static/components/watch-list.js`. Use `stock-dashboard.js` as an example.
    1. Name its class `WatchList` and define it as the custom element `<watch-list>`.
    2. Give it the following properties:
        - `symbols` (Array): the symbols on the watch list, e.g. `['AAPL', 'MSFT']`
        - `stocks` (Array): the list of `{ symbol, name }` for all stocks, so that it can look up each stock's name
        - `prices` (Object): the latest price for each symbol
    3. Use the `stockGridCss` styles (see `stock-dashboard.js`).
    4. Render a `<section>` containing an `<h2>Watch List</h2>` heading, followed by...
        - if there are no symbols on the watch list: a short message telling the user to star a stock to add it.
        - otherwise: a `<div class="stock-grid">` containing one `<stock-info>` element for each symbol in `symbols`, with its `.name`, `.symbol`, `.currentValue`, and `.starred` (always `true`) properties set.
    5. Render the list of `<stock-info>` elements with Lit's [`repeat` directive](https://lit.dev/docs/templates/lists/#the-repeat-directive), using the symbol as the *key*, the way `stock-dashboard.js` does for the grid. Unlike `.map()`, `repeat` keeps each `<stock-info>` element (and its price history) attached to its stock when other stocks are added to or removed from the list.
5. In `static/components/stock-dashboard.js`:
    1. Import `./watch-list.js`
    2. Render a `<watch-list>` *above* the "All Stocks" section (inside the `<div>` you added), passing it `.symbols`, `.stocks` and `.prices`.
6. **OBSERVE**: Turn on updates and star a few stocks. Each should appear in the watch list in the order you starred it, and its price should update along with the same stock in the grid. Unstarring a stock in **either** the watch list or the grid should remove it from the watch list and empty its star in the grid. Try removing a stock from the middle of the watch list: the others should keep their price history.
7. **DELIVERABLE**: Take a screenshot of your app showing at least three stocks on your watch list while updates are on, and add it to this repository.

## Part C - Reflection

Answer each of the questions in the `Reflection.md` document.

## Rubric

Your grade will be capped by the following limits:

- MAX 75% : incorrect lab setup / submission

Your grade will be determined by the following criteria (and the above limits):

| Criteria | Points | Description |
|---------|----------|-----------|
| Zod schema | 10 | `static/schemas.js` exports a correct `refreshRateSchema` with helpful custom error messages |
| Server-side validation | 10 | `PUT /refreshRate` validates with the shared schema, uses the parsed data, and responds `400` with `error` and `details` for invalid data; Devtools screenshot shows this |
| Client-side validation | 10 | `validateInput` uses the shared schema via an import map and displays Zod's error messages |
| Starring | 15 | `<stock-info>` displays a star that reflects its `starred` property and dispatches a correctly-formed `star-toggle` event without changing its own state |
| Watch list | 25 | `<stock-dashboard>` owns the watch list and updates it immutably in response to `star-toggle` events; `<watch-list>` renders a keyed `<stock-info>` for each symbol; starring and unstarring work from both the grid and the watch list |
| Reflections | 30 | Thorough, correct, and non-AI-generated responses to reflection questions |
