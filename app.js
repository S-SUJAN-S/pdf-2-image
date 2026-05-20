// Set PDF.js Worker Source
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// DOM Elements
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const fileInfoCard = document.getElementById('file-info-card');
const selectedFileName = document.getElementById('selected-file-name');
const selectedFileSize = document.getElementById('selected-file-size');
const removeFileBtn = document.getElementById('remove-file-btn');

const convertBtn = document.getElementById('convert-btn');
const formatSelect = document.getElementById('format-select');
const dpiBadge = document.getElementById('dpi-badge');
const scaleRadios = document.getElementsByName('scale');

const statusCard = document.getElementById('status-card');
const statusText = document.getElementById('status-text');
const progressPercent = document.getElementById('progress-percent');
const progressBarFill = document.getElementById('progress-bar-fill');
const pageCountStatus = document.getElementById('page-count-status');

const outputActionsCard = document.getElementById('output-actions-card');
const totalConvertedTxt = document.getElementById('total-converted-txt');
const clearAllBtn = document.getElementById('clear-all-btn');
const downloadZipBtn = document.getElementById('download-zip-btn');
const saveLocalBtn = document.getElementById('save-local-btn');

const emptyState = document.getElementById('empty-state');
const galleryGrid = document.getElementById('gallery-grid');

// Modal Elements
const imageModal = document.getElementById('image-modal');
const modalImg = document.getElementById('modal-img');
const modalCaption = document.getElementById('modal-caption');
const modalDownloadBtn = document.getElementById('modal-download-btn');
const modalCloseBtn = document.getElementById('modal-close-btn');

// State Variables
let currentFile = null;
let pdfDocument = null;
let convertedImages = []; // Stores objects: { name, dataUrl, blob }
let isConverting = false;

// Quality / DPI Mapping Info
const scaleInfo = {
    '1': { label: '1x (Standard - 72 DPI)', dpi: '72 DPI' },
    '2': { label: '2x (High - 144 DPI)', dpi: '144 DPI' },
    '3': { label: '3x (Very High - 216 DPI)', dpi: '216 DPI' },
    '4': { label: '4x (Ultra HD - 288 DPI)', dpi: '288 DPI' }
};

/* --- Event Listeners --- */

// Drag & Drop
['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    }, false);
});

['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
    }, false);
});

dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0 && files[0].type === 'application/pdf') {
        handleFileSelect(files[0]);
    } else {
        alert("Please drop a valid PDF file.");
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFileSelect(e.target.files[0]);
    }
});

removeFileBtn.addEventListener('click', resetApp);
clearAllBtn.addEventListener('click', resetApp);

// Quality Selector Update
scaleRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
        const val = e.target.value;
        dpiBadge.textContent = scaleInfo[val].label;
    });
});

// Conversion Action
convertBtn.addEventListener('click', startConversion);

// Zip Download Action
downloadZipBtn.addEventListener('click', downloadAllAsZip);

// Save Local Folder Action (Browser native File System Access API)
saveLocalBtn.addEventListener('click', saveImagesToLocalFolder);

// Modal Close Options
modalCloseBtn.addEventListener('click', () => {
    imageModal.style.display = 'none';
});
imageModal.addEventListener('click', (e) => {
    if (e.target === imageModal) {
        imageModal.style.display = 'none';
    }
});

/* --- Core Functions --- */

// Handle Selected PDF File
function handleFileSelect(file) {
    if (isConverting) return;
    
    currentFile = file;
    selectedFileName.textContent = file.name;
    selectedFileSize.textContent = formatBytes(file.size);
    
    // UI state updates
    fileInfoCard.style.display = 'block';
    dropZone.style.display = 'none';
    convertBtn.disabled = false;
    
    // Clear any previous outputs
    clearGallery();
}

// Convert bytes to readable string
function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

// Get Selected Scale Factor
function getSelectedScale() {
    let scale = 2.0;
    scaleRadios.forEach(radio => {
        if (radio.checked) {
            scale = parseFloat(radio.value);
        }
    });
    return scale;
}

