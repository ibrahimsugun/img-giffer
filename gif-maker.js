// Global variables
let frames = [];
let generatedGifUrl = null;
let targetWidth = null;
let targetHeight = null;

// DOM elements
const uploadBtn = document.getElementById('uploadBtn');
const fileInput = document.getElementById('fileInput');
const framesContainer = document.getElementById('framesContainer');
const statusMessage = document.getElementById('statusMessage');
const globalDelayInput = document.getElementById('globalDelay');
const fpsDisplay = document.getElementById('fpsDisplay');
const loopCountInput = document.getElementById('loopCount');
const crossfadeCheckbox = document.getElementById('crossfade');
const generateBtn = document.getElementById('generateBtn');
const downloadBtn = document.getElementById('downloadBtn');
const previewContainer = document.getElementById('previewContainer');
const progressBar = document.getElementById('progressBar');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');

// Event listeners
uploadBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', handleFileUpload);
globalDelayInput.addEventListener('input', updateFPS);
generateBtn.addEventListener('click', generateGIF);
downloadBtn.addEventListener('click', downloadGIF);

// Handle file upload
function handleFileUpload(event) {
    const files = Array.from(event.target.files);

    if (files.length === 0) return;

    files.forEach(file => {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                frames.push({
                    id: Date.now() + Math.random(),
                    src: e.target.result,
                    delay: parseInt(globalDelayInput.value)
                });
                renderFrames();
            };
            reader.readAsDataURL(file);
        }
    });

    showStatus(`Upload successful! Frames added to the list!`, 'success');
    fileInput.value = '';
}

// Render frames
function renderFrames() {
    framesContainer.innerHTML = '';

    frames.forEach((frame, index) => {
        const frameCard = document.createElement('div');
        frameCard.className = 'frame-card';
        frameCard.draggable = true;
        frameCard.dataset.index = index;

        frameCard.innerHTML = `
            <div class="frame-number">${index + 1}</div>
            <button class="frame-delete" onclick="deleteFrame(${index})">×</button>
            <img src="${frame.src}" alt="Frame ${index + 1}" class="frame-image">
            <div class="frame-controls">
                <label>Delay:</label>
                <input type="number" value="${frame.delay}" min="1" max="1000" 
                       onchange="updateFrameDelay(${index}, this.value)">
                <button class="copy-btn" onclick="copyFrame(${index})">copy</button>
            </div>
        `;

        // Kart içindeki resim ve inputların sürüklemeyi bozmasını engelle
        frameCard.querySelectorAll('*').forEach(child => {
            child.style.pointerEvents = 'none';
        });
        // Input ve butonu tekrar aktif et (sadece sürükleme başladığında kapanacaklar)
        frameCard.querySelector('.frame-controls').style.pointerEvents = 'auto';
        frameCard.querySelectorAll('input, button').forEach(el => el.style.pointerEvents = 'auto');

        // Drag events (Sadece başlangıç ve bitiş kartta)
        frameCard.addEventListener('dragstart', handleDragStart);
        frameCard.addEventListener('dragend', handleDragEnd);

        framesContainer.appendChild(frameCard);
    });
}

// Container events (Sadece bir kez ekle)
if (framesContainer) {
    framesContainer.addEventListener('dragover', handleDragOver);
    framesContainer.addEventListener('drop', handleDrop);
}

// Drag and drop handlers
let draggedIndex = null;

function handleDragStart(e) {
    draggedIndex = parseInt(e.target.dataset.index);
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    // Sürüklenen veriyi set et (opsiyonel ama iyi pratiktir)
    e.dataTransfer.setData('text/plain', draggedIndex);
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.frame-card').forEach(card => {
        card.classList.remove('drag-over');
    });
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const container = e.currentTarget;
    const draggingCard = document.querySelector('.dragging');
    if (!draggingCard) return;

    // Mouse pozisyonuna göre en yakın kartı bul
    const afterElement = getDragAfterElement(container, e.clientX, e.clientY);

    if (afterElement == null) {
        container.appendChild(draggingCard);
    } else {
        container.insertBefore(draggingCard, afterElement);
    }
}

