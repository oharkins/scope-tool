class UIState {
  constructor() {
    this.activeChannels = new Set([1]);
    this.streaming = false;
    this.measureChannel = 1;
  }

  toggleChannel(n) {
    const toggle = document.getElementById('tog' + n);
    if (this.activeChannels.has(n)) {
      this.activeChannels.delete(n);
      toggle.classList.remove('on');
    } else {
      this.activeChannels.add(n);
      toggle.classList.add('on');
    }
    
    this.measureChannel = [...this.activeChannels][0] || 1;
    document.getElementById('measCh').textContent = 'CH' + this.measureChannel;
  }

  getActiveChannels() {
    return [...this.activeChannels];
  }

  setStreaming(isStreaming) {
    this.streaming = isStreaming;
    const btn = document.getElementById('btnStream');
    const label = document.getElementById('streamLabel');
    
    if (isStreaming) {
      btn.textContent = '■ STOP';
      btn.classList.add('active');
      label.textContent = 'STREAMING';
      label.style.color = 'var(--green)';
    } else {
      btn.textContent = '▶ STREAM';
      btn.classList.remove('active');
      label.textContent = 'IDLE';
      label.style.color = 'var(--textdim)';
    }
  }

  setConnected(connected, ip = null) {
    const dot = document.getElementById('statusDot');
    const buttons = [
      'btnRun', 'btnStop', 'btnSingle', 'btnStream', 'btnSnap',
      'btnMeasure', 'btnI2CSetup', 'btnI2CRead', 'btnOneWireSetup', 'btnOneWireRead'
    ];
    const triggerControls = ['trigSource', 'trigSlope', 'trigMode', 'trigLevel', 'btnTrigSet'];
    
    dot.classList.toggle('connected', connected);
    document.getElementById('btnConnect').disabled = connected;
    document.getElementById('btnDisconnect').disabled = !connected;
    buttons.forEach(id => document.getElementById(id).disabled = !connected);
    triggerControls.forEach(id => document.getElementById(id).disabled = !connected);
    
    document.getElementById('statusText').textContent = connected ? 'CONNECTED' : 'DISCONNECTED';
    document.getElementById('statusIp').textContent = connected ? (ip || '—') : '—';
  }

  setStatus(status) {
    document.getElementById('statusText').textContent = status;
  }

  showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast show' + (isError ? ' err' : '');
    setTimeout(() => toast.classList.remove('show'), 3000);
  }

  showError(message) {
    document.getElementById('errText').textContent = message;
    document.getElementById('errItem').style.display = '';
    setTimeout(() => document.getElementById('errItem').style.display = 'none', 4000);
  }
}

window.UIState = UIState;