// Start PDF Rendering Process
async function startConversion() {
    if (!currentFile || isConverting) return;

    isConverting = true;
    toggleControls(true);
    clearGallery();
    
    statusCard.style.display = 'block';
    emptyState.style.display = 'none';
    
    try {
        updateProgress(0, 'Reading PDF document...');
        
        // Read file as ArrayBuffer
        const fileReader = new FileReader();
        const arrayBuffer = await new Promise((resolve, reject) => {
            fileReader.onload = () => resolve(fileReader.result);
            fileReader.onerror = () => reject(fileReader.error);
            fileReader.readAsArrayBuffer(currentFile);
        });

        // Load PDF document using PDF.js
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        pdfDocument = await loadingTask.promise;
        const totalPages = pdfDocument.numPages;
        
        updateProgress(0, `Found ${totalPages} pages. Starting conversion...`, 0, totalPages);
        
        const scale = getSelectedScale();
        const format = formatSelect.value;
        const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
        
        convertedImages = [];
        galleryGrid.style.display = 'grid';

        // Render pages sequentially
        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
            if (!isConverting) break; // User aborted or reset
            
            updateProgress(
                Math.round(((pageNum - 1) / totalPages) * 100),
                `Rendering page ${pageNum} of ${totalPages}...`,
                pageNum - 1,
                totalPages
            );
            
            const page = await pdfDocument.getPage(pageNum);
            
            // Render at high-quality scale factor
            const viewport = page.getViewport({ scale: scale });
            
            // Setup hidden canvas
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            
            const renderContext = {
                canvasContext: ctx,
                viewport: viewport
            };
            
            await page.render(renderContext).promise;
            
            // Get Image Data
            const dataUrl = canvas.toDataURL(mimeType, 0.95);
            
            // Convert to Blob for proper size representation and JSZip storage using our fast synchronous decoder
            const blob = dataURLtoBlob(dataUrl);
            
            // Release canvas/page memory immediately to prevent browser memory leaks
            canvas.width = 0;
            canvas.height = 0;
            page.cleanup();
            
            const imageName = `${getFileNameWithoutExtension(currentFile.name)}_page_${String(pageNum).padStart(3, '0')}.${format}`;
            const imageSizeStr = formatBytes(blob.size);
            
            const imgObj = {
                name: imageName,
                dataUrl: dataUrl,
                blob: blob,
                sizeStr: imageSizeStr,
                pageNum: pageNum
            };
            
            convertedImages.push(imgObj);
            
            // Add card to UI grid
            appendImageCard(imgObj);
        }
        
        if (pdfDocument) {
            pdfDocument.cleanup();
        }
        
        if (isConverting) {
            updateProgress(100, 'All pages converted successfully!', totalPages, totalPages);
            
            // Show action bar
            totalConvertedTxt.textContent = `${totalPages} page(s) converted successfully.`;
            outputActionsCard.style.display = 'flex';
        }
        
    } catch (error) {
        console.error("Conversion Error:", error);
        alert(`An error occurred during PDF conversion: ${error.message}`);
        resetApp();
    } finally {
        isConverting = false;
        toggleControls(false);
        // Hide progress card after a brief delay if successful
        setTimeout(() => {
            if (statusCard.style.display === 'block' && convertedImages.length > 0) {
                statusCard.style.display = 'none';
            }
        }, 3000);
    }
}

// Generate image card dynamically in the gallery grid
function appendImageCard(imgObj) {
    const card = document.createElement('div');
    card.className = 'gallery-item';
    
    card.innerHTML = `
        <div class="preview-wrapper">
            <img class="preview-img" src="${imgObj.dataUrl}" alt="Page ${imgObj.pageNum}">
            <div class="preview-overlay">
                <button class="overlay-btn btn-zoom" title="Zoom View">
                    <i class="fa-solid fa-magnifying-glass-plus"></i>
                </button>
                <button class="overlay-btn btn-download" title="Download Page">
                    <i class="fa-solid fa-download"></i>
                </button>
            </div>
        </div>
        <div class="item-footer">
            <span class="page-label">Page ${imgObj.pageNum}</span>
            <span class="file-size-tag">${imgObj.sizeStr}</span>
        </div>
    `;
    
    // Add Click listeners
    const zoomBtn = card.querySelector('.btn-zoom');
    const previewWrapper = card.querySelector('.preview-wrapper');
    const downloadBtn = card.querySelector('.btn-download');
    
    const triggerZoom = (e) => {
        e.stopPropagation();
        openModal(imgObj);
    };
    
    previewWrapper.addEventListener('click', triggerZoom);
    zoomBtn.addEventListener('click', triggerZoom);
    
    downloadBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerDownload(imgObj.dataUrl, imgObj.name);
    });
    
    galleryGrid.appendChild(card);
}

