const COLORS = { 1: '#39ff6e', 2: '#ffd600', 3: '#ff6b35', 4: '#c084fc' };

class WaveformCanvas {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.lastWaveforms = {};
    
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() {
    const wrap = this.canvas.parentElement;
    this.canvas.width = wrap.clientWidth * devicePixelRatio;
    this.canvas.height = wrap.clientHeight * devicePixelRatio;
    this.canvas.style.width = wrap.clientWidth + 'px';
    this.canvas.style.height = wrap.clientHeight + 'px';
    
    if (Object.keys(this.lastWaveforms).length) {
      this.draw(this.lastWaveforms);
    }
  }

  draw(waveforms) {
    console.log('[UI] Drawing waveforms:', Object.keys(waveforms));
    this.lastWaveforms = waveforms;
    
    const W = this.canvas.width;
    const H = this.canvas.height;
    this.ctx.clearRect(0, 0, W, H);

    const channels = Object.values(waveforms);
    if (!channels.length) {
      console.warn('[UI] No channels to draw');
      return;
    }

    let tMin = Infinity;
    let tMax = -Infinity;
    channels.forEach(ch => {
      tMin = Math.min(tMin, ch.time[0]);
      tMax = Math.max(tMax, ch.time[ch.time.length - 1]);
    });

    channels.forEach(ch => {
      this.drawChannel(ch, tMin, tMax, W, H);
    });

    this.updateToolbar(channels[0], tMax - tMin);
  }

  drawChannel(ch, tMin, tMax, W, H) {
    const { volts, time, channel } = ch;
    if (!volts.length) return;

    const vMin = Math.min(...volts);
    const vMax = Math.max(...volts);
    const vRange = vMax - vMin || 1;
    const tRange = tMax - tMin || 1;
    const color = COLORS[channel];

    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 1.5 * devicePixelRatio;
    this.ctx.shadowColor = color;
    this.ctx.shadowBlur = 8;
    this.ctx.globalAlpha = 0.5;
    this.ctx.beginPath();
    
    for (let i = 0; i < time.length; i++) {
      const x = ((time[i] - tMin) / tRange) * W;
      const y = H - ((volts[i] - vMin) / vRange) * H * 0.8 - H * 0.1;
      i === 0 ? this.ctx.moveTo(x, y) : this.ctx.lineTo(x, y);
    }
    this.ctx.stroke();
    this.ctx.restore();

    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 1.5 * devicePixelRatio;
    this.ctx.globalAlpha = 0.95;
    this.ctx.beginPath();
    
    for (let i = 0; i < time.length; i++) {
      const x = ((time[i] - tMin) / tRange) * W;
      const y = H - ((volts[i] - vMin) / vRange) * H * 0.8 - H * 0.1;
      i === 0 ? this.ctx.moveTo(x, y) : this.ctx.lineTo(x, y);
    }
    this.ctx.stroke();

    this.ctx.font = `${10 * devicePixelRatio}px "Orbitron", monospace`;
    this.ctx.fillStyle = color;
    this.ctx.globalAlpha = 0.8;
    this.ctx.fillText(
      `CH${channel}  ${vMax.toFixed(3)}V / ${vMin.toFixed(3)}V`,
      10 * devicePixelRatio,
      (14 + (channel - 1) * 16) * devicePixelRatio
    );
    this.ctx.restore();
  }

  updateToolbar(firstChannel, timebase) {
    const sr = firstChannel.sampleRate;
    document.getElementById('srVal').textContent =
      sr >= 1e9 ? `${(sr / 1e9).toFixed(2)} GSa/s` :
      sr >= 1e6 ? `${(sr / 1e6).toFixed(1)} MSa/s` :
      `${(sr / 1e3).toFixed(1)} kSa/s`;
    
    document.getElementById('ptVal').textContent = firstChannel.points;
    document.getElementById('tbVal').textContent =
      timebase >= 1000 ? `${(timebase / 1000).toFixed(2)} ms` :
      `${timebase.toFixed(2)} µs`;
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.lastWaveforms = {};
  }
}

window.WaveformCanvas = WaveformCanvas;
