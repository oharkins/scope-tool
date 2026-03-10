class ProtocolDecode {
  constructor(uiState) {
    this.uiState = uiState;
    this.uartFrames = [];
    this.rs485Frames = [];
    this.spiFrames = [];
    this.spiBusSlot = null;
  }

  async setupI2C() {
    const clkCh = document.getElementById('i2cClk').value;
    const dataCh = document.getElementById('i2cData').value;
    const res = await window.scope.setupI2C({ clkCh, dataCh });
    this.uiState.showToast(res.ok ? 'I2C decode configured' : res.error, !res.ok);
  }

  async readI2C() {
    const res = await window.scope.readI2C();
    const body = document.getElementById('i2cBody');
    
    if (res.ok && res.frames.length) {
      body.innerHTML = res.frames.map(f => `
        <tr>
          <td>${f.time || '—'}</td>
          <td class="i2c-type">${f.type || '—'}</td>
          <td class="i2c-addr">${f.address || '—'}</td>
          <td class="i2c-data">${f.data || '—'}</td>
        </tr>
      `).join('');
    } else {
      body.innerHTML = `<tr><td colspan="4" class="no-data">${res.ok ? 'No frames captured' : res.error}</td></tr>`;
    }
  }

  async setupOneWire() {
    const dataCh = document.getElementById('oneWireData').value;
    const res = await window.scope.setupOneWire({ dataCh });
    this.uiState.showToast(res.ok ? '1-Wire decode configured' : res.error, !res.ok);
  }

  async readOneWire() {
    const res = await window.scope.readOneWire();
    const body = document.getElementById('oneWireBody');
    
    if (res.ok && res.frames.length) {
      body.innerHTML = res.frames.map(f => `
        <tr>
          <td>${f.time || '—'}</td>
          <td class="i2c-type">${f.type || '—'}</td>
          <td class="i2c-data">${f.data || '—'}</td>
        </tr>
      `).join('');
    } else {
      body.innerHTML = `<tr><td colspan="3" class="no-data">${res.ok ? 'No frames captured' : res.error}</td></tr>`;
    }
  }

  async setupUART() {
    const dataCh = parseInt(document.getElementById('uartData').value);
    const config = {
      baud: parseInt(document.getElementById('uartBaud').value),
      dataBits: parseInt(document.getElementById('uartDataBits').value),
      parity: document.getElementById('uartParity').value,
      stopBits: parseInt(document.getElementById('uartStopBits').value)
    };
    const res = await window.scope.setupUART({ dataCh, config });
    this.uiState.showToast(res.ok ? 'UART decode configured' : res.error, !res.ok);
  }

  async readUART() {
    const res = await window.scope.readUART();
    const body = document.getElementById('uartBody');
    
    if (res.ok && res.frames.length) {
      this.uartFrames = res.frames;
      body.innerHTML = res.frames.map(f => `
        <tr>
          <td>${f.time || '—'}</td>
          <td class="i2c-type">${f.type || '—'}</td>
          <td class="i2c-data">${f.data || '—'}</td>
        </tr>
      `).join('');
    } else {
      this.uartFrames = [];
      body.innerHTML = `<tr><td colspan="3" class="no-data">${res.ok ? 'No frames captured' : res.error}</td></tr>`;
    }
  }

  async exportUART() {
    if (!this.uartFrames || this.uartFrames.length === 0) {
      this.uiState.showToast('No frames to export', true);
      return;
    }
    
    const res = await window.scope.exportFrames({ protocol: 'UART', frames: this.uartFrames });
    if (res.ok) {
      this.uiState.showToast(`Exported to ${res.path}`, false);
    } else {
      this.uiState.showToast(res.error, true);
    }
  }

  async setupRS485() {
    const posCh = parseInt(document.getElementById('rs485Pos').value);
    const negCh = parseInt(document.getElementById('rs485Neg').value);
    const config = {
      baud: parseInt(document.getElementById('rs485Baud').value),
      dataBits: parseInt(document.getElementById('rs485DataBits').value),
      parity: document.getElementById('rs485Parity').value,
      stopBits: parseInt(document.getElementById('rs485StopBits').value)
    };
    const res = await window.scope.setupRS485({ posCh, negCh, config });
    this.uiState.showToast(res.ok ? 'RS-485 decode configured' : res.error, !res.ok);
  }

  async readRS485() {
    const res = await window.scope.readRS485();
    const body = document.getElementById('rs485Body');
    
    if (res.ok && res.frames.length) {
      this.rs485Frames = res.frames;
      body.innerHTML = res.frames.map(f => `
        <tr>
          <td>${f.time || '—'}</td>
          <td class="i2c-type">${f.type || '—'}</td>
          <td class="i2c-data">${f.data || '—'}</td>
        </tr>
      `).join('');
    } else {
      this.rs485Frames = [];
      body.innerHTML = `<tr><td colspan="3" class="no-data">${res.ok ? 'No frames captured' : res.error}</td></tr>`;
    }
  }

  async exportRS485() {
    if (!this.rs485Frames || this.rs485Frames.length === 0) {
      this.uiState.showToast('No frames to export', true);
      return;
    }
    
    const res = await window.scope.exportFrames({ protocol: 'RS-485', frames: this.rs485Frames });
    if (res.ok) {
      this.uiState.showToast(`Exported to ${res.path}`, false);
    } else {
      this.uiState.showToast(res.error, true);
    }
  }

  async setupSPI() {
    const channels = {
      clk: parseInt(document.getElementById('spiClk').value),
      mosi: parseInt(document.getElementById('spiMosi').value),
      miso: parseInt(document.getElementById('spiMiso').value),
      cs: parseInt(document.getElementById('spiCs').value)
    };
    const config = {
      polarity: parseInt(document.getElementById('spiPolarity').value),
      phase: parseInt(document.getElementById('spiPhase').value),
      bitOrder: document.getElementById('spiBitOrder').value,
      wordSize: parseInt(document.getElementById('spiWordSize').value)
    };
    const res = await window.scope.setupSPI({ channels, config });
    
    if (res.ok && res.busSlot) {
      this.spiBusSlot = res.busSlot;
      this.uiState.showToast(`SPI decode configured on ${res.busSlot}`, false);
    } else {
      this.uiState.showToast(res.error, true);
    }
  }

  async readSPI() {
    if (!this.spiBusSlot) {
      this.uiState.showToast('SPI not configured', true);
      return;
    }
    
    const res = await window.scope.readSPI({ busSlot: this.spiBusSlot });
    const body = document.getElementById('spiBody');
    
    if (res.ok && res.frames.length) {
      this.spiFrames = res.frames;
      body.innerHTML = res.frames.map(f => `
        <tr>
          <td>${f.time || '—'}</td>
          <td class="i2c-type">${f.direction || '—'}</td>
          <td class="i2c-data">${f.data || '—'}</td>
        </tr>
      `).join('');
    } else {
      this.spiFrames = [];
      body.innerHTML = `<tr><td colspan="3" class="no-data">${res.ok ? 'No frames captured' : res.error}</td></tr>`;
    }
  }

  async exportSPI() {
    if (!this.spiFrames || this.spiFrames.length === 0) {
      this.uiState.showToast('No frames to export', true);
      return;
    }
    
    const res = await window.scope.exportFrames({ protocol: 'SPI', frames: this.spiFrames });
    if (res.ok) {
      this.uiState.showToast(`Exported to ${res.path}`, false);
    } else {
      this.uiState.showToast(res.error, true);
    }
  }
}

window.ProtocolDecode = ProtocolDecode;