// Mouse pozisyonuna göre hangi elemanın önüne geleceğini hesapla
function getDragAfterElement(container, x, y) {
    const draggableElements = [...container.querySelectorAll('.frame-card:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const centerX = box.left + box.width / 2;
        const centerY = box.top + box.height / 2;

        // Hem X hem Y ekseninde mesafe hesapla (Grid yapısı için)
        const distance = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));

        if (distance < closest.offset) {
            return { offset: distance, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.POSITIVE_INFINITY }).element;
}

function handleDrop(e) {
    e.preventDefault();

    // DOM'daki yeni sıralamayı oku ve 'frames' dizisini güncelle
    const newFrames = [];
    const frameCards = [...framesContainer.querySelectorAll('.frame-card')];

    frameCards.forEach(card => {
        const oldIndex = parseInt(card.dataset.index);
        newFrames.push(frames[oldIndex]);
    });

    frames = newFrames;
    renderFrames(); // Sıralama ve numaraları güncelle
}

// Frame management functions
function deleteFrame(index) {
    frames.splice(index, 1);
    renderFrames();
}

function copyFrame(index) {
    const frameCopy = { ...frames[index], id: Date.now() + Math.random() };
    frames.splice(index + 1, 0, frameCopy);
    renderFrames();
}

function updateFrameDelay(index, value) {
    frames[index].delay = parseInt(value);
}

// Update FPS display
function updateFPS() {
    const delay = parseInt(globalDelayInput.value);
    const fps = (100 / delay).toFixed(2);
    fpsDisplay.textContent = `(${fps} FPS)`;
}

// Show status message
function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    statusMessage.style.display = 'block';

    setTimeout(() => {
        statusMessage.style.display = 'none';
    }, 3000);
}

// Load image and get dimensions
function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

// Get target dimensions from first frame
async function getTargetDimensions() {
    if (frames.length === 0) return { width: 800, height: 600 };

    const firstImage = await loadImage(frames[0].src);
    return {
        width: firstImage.width,
        height: firstImage.height
    };
}

// Blend two images with the same dimensions as target
async function blendImages(src1, src2, alpha, width, height) {
    const img1 = await loadImage(src1);
    const img2 = await loadImage(src2);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    canvas.width = width;
    canvas.height = height;

    // Draw first image
    ctx.globalAlpha = 1 - alpha;
    ctx.drawImage(img1, 0, 0, width, height);

    // Draw second image with blend
    ctx.globalAlpha = alpha;
    ctx.drawImage(img2, 0, 0, width, height);

    return canvas;
}

// Create crossfade frames
async function createCrossfadeFrames(width, height) {
    const crossfadeFrames = [];
    const crossfadeDuration = 5; // Number of intermediate frames

    for (let i = 0; i < frames.length; i++) {
        const currentFrame = frames[i];
        const nextFrame = frames[(i + 1) % frames.length];

        // Add main frame
        const img1 = await loadImage(currentFrame.src);
        crossfadeFrames.push({
            image: img1,
            delay: currentFrame.delay * 10 // Convert to centiseconds (GIF format)
        });

        // Add crossfade frames
        for (let j = 1; j <= crossfadeDuration; j++) {
            const alpha = j / (crossfadeDuration + 1);
            const blendedImage = await blendImages(currentFrame.src, nextFrame.src, alpha, width, height);
            crossfadeFrames.push({
                image: blendedImage,
                delay: 20 // Short delay for smooth transition (20 centiseconds = 200ms)
            });
        }
    }

    return crossfadeFrames;
}