// Handle trigger single image download
function triggerDownload(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// Zip and Download All Images
async function downloadAllAsZip() {
    if (convertedImages.length === 0) return;
    
    const zip = new JSZip();
    const folderName = getFileNameWithoutExtension(currentFile.name);
    const folder = zip.folder(folderName);
    
    // Disable download zip button during zipping
    downloadZipBtn.disabled = true;
    const originalText = downloadZipBtn.innerHTML;
    downloadZipBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Zipping files...`;
    
    try {
        convertedImages.forEach(img => {
            folder.file(img.name, img.blob);
        });
        
        const content = await zip.generateAsync({ type: "blob" });
        const zipUrl = URL.createObjectURL(content);
        
        triggerDownload(zipUrl, `${folderName}_images.zip`);
        
        // Clean up object URL
        setTimeout(() => URL.revokeObjectURL(zipUrl), 100);
    } catch (e) {
        console.error("Error creating ZIP:", e);
        alert("Failed to package images as ZIP. Try downloading them individually.");
    } finally {
        downloadZipBtn.disabled = false;
        downloadZipBtn.innerHTML = originalText;
    }
}

// Save Images Directly to Selected Local Folder (Using Browser native API)
async function saveImagesToLocalFolder() {
    if (convertedImages.length === 0) return;
    
    if (!('showDirectoryPicker' in window)) {
        alert("Your browser does not support saving directly to folders. Please use Chrome, Edge, or Opera. Alternatively, use 'Download All (ZIP)'.");
        return;
    }
    
    saveLocalBtn.disabled = true;
    const originalText = saveLocalBtn.innerHTML;
    saveLocalBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Selecting folder...`;
    
    try {
        // Prompts the user to pick a folder on their device
        const dirHandle = await window.showDirectoryPicker({
            mode: "readwrite"
        });
        
        saveLocalBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Saving files...`;
        
        const folderName = getFileNameWithoutExtension(currentFile.name);
        // Creates a subfolder with the PDF's name
        const subDirHandle = await dirHandle.getDirectoryHandle(folderName, { create: true });
        
        for (const img of convertedImages) {
            const fileHandle = await subDirHandle.getFileHandle(img.name, { create: true });
            const writable = await fileHandle.createWritable();
            await writable.write(img.blob);
            await writable.close();
        }
        
        alert(`Successfully saved ${convertedImages.length} images directly inside folder: "${folderName}"`);
    } catch (err) {
        console.error("Directory access error:", err);
        if (err.name !== 'AbortError') {
            alert(`Failed to save images: ${err.message}`);
        }
    } finally {
        saveLocalBtn.disabled = false;
        saveLocalBtn.innerHTML = originalText;
    }
}

// Open Zoom Modal
function openModal(imgObj) {
    modalImg.src = imgObj.dataUrl;
    modalCaption.textContent = `Page ${imgObj.pageNum} - ${imgObj.name} (${imgObj.sizeStr})`;
    
    // Set download link on modal button
    modalDownloadBtn.href = imgObj.dataUrl;
    modalDownloadBtn.download = imgObj.name;
    
    imageModal.style.display = 'flex';
}

// Helper to update progress bars
function updateProgress(percent, text, current = 0, total = 0) {
    progressBarFill.style.width = `${percent}%`;
    progressPercent.textContent = `${percent}%`;
    statusText.textContent = text;
    if (total > 0) {
        pageCountStatus.textContent = `Page ${current} of ${total}`;
    } else {
        pageCountStatus.textContent = '';
    }
}

// Toggle controls state during conversion
function toggleControls(disabled) {
    fileInput.disabled = disabled;
    removeFileBtn.disabled = disabled;
    convertBtn.disabled = disabled || !currentFile;
    formatSelect.disabled = disabled;
    scaleRadios.forEach(radio => radio.disabled = disabled);
    clearAllBtn.disabled = disabled;
    if (saveLocalBtn) saveLocalBtn.disabled = disabled;
}

// Clear Gallery Items
function clearGallery() {
    galleryGrid.innerHTML = '';
    galleryGrid.style.display = 'none';
    outputActionsCard.style.display = 'none';
}

// Reset entire Application State
function resetApp() {
    isConverting = false;
    currentFile = null;
    pdfDocument = null;
    convertedImages = [];
    
    fileInput.value = '';
    fileInfoCard.style.display = 'none';
    dropZone.style.display = 'block';
    
    statusCard.style.display = 'none';
    progressBarFill.style.width = '0%';
    progressPercent.textContent = '0%';
    
    clearGallery();
    emptyState.style.display = 'flex';
    toggleControls(false);
    convertBtn.disabled = true;
}

// Helper: Extract name from filename
function getFileNameWithoutExtension(filename) {
    return filename.substring(0, filename.lastIndexOf('.')) || filename;
}

// Synchronously convert Data URL to Blob (highly optimized base64 decoder)
function dataURLtoBlob(dataUrl) {
    const parts = dataUrl.split(';base64,');
    const contentType = parts[0].split(':')[1];
    const raw = window.atob(parts[1]);
    const rawLength = raw.length;
    const uInt8Array = new Uint8Array(rawLength);
    for (let i = 0; i < rawLength; ++i) {
        uInt8Array[i] = raw.charCodeAt(i);
    }
    return new Blob([uInt8Array], { type: contentType });
}
