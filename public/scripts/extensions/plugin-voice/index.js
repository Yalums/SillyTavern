import { eventSource, event_types } from '../../../script.js';
import { getContext } from '../../extensions.js';

const MODULE_NAME = 'plugin-voice';

/**
 * After AI generation ends, relay the last AI message to the plugin-voice server plugin,
 * which forwards it to the Android app via WebSocket.
 */
eventSource.on(event_types.GENERATION_ENDED, async () => {
    try {
        const context = getContext();
        const chat = context.chat;
        if (!chat || chat.length === 0) return;

        const last = chat[chat.length - 1];
        if (!last || last.is_user || last.is_system) return;

        const text = last.mes;
        if (!text) return;

        const response = await fetch('/api/plugins/plugin-voice/relay', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        });

        if (!response.ok) {
            console.warn(`[${MODULE_NAME}] relay response not ok:`, response.status);
        }
    } catch (e) {
        // Silent fail — plugin-voice unavailability must not affect ST display
        console.warn(`[${MODULE_NAME}] relay failed:`, e.message);
    }
});

console.log(`[${MODULE_NAME}] Extension loaded`);
