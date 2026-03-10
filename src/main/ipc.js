const { ipcMain, dialog } = require('electron');
const fs = require('fs');
const { ScopeClient } = require('./scope-client');
const { captureMultipleChannels } = require('./waveform-capture');
const { StreamManager } = require('./stream-manager');
const { measureChannel, setupI2C, readI2C, setupOneWire, readOneWire, setTrigger, setupUART, readUART, setupRS485, readRS485, setupSPI, readSPI } = require('./scope-commands');

let scopeClient = null;
let streamManager = null;

function setupIpcHandlers(mainWindow) {
  scopeClient = new ScopeClient();
  streamManager = new StreamManager(scopeClient, mainWindow);

  scopeClient.onClose(() => {
    streamManager.stop();
    mainWindow?.webContents.send('scope:disconnected');
  });

  ipcMain.handle('scope:connect', async (_, ip) => {
    return await scopeClient.connect(ip);
  });

  ipcMain.handle('scope:disconnect', async () => {
    streamManager.stop();
    scopeClient.disconnect();
    return { ok: true };
  });

  ipcMain.handle('scope:capture', async (_, channels) => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    try {
      const data = await captureMultipleChannels(scopeClient, channels);
      return { ok: true, data };
    } catch (e) {
      console.error('[Scope] Capture error:', e);
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('scope:startStream', async (_, { channels, intervalMs }) => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await streamManager.start(channels, intervalMs);
  });

  ipcMain.handle('scope:stopStream', async () => {
    streamManager.stop();
    return { ok: true };
  });

  ipcMain.handle('scope:measure', async (_, channel) => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await measureChannel(scopeClient, channel);
  });

  ipcMain.handle('scope:setupI2C', async (_, { clkCh, dataCh }) => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await setupI2C(scopeClient, clkCh, dataCh);
  });

  ipcMain.handle('scope:readI2C', async () => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await readI2C(scopeClient);
  });

  ipcMain.handle('scope:setupOneWire', async (_, { dataCh }) => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await setupOneWire(scopeClient, dataCh);
  });

  ipcMain.handle('scope:readOneWire', async () => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await readOneWire(scopeClient);
  });

  ipcMain.handle('scope:setupUART', async (_, { dataCh, config }) => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await setupUART(scopeClient, dataCh, config);
  });

  ipcMain.handle('scope:readUART', async () => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await readUART(scopeClient);
  });

  ipcMain.handle('scope:setupRS485', async (_, { posCh, negCh, config }) => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await setupRS485(scopeClient, posCh, negCh, config);
  });

  ipcMain.handle('scope:readRS485', async () => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await readRS485(scopeClient);
  });

  ipcMain.handle('scope:setupSPI', async (_, { channels, config }) => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await setupSPI(scopeClient, channels, config);
  });

  ipcMain.handle('scope:readSPI', async (_, { busSlot }) => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await readSPI(scopeClient, busSlot);
  });

  ipcMain.handle('scope:exportFrames', async (_, { protocol, frames }) => {
    try {
      // Validate frames array
      if (!frames || frames.length === 0) {
        return { ok: false, error: 'No frames to export' };
      }

      // Show save dialog
      const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Export Protocol Frames',
        defaultPath: `${protocol}-frames.csv`,
        filters: [
          { name: 'CSV Files', extensions: ['csv'] },
          { name: 'All Files', extensions: ['*'] }
        ]
      });

      // User cancelled
      if (result.canceled || !result.filePath) {
        return { ok: false, error: 'Export cancelled' };
      }

      // Generate CSV content based on protocol
      let csvContent = '';
      
      if (protocol === 'SPI') {
        // SPI has Time, Direction, Data columns
        csvContent = 'Time,Direction,Data\n';
        frames.forEach(frame => {
          csvContent += `${frame.time || ''},${frame.direction || ''},${frame.data || ''}\n`;
        });
      } else {
        // UART and RS-485 have Time, Type, Data columns
        csvContent = 'Time,Type,Data\n';
        frames.forEach(frame => {
          csvContent += `${frame.time || ''},${frame.type || ''},${frame.data || ''}\n`;
        });
      }

      // Write file
      fs.writeFileSync(result.filePath, csvContent, 'utf8');
      
      console.log(`[Scope] Exported ${frames.length} frames to ${result.filePath}`);
      return { ok: true, path: result.filePath };
    } catch (e) {
      console.error('[Scope] Export error:', e);
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('scope:single', async () => {
    scopeClient.write(':SINGle');
    return { ok: true };
  });

  ipcMain.handle('scope:run', async () => {
    scopeClient.write(':RUN');
    return { ok: true };
  });

  ipcMain.handle('scope:stop', async () => {
    scopeClient.write(':STOP');
    return { ok: true };
  });

  ipcMain.handle('scope:setTrigger', async (_, params) => {
    if (!scopeClient.isConnected()) {
      return { ok: false, error: 'Not connected' };
    }
    return await setTrigger(scopeClient, params);
  });
}

module.exports = { setupIpcHandlers };
