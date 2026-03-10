class ScopeControls {
  constructor(uiState, canvas) {
    this.uiState = uiState;
    this.canvas = canvas;
    this.setupEventListeners();
  }

  setupEventListeners() {
    window.scope.onWaveform((data) => {
      console.log('[UI] Received waveform data:', Object.keys(data));
      this.canvas.draw(data);
    });

    window.scope.onError((msg) => {
      console.error('[UI] Scope error:', msg);
      this.uiState.showToast(msg, true);
      this.uiState.showError(msg);
    });

    window.scope.onDisconnect(() => {
      console.log('[UI] Scope disconnected');
      if (this.uiState.streaming) {
        this.uiState.setStreaming(false);
      }
      this.uiState.setConnected(false);
      this.uiState.showToast('Scope disconnected', true);
    });
  }

  async connect() {
    const ip = document.getElementById('ipInput').value.trim();
    if (!ip) return;
    
    this.uiState.setStatus('CONNECTING...');
    try {
      const res = await window.scope.connect(ip);
      if (res.ok) {
        this.uiState.setConnected(true, ip);
        document.getElementById('idnText').textContent = res.idn;
        this.uiState.showToast('Connected to ' + ip);
        document.getElementById('scopeLabel').style.display = 'none';
      } else {
        console.error('[UI] Connect failed:', res.error);
        this.uiState.setStatus('ERROR');
        this.uiState.showToast(res.error, true);
      }
    } catch (e) {
      console.error('[UI] Connect exception:', e);
      this.uiState.setStatus('ERROR');
      this.uiState.showToast(e.message, true);
    }
  }

  async disconnect() {
    await window.scope.stopStream();
    await window.scope.disconnect();
    this.uiState.setStreaming(false);
    this.uiState.setConnected(false);
    document.getElementById('idnText').textContent = '';
    document.getElementById('scopeLabel').style.display = '';
    this.canvas.clear();
    this.uiState.showToast('Disconnected');
  }

  async toggleStream() {
    if (!this.uiState.streaming) {
      this.uiState.setStreaming(true);
      const ms = parseInt(document.getElementById('rateSlider').value);
      await window.scope.startStream({
        channels: this.uiState.getActiveChannels(),
        intervalMs: ms
      });
    } else {
      this.uiState.setStreaming(false);
      await window.scope.stopStream();
    }
  }

  async snap() {
    try {
      const res = await window.scope.capture(this.uiState.getActiveChannels());
      if (res.ok) {
        console.log('[UI] Captured waveforms:', Object.keys(res.data));
        this.canvas.draw(res.data);
      } else {
        console.error('[UI] Snap failed:', res.error);
        this.uiState.showToast(res.error, true);
      }
    } catch (e) {
      console.error('[UI] Snap exception:', e);
      this.uiState.showToast(e.message, true);
    }
  }

  async run() {
    await window.scope.run();
    this.uiState.setStatus('RUNNING');
  }

  async stop() {
    await window.scope.stop();
    this.uiState.setStatus('STOPPED');
  }

  async single() {
    await window.scope.single();
    this.uiState.setStatus('SINGLE');
  }

  async measure() {
    try {
      const res = await window.scope.measure(this.uiState.measureChannel);
      if (res.ok) {
        const d = res.data;
        document.getElementById('m-frequency').textContent = this.formatValue(d.frequency, 'Hz');
        document.getElementById('m-period').textContent = this.formatValue(d.period, 's');
        document.getElementById('m-vrms').textContent = this.formatValue(d.vrms, 'V');
        document.getElementById('m-vpp').textContent = this.formatValue(d.vpp, 'V');
        document.getElementById('m-vmax').textContent = this.formatValue(d.vmax, 'V');
        document.getElementById('m-vmin').textContent = this.formatValue(d.vmin, 'V');
      } else {
        console.error('[UI] Measure failed:', res.error);
        this.uiState.showToast(res.error, true);
      }
    } catch (e) {
      console.error('[UI] Measure exception:', e);
      this.uiState.showToast(e.message, true);
    }
  }

  formatValue(val, unit) {
    if (val === null || isNaN(val) || !isFinite(val)) return '—';
    
    if (unit === 'Hz') {
      if (val >= 1e9) return (val / 1e9).toFixed(3) + ' G';
      if (val >= 1e6) return (val / 1e6).toFixed(3) + ' M';
      if (val >= 1e3) return (val / 1e3).toFixed(3) + ' k';
      return val.toFixed(3);
    }
    
    if (unit === 's') {
      if (Math.abs(val) < 1e-6) return (val * 1e9).toFixed(2) + ' n';
      if (Math.abs(val) < 1e-3) return (val * 1e6).toFixed(2) + ' µ';
      if (Math.abs(val) < 1) return (val * 1e3).toFixed(2) + ' m';
      return val.toFixed(4);
    }
    
    return val.toFixed(4);
  }

  async updateRate(value) {
    document.getElementById('rateVal').textContent = value + 'ms';
    if (this.uiState.streaming) {
      await window.scope.stopStream();
      await window.scope.startStream({
        channels: this.uiState.getActiveChannels(),
        intervalMs: parseInt(value)
      });
    }
  }
  async setTrigger() {
    try {
      const source = document.getElementById('trigSource').value;
      const slope = document.getElementById('trigSlope').value;
      const mode = document.getElementById('trigMode').value;
      const level = parseFloat(document.getElementById('trigLevel').value);

      const res = await window.scope.setTrigger({ source, slope, mode, level });
      if (res.ok) {
        this.uiState.showToast('Trigger updated');
      } else {
        console.error('[UI] Trigger update failed:', res.error);
        this.uiState.showToast(res.error, true);
      }
    } catch (e) {
      console.error('[UI] Trigger update exception:', e);
      this.uiState.showToast(e.message, true);
    }
  }
}

window.ScopeControls = ScopeControls;
