// main.js – handles model loading, article generation, and session history

const USER_ID_KEY = 'ag_user_id';
const STORAGE_PREFIX = 'ag_data_';

// Initialize User Session
function initUser() {
    let uid = localStorage.getItem(USER_ID_KEY);
    if (!uid) {
        uid = 'user_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem(USER_ID_KEY, uid);
    }
    document.getElementById('user-session-id').textContent = uid;
    renderHistory();
}

// Get saved articles for current user
function getHistory() {
    const uid = localStorage.getItem(USER_ID_KEY);
    const data = localStorage.getItem(STORAGE_PREFIX + uid);
    return data ? JSON.parse(data) : [];
}

// Save article to history
function saveArticle(title, content, model) {
    const uid = localStorage.getItem(USER_ID_KEY);
    const history = getHistory();
    const newArticle = {
        id: Date.now().toString(),
        title: title,
        content: content,
        model: model,
        timestamp: new Date().toISOString()
    };

    // Add to beginning
    history.unshift(newArticle);
    localStorage.setItem(STORAGE_PREFIX + uid, JSON.stringify(history));
    renderHistory();
}

// Render history list in sidebar
function renderHistory() {
    const history = getHistory();
    const listEl = document.getElementById('history-list');

    if (history.length === 0) {
        listEl.innerHTML = '<p class="text-sm text-gray-400 text-center italic mt-4">Belum ada riwayat.</p>';
        return;
    }

    listEl.innerHTML = '';
    history.forEach(item => {
        const div = document.createElement('div');
        div.className = 'p-3 bg-white border border-gray-200 rounded cursor-pointer hover:border-blue-400 hover:shadow-sm transition group';
        div.onclick = () => loadArticle(item);

        const date = new Date(item.timestamp).toLocaleDateString('id-ID', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

        div.innerHTML = `
            <h4 class="text-sm font-semibold text-gray-700 truncate group-hover:text-blue-600">${item.title}</h4>
            <div class="flex justify-between items-center mt-1">
                <span class="text-[10px] text-gray-400 uppercase tracking-wider">${item.model.split('/')[0]}</span>
                <span class="text-[10px] text-gray-400">${date}</span>
            </div>
        `;
        listEl.appendChild(div);
    });
}

// Load article into main view
function loadArticle(article) {
    // Current rendered
    document.getElementById('current-article-title').textContent = article.title;

    // Use marked for rendering if available, else plain text
    const outputEl = document.getElementById('markdown-output');
    if (window.marked) {
        outputEl.innerHTML = marked.parse(article.content);
    } else {
        outputEl.textContent = article.content;
    }

    // Prepare hidden inputs or just state for download
    outputEl.dataset.rawContent = article.content;
    outputEl.dataset.title = article.title;

    // Enable buttons
    document.getElementById('copyBtn').disabled = false;
    document.getElementById('downloadBtn').disabled = false;
}

// Utility: fetch JSON file containing free models
async function loadModels() {
    try {
        const response = await fetch('extracted_free_models.json');
        if (!response.ok) throw new Error('Failed to load models');
        const models = await response.json();
        const select = document.getElementById('modelSelect');
        models.forEach(m => {
            const option = document.createElement('option');
            option.value = m.id; // use the model id for API
            option.textContent = m.name;
            select.appendChild(option);
        });
    } catch (e) {
        console.error(e);
        // alert('Could not load model list.');
    }
}

// Generate article using OpenRouter API with 2-Agent Workflow
async function generateArticle() {
    const model = document.getElementById('modelSelect').value;
    const title = document.getElementById('titleInput').value.trim();
    const length = document.getElementById('lengthSelect').value;

    if (!model) { alert('Harap pilih model'); return; }
    if (!title) { alert('Harap masukkan judul artikel'); return; }

    const btn = document.getElementById('generateBtn');
    const originalBtnText = btn.innerHTML;
    btn.disabled = true;

    // Helper to update button status
    const updateStatus = (msg) => {
        btn.innerHTML = `<svg class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> ${msg}`;
    };

    try {
        // --- Agent 1: The Outliner (Researcher) ---
        updateStatus("Agent 1: Membuat Outline...");

        const outlinePayload = {
            model: model,
            messages: [{
                role: 'user',
                content: `Bertindaklah sebagai Researcher profesional. Buatlah outline/kerangka tulisan yang komprehensif untuk topik "${title}". Identifikasi poin-poin kunci yang harus dibahas.`
            }]
        };

        const resOutline = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                Authorization: 'Bearer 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',
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.href,
            },
            body: JSON.stringify(outlinePayload)
        });

        if (!resOutline.ok) throw new Error('Agent 1 Error: ' + resOutline.status);
        const dataOutline = await resOutline.json();
        const outline = dataOutline?.choices?.[0]?.message?.content || '';

        // --- Agent 2: The Writer (Content Creator) ---
        updateStatus("Agent 2: Menulis Artikel...");

        let lengthInstruction = '';
        switch (length) {
            case 'singkat': lengthInstruction = 'secara singkat (sekitar 300-500 kata)'; break;
            case 'menengah': lengthInstruction = 'dengan panjang menengah (sekitar 800-1200 kata)'; break;
            case 'panjang': lengthInstruction = 'secara panjang, mendalam, dan komprehensif (lebih dari 1500 kata)'; break;
            default: lengthInstruction = 'dengan panjang menengah';
        }

        const writerPayload = {
            model: model,
            messages: [
                { role: 'system', content: 'Anda adalah penulis artikel profesional berbahasa Indonesia.' },
                { role: 'user', content: `Berdasarkan outline berikut:\n\n${outline}\n\nTulislah artikel lengkap mengenai "${title}" ${lengthInstruction}. Gunakan format Markdown yang rapi (Heading, Bold, List).` }
            ]
        };

        const resWriter = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                Authorization: 'Bearer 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',
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.href,
            },
            body: JSON.stringify(writerPayload)
        });

        if (!resWriter.ok) throw new Error('Agent 2 Error: ' + resWriter.status);
        const dataWriter = await resWriter.json();
        const finalArticle = dataWriter?.choices?.[0]?.message?.content || '';

        // Save and Display
        saveArticle(title, finalArticle, model);

        // Auto load the new article
        loadArticle({ title, content: finalArticle });

    } catch (err) {
        console.error(err);

        let userMessage = 'Terjadi kesalahan yang tidak diketahui. Cek console untuk detail.';
        let detailMessage = err.message;

        if (err.message.includes('429')) {
            userMessage = 'Batas Request Tercapai (Rate Limit 429).';
            detailMessage = 'Anda telah mencapai batas penggunaan gratis OpenRouter atau Model ini sedang sibuk. Silakan tunggu beberapa saat atau coba ganti model lain.';
        } else if (err.message.includes('401')) {
            userMessage = 'Masalah Autentikasi (401).';
            detailMessage = 'API Key tidak valid atau saldo habis.';
        } else if (err.message.includes('503') || err.message.includes('502')) {
            userMessage = 'Server Model Sibuk.';
            detailMessage = 'Layanan OpenRouter user sedang mengalami beban tinggi.';
        }

        const outputEl = document.getElementById('markdown-output');
        outputEl.innerHTML = `
            <div class="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded shadow-sm" role="alert">
                <p class="font-bold flex items-center gap-2">
                    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                    ${userMessage}
                </p>
                <p class="text-sm mt-1 text-red-600">${detailMessage}</p>
            </div>
        `;

        // alert(userMessage + '\n' + detailMessage);
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalBtnText;
    }
}

// Copy markdown to clipboard
function copyMarkdown() {
    const el = document.getElementById('markdown-output');
    const text = el.dataset.rawContent || el.textContent;
    navigator.clipboard.writeText(text).then(() => {
        alert('Artikel berhasil disalin!');
    }).catch(() => alert('Gagal menyalin'));
}

// Download markdown as .md file
function downloadMarkdown() {
    const el = document.getElementById('markdown-output');
    const text = el.dataset.rawContent || el.textContent;
    const title = el.dataset.title || 'artikel';

    const blob = new Blob([text], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '_').toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    initUser();
    loadModels();
    document.getElementById('generateBtn').addEventListener('click', generateArticle);
    document.getElementById('copyBtn').addEventListener('click', copyMarkdown);
    document.getElementById('downloadBtn').addEventListener('click', downloadMarkdown);
});
