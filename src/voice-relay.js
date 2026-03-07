import { WebSocketServer, WebSocket } from 'ws';
import express from 'express';

const PORT = 9528;
const clients = new Set();
let wss = null;

/**
 * Start the WebSocket server that the Android plugin-voice app connects to.
 * Messages are broadcast as {type:"text", text:"..."} matching the
 * DictationWebSocketServer protocol used by the plugin-voice Android layer.
 */
export function startVoiceRelay() {
    wss = new WebSocketServer({ port: PORT });

    wss.on('connection', (ws) => {
        clients.add(ws);
        console.log(`[voice-relay] Client connected (total: ${clients.size})`);

        ws.on('close', () => {
            clients.delete(ws);
            console.log(`[voice-relay] Client disconnected (total: ${clients.size})`);
        });

        ws.on('error', (err) => {
            console.warn('[voice-relay] WebSocket error:', err.message);
            clients.delete(ws);
        });
    });

    wss.on('error', (err) => {
        console.error('[voice-relay] WebSocket server error:', err.message);
    });

    console.log(`[voice-relay] WebSocket server started on port ${PORT}`);
}

/**
 * Broadcast text to all connected plugin-voice clients.
 * @param {string} text The AI response text to broadcast.
 * @returns {number} Number of clients the message was sent to.
 */
export function broadcastToVoice(text) {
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

export const router = express.Router();

// Receive the completed AI response from the client extension and relay to Android
router.post('/relay', (req, res) => {
    const { text } = req.body;
    if (!text || typeof text !== 'string') {
        return res.status(400).json({ error: 'text field required' });
    }
    const sent = broadcastToVoice(text);
    res.json({ ok: true, clients: clients.size, sent });
});

// Diagnostic endpoint
router.get('/status', (req, res) => {
    res.json({ port: PORT, clients: clients.size });
});