// Helper to get local worker URL to bypass CORS
async function getLocalWorkerUrl(url) {
    try {
        const response = await fetch(url);
        const code = await response.text();
        const blob = new Blob([code], { type: 'application/javascript' });
        return URL.createObjectURL(blob);
    } catch (e) {
        console.error('Worker Script yüklenemedi, yerel dosya aranıyor...', e);
        return 'gif.worker.js'; // Fallback
    }
}

// Generate GIF
async function generateGIF() {
    if (frames.length === 0) {
        alert('Lütfen önce resim yükleyin!');
        return;
    }

    // Check if GIF.js is loaded
    if (typeof GIF === 'undefined') {
        alert('GIF kütüphanesi yüklenemedi! Lütfen internet bağlantınızı kontrol edin.');
        return;
    }

    generateBtn.disabled = true;
    progressBar.style.display = 'block';
    progressFill.style.width = '0%';
    progressText.textContent = '0%';

    try {
        // Get dimensions from first frame
        const dimensions = await getTargetDimensions();
        targetWidth = dimensions.width;
        targetHeight = dimensions.height;

        console.log(`GIF boyutu: ${targetWidth}x${targetHeight}`);

        // CORS Bypass: Fetch worker and create Blob URL
        const workerUrl = await getLocalWorkerUrl('https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.worker.js');

        const gif = new GIF({
            workers: 4,
            quality: 10,
            workerScript: workerUrl,
            width: targetWidth,
            height: targetHeight,
            repeat: parseInt(loopCountInput.value)
        });

        gif.on('progress', (progress) => {
            const percent = Math.round(progress * 100);
            progressFill.style.width = percent + '%';
            progressText.textContent = percent + '%';
        });

        gif.on('finished', (blob) => {
            generatedGifUrl = URL.createObjectURL(blob);
            previewContainer.innerHTML = `<img src="${generatedGifUrl}" alt="Generated GIF" style="max-width: 100%; height: auto;">`;
            downloadBtn.disabled = false;
            generateBtn.disabled = false;
            progressBar.style.display = 'none';
            showStatus('GIF başarıyla oluşturuldu!', 'success');
        });

        let framesToRender;

        if (crossfadeCheckbox.checked) {
            console.log('Crossfade efekti ile GIF oluşturuluyor...');
            framesToRender = await createCrossfadeFrames(targetWidth, targetHeight);
        } else {
            console.log('Normal GIF oluşturuluyor...');
            framesToRender = await Promise.all(frames.map(async frame => ({
                image: await loadImage(frame.src),
                delay: frame.delay * 10 // Convert to centiseconds (1/100 second)
            })));
        }

        console.log(`Toplam ${framesToRender.length} frame ekleniyor...`);

        // Add frames to GIF
        for (const frame of framesToRender) {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = targetWidth;
            canvas.height = targetHeight;

            if (frame.image instanceof HTMLCanvasElement) {
                ctx.drawImage(frame.image, 0, 0, targetWidth, targetHeight);
            } else {
                ctx.drawImage(frame.image, 0, 0, targetWidth, targetHeight);
            }

            gif.addFrame(canvas, { delay: frame.delay });
        }

        console.log('GIF render ediliyor...');
        gif.render();

    } catch (error) {
        console.error('GIF oluşturma hatası:', error);
        alert('GIF oluşturulurken bir hata oluştu: ' + error.message);
        generateBtn.disabled = false;
        progressBar.style.display = 'none';
    }
}

// Download GIF
function downloadGIF() {
    if (!generatedGifUrl) return;

    const link = document.createElement('a');
    link.href = generatedGifUrl;
    link.download = `animated-${Date.now()}.gif`;
    link.click();
}

// Initialize
updateFPS();

// Add error handler for GIF.js loading
window.addEventListener('load', () => {
    if (typeof GIF === 'undefined') {
        console.error('GIF.js kütüphanesi yüklenemedi!');
        showStatus('GIF kütüphanesi yüklenemedi! Lütfen sayfayı yenileyin.', 'error');
    } else {
        console.log('GIF.js kütüphanesi başarıyla yüklendi');
    }
});
