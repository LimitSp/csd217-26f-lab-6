import express from 'express';
import { delay } from './util.js';
import {stocks} from './data/data.js';
import { getPriceSnapshot } from './data/prices.js';

const app = express();
const port = 8080;
const DEFAULT_REFRESH_RATE = 1000;
const MIN_REFRESH_RATE = 50;
const MAX_REFRESH_RATE = 5000;

app.use(express.static('static'));
app.use(express.json());

let refreshRate = DEFAULT_REFRESH_RATE;

app.get('/refreshRate', (req, res) => {
    res.status(200).json({ refreshRate });
});

// TODO: Replace this hand-written validation with the Zod schema per lab instructions
app.put('/refreshRate', (req, res) => {
    const newRate = req.body?.refreshRate;
    const parsedRate = Number(newRate);
    if (newRate === undefined
        || newRate === null
        || (typeof newRate === 'string' && newRate.trim() === '')
        || isNaN(parsedRate)
        || parsedRate < MIN_REFRESH_RATE
        || parsedRate > MAX_REFRESH_RATE
    ) {
        res.status(400).json({ error: "Invalid request body" });
        return;
    }
    refreshRate = parsedRate;
    res.status(200).json({ refreshRate });
});

app.delete('/refreshRate', (req, res) => {
    refreshRate = DEFAULT_REFRESH_RATE;
    res.status(200).json({ refreshRate });
});

app.get('/data', (req, res) => {
    res.status(200).json(stocks);
});

app.get('/prices', (req, res) => {
    res.status(200).json(getPriceSnapshot());
});

const sseClientResponses = new Set();
let lastPriceSnapshot = getPriceSnapshot();

function broadcastSSE(eventName, data) {
    const message = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of sseClientResponses) {
        res.write(message);
    }
}

async function broadcastPriceUpdates() {
    while (true) {
        await delay(refreshRate);

        const newPriceSnapshot = getPriceSnapshot();
        const updates = [];
        for (const symbol in newPriceSnapshot) {
            if (newPriceSnapshot[symbol] !== lastPriceSnapshot[symbol]) {
                updates.push({ stock: symbol, value: newPriceSnapshot[symbol] });
            }
        }
        lastPriceSnapshot = newPriceSnapshot;

        if (updates.length > 0) {
            broadcastSSE('price-update', updates);
        }
    }
}
broadcastPriceUpdates();

app.get('/prices/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    sseClientResponses.add(res);

    req.on('close', () => {
        sseClientResponses.delete(res);
    });
});

app.get('/error', (req, res) => {
    res.status(500).json({error: "oh noooo"});
});

app.use((_, res) => {
    // For our last middleware, if we got here, we didn't find the file, return a 404
    res.status(404).send('Not Found');
});


app.listen(port, (error) => {
    if (!error) {
        console.log(`listening on http://localhost:${port}`);
    } else {
        console.error(error);
    }
});
