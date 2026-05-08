/**
 * chat.js
 * ──────────────────────────────────────────────────────────────────
 * AI Coach chat interface.
 *
 * Architecture:
 *   - Maintains a local chatHistory array (last 16 messages)
 *   - Sends conversation history to /ai/chat on every message
 *   - The backend system prompt includes the user's full profile,
 *     workout history, and diet plan — so Alex knows the user
 *
 * API calls:
 *   POST /ai/chat  { message: str, history: [...] }
 *                  → { reply: str }
 *
 * State:
 *   chatHistory      — rolling message history (max 16)
 *   chatTyping       — prevents sending while waiting for a reply
 *   chatInitialized  — guards against double-initialisation
 *
 * Dependencies: api.js, auth.js (getUser)
 */

// ── Module state ──────────────────────────────────────────────────
let chatHistory     = [];
let chatTyping      = false;
let chatInitialized = false;

// ── Init ──────────────────────────────────────────────────────────
/**
 * initChat
 * Called once when the chat page is first opened.
 * Sends a personalised greeting after a short delay.
 */
function initChat() {
  chatInitialized = true;
  const user = getUser();
  const name = user?.name?.split(' ')[0] || 'there';

  setTimeout(() => {
    appendBotMsg(
      `Hey ${name}! 👋 I'm Alex, your AI personal trainer.\n\n` +
      `I know your full profile — your goal, training schedule, gym equipment, and diet plan. ` +
      `Ask me anything about:\n\n` +
      `- Today's workout and how to progress it\n` +
      `- What to eat and when\n` +
      `- How to recover faster\n` +
      `- Exercise form and technique\n\n` +
      `What's on your mind?`
    );
  }, 400);
}

// ── Quick-reply chips ─────────────────────────────────────────────
/**
 * chatChip
 * Fill the input with the chip's text and immediately send.
 *
 * @param {HTMLElement} el  — the chip element that was clicked
 */
function chatChip(el) {
  document.getElementById('chat-input').value = el.textContent.trim();
  chatSend();
}

// ── Input handlers ────────────────────────────────────────────────
/**
 * chatKey
 * Send on Enter (without Shift). Allow Shift+Enter for line breaks.
 *
 * @param {KeyboardEvent} e
 */
function chatKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    chatSend();
  }
}

/**
 * chatResize
 * Auto-grow the textarea up to maxHeight as the user types.
 *
 * @param {HTMLTextAreaElement} el
 */
function chatResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

// ── Message renderers ─────────────────────────────────────────────
/**
 * appendBotMsg
 * Add a bot message bubble to the chat thread.
 * Supports **bold** markdown and line breaks.
 *
 * @param {string} text  — plain text or text with **bold** markers
 */
function appendBotMsg(text) {
  const msgs = document.getElementById('chat-messages');
  const div  = document.createElement('div');
  div.className = 'chat-msg bot';

  const formatted = text
    .replace(/\n/g, '<br>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  div.innerHTML = `
    <div style="display:flex;gap:12px;align-items:flex-start;max-width:680px">
      <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,var(--green),#00c853);
                  display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">💪</div>
      <div>
        <div style="background:var(--bg3);border:1px solid var(--border2);border-radius:0 12px 12px 12px;
                    padding:12px 16px;font-size:14px;line-height:1.6;color:var(--text)">
          ${formatted}
        </div>
        <div style="font-size:11px;color:var(--text3);margin-top:4px;padding-left:4px">
          ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>`;

  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

/**
 * appendUserMsg
 * Add a user message bubble to the chat thread.
 *
 * @param {string} text
 */
function appendUserMsg(text) {
  const user     = getUser();
  const initials = (user?.name || '?')
    .split(' ')
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const msgs = document.getElementById('chat-messages');
  const div  = document.createElement('div');
  div.className = 'chat-msg user';

  div.innerHTML = `
    <div style="display:flex;gap:12px;align-items:flex-start;max-width:680px;
                margin-left:auto;flex-direction:row-reverse">
      <div style="width:36px;height:36px;border-radius:50%;background:var(--bg4);
                  border:1px solid var(--border2);display:flex;align-items:center;
                  justify-content:center;font-size:12px;font-weight:700;color:var(--text);flex-shrink:0">
        ${initials}
      </div>
      <div style="background:var(--green-bg2);border:1px solid rgba(57,224,122,0.25);
                  border-radius:12px 0 12px 12px;padding:12px 16px;
                  font-size:14px;line-height:1.6;color:var(--text)">
        ${text.replace(/</g, '&lt;')}
      </div>
    </div>`;

  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

// ── Typing indicator ──────────────────────────────────────────────
function showTyping() {
  const msgs = document.getElementById('chat-messages');
  const div  = document.createElement('div');
  div.id        = 'typing-el';
  div.className = 'chat-msg bot';
  div.innerHTML = `
    <div style="display:flex;gap:12px;align-items:flex-start">
      <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,var(--green),#00c853);
                  display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">💪</div>
      <div style="background:var(--bg3);border:1px solid var(--border2);border-radius:0 12px 12px 12px;
                  padding:14px 20px;display:flex;gap:5px;align-items:center">
        <span style="width:7px;height:7px;border-radius:50%;background:var(--text3);
                     animation:typing-dot 1.2s infinite 0s"></span>
        <span style="width:7px;height:7px;border-radius:50%;background:var(--text3);
                     animation:typing-dot 1.2s infinite 0.2s"></span>
        <span style="width:7px;height:7px;border-radius:50%;background:var(--text3);
                     animation:typing-dot 1.2s infinite 0.4s"></span>
      </div>
    </div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function removeTyping() {
  document.getElementById('typing-el')?.remove();
}

// ── Send ──────────────────────────────────────────────────────────
/**
 * chatSend
 * Read the textarea, send to /ai/chat with conversation history,
 * display the reply.
 */
async function chatSend() {
  const input = document.getElementById('chat-input');
  const text  = input.value.trim();
  if (!text || chatTyping) return;

  input.value        = '';
  input.style.height = 'auto';
  chatTyping         = true;

  appendUserMsg(text);
  chatHistory.push({ role: 'user', content: text });
  showTyping();

  try {
    const res = await apiFetch('/ai/chat', {
      method: 'POST',
      body:   JSON.stringify({
        message: text,
        history: chatHistory.slice(-8), // send last 8 turns for context
      }),
    });

    removeTyping();

    if (!res) {
      appendBotMsg('Session expired. Please sign in again.');
      return;
    }

    if (!res.ok) {
      const err = await res.json();
      // Always show the real error — never a fake fallback
      appendBotMsg(`⚠️ ${err.detail || 'AI service error. Please check your GROQ_API_KEY and try again.'}`);
      return;
    }

    const data = await res.json();
    appendBotMsg(data.reply);

    chatHistory.push({ role: 'assistant', content: data.reply });
    // Keep the rolling history window at 16 entries (8 turns)
    if (chatHistory.length > 16) chatHistory = chatHistory.slice(-16);

  } catch (e) {
    removeTyping();
    appendBotMsg(`⚠️ Cannot reach the server. Make sure the backend is running on port 8000.`);
  } finally {
    chatTyping = false;
  }
}
