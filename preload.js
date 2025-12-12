const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    startSelection: () => ipcRenderer.invoke('start-selection'),
    onSelectionComplete: (bounds) => ipcRenderer.send('selection-complete', bounds),
    cancelSelection: () => ipcRenderer.send('close-selector'),
    // For Replica
    getReplicaParams: () => {
        // Params are passed via URL query strings in this simple architecture
        const params = new URLSearchParams(window.location.search);
        return {
            sourceId: params.get('sourceId'),
            x: parseInt(params.get('x')),
            y: parseInt(params.get('y')),
            w: parseInt(params.get('w')),
            h: parseInt(params.get('h')),
        };
    },
    // We need to give access to getUserMedia in the renderer, which is standard WebAPI, 
    // but we might need to facilitate the sourceId usage.
});
