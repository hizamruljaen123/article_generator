# Agentic AI Article Generator

## 1. Multi Model (> 2 Model)

Aplikasi ini menggunakan multi, tetapi terintegrasi dengan **OpenRouter API** untuk menyediakan berbagai model gratis.

*   **Pilihan Model**: Daftar model diambil dari file `extracted_free_models.json` yang berisi puluhan opsi model terbaru (Llama 3, Mistral, Gemini Google, dll).
*   **Fleksibilitas**: Pengguna dapat memilih model mana pun dari dropdown untuk digunakan oleh Agent.

---

## 2. Pemenuhan Requirement Tools (Minimal 2 Tools)

Agent/Aplikasi dilengkapi dengan **Tools** fungsional untuk mengelola output:

1.  **Tool Copy (Clipboard Tool)**
    *   Fungsi: Menyalin hasil markdown mentah ke clipboard pengguna secara instan.
    *   Implementasi: Fungsi `copyMarkdown()` di JavaScript.
2.  **Tool Download (File Saver)**
    *   Fungsi: Menyimpan hasil sebagai file fisik (`.md`) ke perangkat pengguna.
    *   Implementasi: Fungsi `downloadMarkdown()` yang memanfaatkan Blob object.

---

## Cara Menjalankan Aplikasi

1.  **Persiapan**:
    *   Pastikan Anda memiliki web server lokal (XAMPP/Apache/Nginx) atau Live Server.
    *   Simpan folder project di root server (`htdocs` untuk XAMPP).

2.  **Instalasi**:
    *   Tidak ada instalasi backend (Node/PHP) yang rumit karena aplikasi berjalan Client-Side (HTML/JS).
    *   Cukup buka browser dan akses path folder, misal: `http://localhost/article_generator`.

3.  **Penggunaan**:
    *   Pilih **Model**.
    *   Ketik **Judul Artikel**.
    *   Pilih **Panjang** (Singkat/Menengah/Panjang).
    *   Klik **Generate**.
    *   Tunggu proses penulisan selesai.
    *   Gunakan tombol **Copy** atau **Download** untuk mengambil hasilnya.
