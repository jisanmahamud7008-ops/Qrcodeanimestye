// DOM elements
const walletSelect = document.getElementById('wallet');
const numberInput = document.getElementById('number');
const labelInput = document.getElementById('label');
const qrCanvas = document.getElementById('qr-canvas');
const qrPreviewContainer = document.getElementById('qr-preview');
const downloadBtn = document.getElementById('download-btn');
const generateBtn = document.getElementById('generate-btn');

const animeThumbs = document.querySelectorAll('.anime-thumb');
const fileInput = document.getElementById('anime-upload');
const uploadBtn = document.getElementById('upload-btn');
const fileName = document.getElementById('file-name');

const ctx = qrCanvas.getContext('2d');
let selectedAnime = 'anime1.jpg';
let uploadedAnime = null;
let isGenerating = false;

// --- Utility: Validate 11-digit number ---
function isValidNumber(num) {
    return /^\d{11}$/.test(num);
}

// --- Format number input (only allow digits) ---
numberInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 11);
});

// --- Show/Hide error feedback ---
function showError(input, show) {
    if (show) {
        input.classList.add('ring-2', 'ring-red-500');
    } else {
        input.classList.remove('ring-2', 'ring-red-500');
    }
}

// --- Set loading state on button ---
function setLoading(button, loading) {
    if (loading) {
        button.disabled = true;
        button.classList.add('loading', 'cursor-not-allowed', 'opacity-80');
        button.innerHTML = `
            <span class="inline-flex items-center justify-center gap-2">
                <svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Generating...
            </span>
        `;
    } else {
        button.disabled = false;
        button.classList.remove('loading', 'cursor-not-allowed', 'opacity-80');
    }
}

// --- Anime thumbnail selection ---
animeThumbs.forEach(thumb => {
    thumb.addEventListener('click', () => {
        animeThumbs.forEach(t => t.classList.remove('selected'));
        thumb.classList.add('selected');
        uploadedAnime = null;
        fileName.textContent = '';
        fileInput.value = '';
        selectedAnime = thumb.dataset.bg;
        
        // Add selection animation
        thumb.style.transform = 'scale(1.15)';
        setTimeout(() => {
            thumb.style.transform = '';
        }, 200);
    });
});

// --- Custom upload ---
uploadBtn.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file is an image
    if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
    }

    fileName.textContent = `✓ ${file.name}`;
    
    // Clear thumbnail selection
    animeThumbs.forEach(t => t.classList.remove('selected'));
    
    // Add upload animation to button
    uploadBtn.classList.add('upload-active');
    setTimeout(() => uploadBtn.classList.remove('upload-active'), 300);

    const reader = new FileReader();
    reader.onload = () => {
        uploadedAnime = reader.result;
        
        // Create preview thumbnail
        const previewImg = document.createElement('img');
        previewImg.src = uploadedAnime;
        previewImg.className = 'w-16 h-16 md:w-20 md:h-20 object-cover rounded-xl cursor-pointer border-2 border-pink-500 shadow-lg';
        previewImg.title = 'Click to use this image';
        
        // Insert as first child of the flex container
        const container = animeThumbs[0].parentElement;
        container.insertBefore(previewImg, container.firstChild);
        
        // Make it selectable
        previewImg.addEventListener('click', () => {
            animeThumbs.forEach(t => t.classList.remove('selected'));
            previewImg.classList.add('selected');
            uploadedAnime = reader.result;
        });
    };
    reader.readAsDataURL(file);
});

