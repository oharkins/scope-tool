const delay = (ms) => new Promise(r => setTimeout(r, ms));

async function captureChannel(scopeClient, channel) {
  const ch = `CHANnel${channel}`;
  scopeClient.write(`:WAVeform:SOURce ${ch}`);
  scopeClient.write(':WAVeform:FORMat WORD');
  scopeClient.write(':WAVeform:BYTeorder LSBFirst');
  scopeClient.write(':WAVeform:UNSigned OFF');
  scopeClient.write(':WAVeform:POINts:MODE NORMal');
  scopeClient.write(':WAVeform:POINts 500');
  await delay(200);

  scopeClient.buffer = '';
  
  const preamble = await scopeClient.query(':WAVeform:PREamble?', 15000);
  if (!preamble || preamble === 'ERROR') {
    throw new Error('Failed to get waveform preamble');
  }
  
  const pre = preamble.split(',').map(Number);
  if (pre.length < 10) {
    throw new Error(`Invalid preamble format: ${preamble}`);
  }
  
  const [,, , , xInc, xOrg, xRef, yInc, yOrg, yRef] = pre;
  await delay(50);

  const raw = await scopeClient.query(':WAVeform:DATA?', 15000);
  if (!raw || raw === 'ERROR') {
    throw new Error('Failed to get waveform data');
  }

  const buf = Buffer.from(raw, 'binary');
  let samples = [];
  
  if (buf[0] === 0x23) {
    const numDigits = parseInt(String.fromCharCode(buf[1]));
    const byteCount = parseInt(buf.slice(2, 2 + numDigits).toString());
    const start = 2 + numDigits;
    const end = Math.min(start + byteCount, buf.length);
    for (let i = start; i < end - 1; i += 2) {
      if (i + 1 < buf.length) {
        samples.push(buf.readInt16LE(i));
      }
    }
  } else {
    samples = raw.split(',').map(Number).filter(n => !isNaN(n));
  }

  const volts = samples.map(v => (v - yRef) * yInc + yOrg);
  const time = samples.map((_, i) => (xOrg + (i - xRef) * xInc) * 1e6);

  return {
    channel,
    volts,
    time,
    xInc,
    sampleRate: 1 / xInc,
    points: samples.length
  };
}

async function captureMultipleChannels(scopeClient, channels) {
  const results = {};
  for (const ch of channels) {
    results[ch] = await captureChannel(scopeClient, ch);
  }
  return results;
}

module.exports = { captureChannel, captureMultipleChannels };
