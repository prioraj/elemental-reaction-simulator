const { app, BrowserWindow } = require('electron');
const path = require('path');

// Keep hardware acceleration enabled for smooth WebGL2 / Three.js rendering
app.commandLine.appendSwitch('ignore-gpu-blocklist');

function createWindow() {
  const win = new BrowserWindow({
    width: 1320,
    height: 820,
    minWidth: 960,
    minHeight: 620,
    title: '3D Elemental Reaction Simulator',
    backgroundColor: '#070b14',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // Load the built Vite bundle
  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
  win.loadFile(distIndex);

  win.once('ready-to-show', () => {
    win.show();
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
