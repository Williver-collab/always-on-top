const { app, BrowserWindow, ipcMain, screen, desktopCapturer, session, dialog } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');

// Check for updates immediately
autoUpdater.checkForUpdatesAndNotify();

// Optional: More verbose logging for debugging
autoUpdater.logger = require("electron-log");
autoUpdater.logger.transports.file.level = "info";

autoUpdater.on('update-downloaded', (info) => {
    dialog.showMessageBox({
        type: 'info',
        title: 'Update Ready',
        message: 'A new version has been downloaded. Restart now to install?',
        buttons: ['Restart', 'Later']
    }).then((returnValue) => {
        if (returnValue.response === 0) autoUpdater.quitAndInstall();
    });
});


// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require('electron-squirrel-startup')) {
    app.quit();
}

let dashboardWindow = null;
let selectorWindow = null;
const replicas = [];

const createDashboard = () => {
    dashboardWindow = new BrowserWindow({
        width: 400,
        height: 300,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
        },
        title: 'Screen Replica Dashboard',
        autoHideMenuBar: true,
    });

    dashboardWindow.loadFile('index.html');
};

const createSelector = () => {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.bounds;

    selectorWindow = new BrowserWindow({
        width,
        height,
        x: 0,
        y: 0,
        transparent: true,
        frame: false,
        alwaysOnTop: true,
        skipTaskbar: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
        },
        hasShadow: false,
        resizable: false, // Prevent resizing
        fullscreen: true // Ensure it covers everything
    });

    selectorWindow.loadFile('selector.html');
    selectorWindow.setIgnoreMouseEvents(false); // Make sure it catches events

    // Close selector if it loses focus or simple escape
    selectorWindow.on('blur', () => {
        if (selectorWindow && !selectorWindow.isDestroyed()) selectorWindow.close();
        selectorWindow = null;
    });
};

const createReplica = (sourceId, bounds) => {
    const replica = new BrowserWindow({
        width: bounds.width,
        height: bounds.height,
        x: bounds.x + 50, // Offset slightly so it doesn't cover the original implementation immediately
        y: bounds.y + 50,
        frame: false,
        alwaysOnTop: true,
        transparent: true,
        hasShadow: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
        },
        // We want the window to be draggable usually, but standard simple drag needs -webkit-app-region: drag
    });

    replica.loadFile('replica.html', {
        query: {
            sourceId: sourceId,
            x: bounds.x.toString(),
            y: bounds.y.toString(),
            w: bounds.width.toString(),
            h: bounds.height.toString()
        }
    });

    replicas.push(replica);

    replica.on('closed', () => {
        const index = replicas.indexOf(replica);
        if (index > -1) replicas.splice(index, 1);
    });
};

app.whenReady().then(() => {
    createDashboard();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createDashboard();
        }
    });

    // IPC Handlers
    ipcMain.handle('start-selection', () => {
        createSelector();
    });

    ipcMain.on('selection-complete', (event, bounds) => {
        if (selectorWindow && !selectorWindow.isDestroyed()) {
            selectorWindow.close();
            selectorWindow = null;
        }

        // We also need a sourceID. 
        // Ideally, we capture the whole screen and crop it in the renderer.
        // retrieving sources for the primary screen:
        desktopCapturer.getSources({ types: ['screen'] }).then(async sources => {
            // Assuming single screen or primary screen for simplicity first
            // The selector was on the primary screen.
            for (const source of sources) {
                // Basic logic: just take the first screen or the one matching primary display
                // For V1, let's take the first 'screen' source.
                createReplica(source.id, bounds);
                return;
            }
        });
    });

    ipcMain.on('close-selector', () => {
        if (selectorWindow && !selectorWindow.isDestroyed()) {
            selectorWindow.close();
            selectorWindow = null;
        }
    });

});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
