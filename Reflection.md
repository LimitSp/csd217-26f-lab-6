# Reflections

---

## Answers to Reflection Questions

### The starter code

1. Trace what happens from the moment the server sends a `price-update` message until the new price, its percentage change, and its history are shown in a `<stock-info>`. Name each function and component involved, and say where information is passed by an *event* and where it is passed by a *property*. Be sure to explain how `<stock-info>` works out its previous price and history.

### Validation with Zod

2. Your `refreshRateSchema` is used by both the browser and the server. What are the benefits of defining the validation rules once and sharing them? Since the browser now uses *exactly* the same rules as the server, why does the server still need to validate the data?

### The watch list

3. Why does `<stock-info>` dispatch a `star-toggle` event instead of setting `this.starred` itself? Describe a specific problem that could happen if each `<stock-info>` managed its own `starred` value.

4.  Explain in detail what happens from the moment the user clicks the empty star on a stock in the "All Stocks" grid until that stock appears in the watch list with a filled star in both places. Name each component involved, and identify which steps are "props down" and which are "events up".

---

## Learnings

## Frustrations

## Observations

---

# AI Statement

- I did not use any AI
