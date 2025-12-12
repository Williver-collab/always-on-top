const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
let startX, startY, isDragging = false;

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    drawOverlay();
}

window.addEventListener('resize', resize);
resize();

function drawOverlay() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Draw semi-transparent background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawSelection(x, y, w, h) {
    drawOverlay();
    // Cut out the selection
    ctx.clearRect(x, y, w, h);
    // Draw border
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
}

canvas.addEventListener('mousedown', (e) => {
    startX = e.clientX;
    startY = e.clientY;
    isDragging = true;
});

canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const currentX = e.clientX;
    const currentY = e.clientY;

    // Calculate rect
    const x = Math.min(startX, currentX);
    const y = Math.min(startY, currentY);
    const w = Math.abs(startX - currentX);
    const h = Math.abs(startY - currentY);

    drawSelection(x, y, w, h);
});

canvas.addEventListener('mouseup', (e) => {
    if (!isDragging) return;
    isDragging = false;

    const currentX = e.clientX;
    const currentY = e.clientY;
    const x = Math.min(startX, currentX);
    const y = Math.min(startY, currentY);
    const w = Math.abs(startX - currentX);
    const h = Math.abs(startY - currentY);

    if (w > 0 && h > 0) {
        window.electronAPI.onSelectionComplete({ x, y, width: w, height: h });
    } else {
        window.electronAPI.cancelSelection();
    }
});

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        window.electronAPI.cancelSelection();
    }
});
