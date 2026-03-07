import { WebSocketServer, WebSocket } from 'ws';

const DEFAULT_PORT = 9527;
let port = DEFAULT_PORT;
const clients = new Set();
let wss = null;

function startServer(p) {
    wss = new WebSocketServer({ port: p });

    wss.on('connection', (ws) => {
        clients.add(ws);
        console.log(`[plugin-voice] Client connected (total: ${clients.size})`);

        ws.on('close', () => {
            clients.delete(ws);
            console.log(`[plugin-voice] Client disconnected (total: ${clients.size})`);
        });

        ws.on('error', (err) => {
            console.warn('[plugin-voice] WebSocket error:', err.message);
            clients.delete(ws);
        });
    });

    wss.on('error', (err) => {
        console.error('[plugin-voice] WebSocket server error:', err.message);
    });

    console.log(`[plugin-voice] WebSocket server started on port ${p}`);
}

function broadcast(text) {
    const payload = JSON.stringify({ type: 'text', text });
    let sent = 0;
    for (const client of clients) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(payload);
            sent++;
        }
    }
    return sent;
}

export const info = {
    id: 'plugin-voice',
    name: 'Plugin Voice Relay',
    description: 'Relays SillyTavern AI responses to plugin-voice Android app via WebSocket',
};

export async function init(router) {
    startServer(port);

    // Receive text from the client extension and broadcast to Android clients
    router.post('/relay', (req, res) => {
        const { text } = req.body;
        if (!text || typeof text !== 'string') {
            return res.status(400).json({ error: 'text field required' });
        }
        const sent = broadcast(text);
        res.json({ ok: true, clients: clients.size, sent });
    });

    // Status endpoint for diagnostics
    router.get('/status', (req, res) => {
        res.json({ port, clients: clients.size });
    });
}

export async function exit() {
    if (wss) {
        wss.close();
        console.log('[plugin-voice] WebSocket server stopped');
    }
}
