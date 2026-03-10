const { captureMultipleChannels } = require('./waveform-capture');

const delay = (ms) => new Promise(r => setTimeout(r, ms));

class StreamManager {
  constructor(scopeClient, mainWindow) {
    this.scopeClient = scopeClient;
    this.mainWindow = mainWindow;
    this.capturing = false;
    this.captureInterval = null;
  }

  async start(channels, intervalMs = 500) {
    this.stop();
    this.capturing = true;

    const doCapture = async () => {
      if (!this.capturing || !this.scopeClient.isConnected()) {
        return this.stop();
      }
      
      try {
        const results = await captureMultipleChannels(this.scopeClient, channels);
        await delay(50);
        this.mainWindow?.webContents.send('scope:waveform', results);
      } catch (e) {
        console.error('[Scope] Stream capture error:', e);
        if (e.message.includes('destroyed') || e.message.includes('Timeout')) {
          this.stop();
          this.mainWindow?.webContents.send('scope:error', 'Connection lost or timeout - stopping capture');
          return;
        }
        this.mainWindow?.webContents.send('scope:error', e.message);
      }
    };

    try {
      await doCapture();
      this.captureInterval = setInterval(() => {
        doCapture().catch(e => {
          console.error('[Scope] Interval capture error:', e);
          if (e.message.includes('destroyed') || e.message.includes('Timeout')) {
            this.stop();
          }
        });
      }, intervalMs);
      return { ok: true };
    } catch (e) {
      console.error('[Scope] Start stream error:', e);
      this.stop();
      return { ok: false, error: e.message };
    }
  }

  stop() {
    this.capturing = false;
    if (this.captureInterval) {
      clearInterval(this.captureInterval);
      this.captureInterval = null;
    }
  }
}

module.exports = { StreamManager };
