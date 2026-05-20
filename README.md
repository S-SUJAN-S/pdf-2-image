# PDF to Image Converter 📄⚡🖼️

> An elite, high-performance, and privacy-preserving client-side single-page application that renders PDF documents into high-resolution images instantly inside the browser.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-pdf--2--image.netlify.app-9d4edd?style=for-the-badge&logo=netlify)](https://pdf-2-image.netlify.app/)
[![License: MIT](https://img.shields.io/badge/License-MIT-4361ee?style=for-the-badge)](LICENSE)
[![Privacy: 100% Client-Side](https://img.shields.io/badge/Privacy-100%25%20Client--Side-10b981?style=for-the-badge)](https://pdf-2-image.netlify.app/)

---

## 🌟 Live Experience

The application is deployed and live on Netlify! Anyone can experience it instantly with zero installation:
👉 **[https://pdf-2-image.netlify.app/](https://pdf-2-image.netlify.app/)**

---

## 🚀 Key Features

* **100% Private & Secure**: All PDF parsing and image rendering operations occur completely inside the browser's sandbox using `PDF.js` and the HTML5 Canvas API. **No files or data are ever uploaded to any server.**
* **High-Resolution DPI Scale**: Adjust the output resolution scale to suit your needs:
  * **1x (Standard)**: 72 DPI (lightweight previews)
  * **2x (High)**: 144 DPI (crystal-clear text/notes)
  * **3x (Very High)**: 216 DPI (super sharp rendering)
  * **4x (Ultra HD)**: 288 DPI (best for details and print)
* **Direct Folder Saving**: Uses the modern browser **Web File System Access API** to save converted pages directly to a selected folder on your device in one click (no manual download prompt loops!).
* **Zip Archiving**: Package all converted pages instantly into a single compressed ZIP file using client-side `JSZip`.
* **Zero-Leak Memory Optimization**: Explicitly manages GPU backing-store canvas states and worker thread memory contexts, enabling stable rendering of huge documents without causing browser crashes.
* **Modern Premium UI**: Built with a sleek dark-mode glassmorphic design, dynamic hover micro-animations, progress trackers, and an interactive page gallery with a lightbox zoom modal.

---

## 🛠️ Technology Stack

* **Core Structure**: Semantic HTML5 & Vanilla JavaScript (ES6+)
* **Styling System**: CSS3 with custom variables, responsive grids, and CSS backdrop-filters
* **PDF Engine**: Mozilla's `PDF.js` (v3.11.174)
* **Packaging Engine**: `JSZip` (v3.10.1)
* **Icons**: FontAwesome (v6.4.0)

---

## 💻 Local Development

Since the project is completely serverless and static, you can run it locally in seconds:

1. Clone this repository:
   ```bash
   git clone https://github.com/S-SUJAN-S/pdf-2-image.git
   cd pdf-2-image
   ```
2. Run a simple local HTTP server:
   * **Using Python**:
     ```bash
     python -m http.server 8000
     ```
   * **Using Node.js**:
     ```bash
     npm install -g serve
     serve .
     ```
3. Open your browser and navigate to `http://localhost:8000`.

---

## 🤝 Contributing

This is an open-source project, and contributions are welcome! If you'd like to improve the UI, add new layout views, or optimize rendering pipelines:
1. Fork the project.
2. Create your feature branch (`git checkout -b feature/CoolNewFeature`).
3. Commit your changes (`git commit -m 'Add some CoolNewFeature'`).
4. Push to the branch (`git push origin feature/CoolNewFeature`).
5. Open a Pull Request.

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for details.