// --- Generate QR ---
generateBtn.addEventListener('click', async () => {
    const wallet = walletSelect.value;
    const number = numberInput.value.trim();
    const label = labelInput.value.trim();

    // Validation
    if (!wallet) {
        walletSelect.classList.add('ring-2', 'ring-red-500');
        walletSelect.focus();
        return;
    }
    walletSelect.classList.remove('ring-2', 'ring-red-500');
    
    if (!isValidNumber(number)) {
        numberInput.classList.add('ring-2', 'ring-red-500');
        numberInput.focus();
        return;
    }
    numberInput.classList.remove('ring-2', 'ring-red-500');

    if (isGenerating) return;
    
    setLoading(generateBtn, true);
    isGenerating = true;

    try {
        const response = await fetch('http://127.0.0.1:5000/generate_qr', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ wallet, number, label })
        });

        if (!response.ok) throw new Error('Failed to generate QR');

        const blob = await response.blob();
        const qrImg = new Image();
        
        qrImg.onload = () => {
            const animeImg = new Image();
            animeImg.onload = () => {
                // Clear canvas
                ctx.clearRect(0, 0, qrCanvas.width, qrCanvas.height);
                
                // Draw anime background
                ctx.drawImage(animeImg, 0, 0, qrCanvas.width, qrCanvas.height);
                
                // Add semi-transparent dark overlay to make QR more visible on mobile
                // This darkens the background in the center where QR appears
                const padding = 20;
                const overlayX = padding - 10;
                const overlayY = padding - 10;
                const overlayWidth = qrCanvas.width - (padding * 2) + 20;
                const overlayHeight = qrCanvas.height - (padding * 2) + 20;
                
                // Draw rounded rectangle overlay with lighter semi-transparent background
                ctx.fillStyle = 'rgba(26, 26, 46, 0.6)'; // Lighter overlay (60% opacity)
                ctx.beginPath();
                const radius = 15;
                ctx.roundRect(overlayX, overlayY, overlayWidth, overlayHeight, radius);
                ctx.fill();
                
                // Draw subtle border
                ctx.strokeStyle = 'rgba(155, 93, 229, 0.4)';
                ctx.lineWidth = 2;
                ctx.stroke();
                
                // Draw QR code with slight padding effect
                ctx.drawImage(qrImg, padding, padding, qrCanvas.width - (padding * 2), qrCanvas.height - (padding * 2));
                
                // Show preview with animation
                qrPreviewContainer.classList.remove('hidden');
                qrPreviewContainer.style.opacity = '0';
                qrPreviewContainer.style.transform = 'translateY(20px)';
                
                requestAnimationFrame(() => {
                    qrPreviewContainer.style.transition = 'all 0.5s ease';
                    qrPreviewContainer.style.opacity = '1';
                    qrPreviewContainer.style.transform = 'translateY(0)';
                    
                    // Add glow effect to container
                    const qrContainer = qrPreviewContainer.querySelector('.qr-container');
                    if (qrContainer) {
                        qrContainer.classList.add('show');
                    }
                });
                
                // Scroll to preview
                qrPreviewContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
            };
            animeImg.onerror = () => {
                alert('Failed to load anime background');
            };
            animeImg.src = uploadedAnime ? uploadedAnime : `assets/${selectedAnime}`;
        };
        
        qrImg.onerror = () => {
            alert('Failed to load QR code');
        };
        
        qrImg.src = URL.createObjectURL(blob);
    } catch (err) {
        console.error('Error:', err);
        alert('Error generating QR: ' + err.message);
    } finally {
        setLoading(generateBtn, false);
        isGenerating = false;
    }
});

// --- Download QR ---
downloadBtn.addEventListener('click', () => {
    const wallet = walletSelect.value;
    const number = numberInput.value.trim();
    
    const link = document.createElement('a');
    link.download = `${wallet}_${number}_anime_qr.png`;
    link.href = qrCanvas.toDataURL('image/png', 1.0);
    
    // Add click animation
    downloadBtn.style.transform = 'scale(0.95)';
    setTimeout(() => {
        downloadBtn.style.transform = '';
    }, 150);
    
    link.click();
});

// --- Keyboard shortcuts ---
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to generate
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        generateBtn.click();
    }
    
    // Escape to clear validation errors
    if (e.key === 'Escape') {
        walletSelect.classList.remove('ring-2', 'ring-red-500');
        numberInput.classList.remove('ring-2', 'ring-red-500');
    }
});
