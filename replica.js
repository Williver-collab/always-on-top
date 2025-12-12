(async () => {
    const params = window.electronAPI.getReplicaParams();
    const { sourceId, x, y, w, h } = params;

    const video = document.getElementById('video');

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
                mandatory: {
                    chromeMediaSource: 'desktop',
                    chromeMediaSourceId: sourceId,
                    // Request high resolution to match screen
                    minWidth: 1920,
                    maxWidth: 3840,
                    minHeight: 1080,
                    maxHeight: 2160
                }
            }
        });

        video.srcObject = stream;
        video.onloadedmetadata = () => {
            video.play();
            // We need to position the video so that the point (x,y) is at (0,0) of this window.
            // And the video element needs to be full screen size.
            // But we don't know the full screen size here easily without asking main process 
            // or inferring from the video track settings.

            const track = stream.getVideoTracks()[0];
            const settings = track.getSettings();
            // settings.width/height is the full screen resolution captured

            // If we have a high-DPI screen, the coordinates (x,y) from Electron 
            // might be in logical pixels, while the video stream is in physical pixels.
            // However, usually getUserMedia matches the display settings. 
            // Let's try simple offset first.

            video.style.width = `${settings.width}px`;
            video.style.height = `${settings.height}px`;
            video.style.left = `-${x}px`;
            video.style.top = `-${y}px`;
        };

    } catch (e) {
        console.error('Failed to get stream', e);
    }
})();
