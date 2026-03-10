const delay = (ms) => new Promise(r => setTimeout(r, ms));

/**
 * Bus slot assignment tracking
 * Tracks which protocol is assigned to each bus slot (BUS1-BUS4)
 * Fixed assignments: I2C→BUS1, 1-Wire→BUS2, UART→BUS3, RS-485→BUS4
 * Dynamic assignments: SPI uses first available slot
 */
const busSlotAssignments = {
  BUS1: null,  // Reserved for I2C (assigned on first setup)
  BUS2: null,  // Reserved for 1-Wire (assigned on first setup)
  BUS3: null,  // Reserved for UART (assigned on first setup)
  BUS4: null   // Reserved for RS-485 (assigned on first setup)
};

/**
 * Assign a bus slot for a protocol
 * @param {string} protocol - Protocol name ('I2C', '1-Wire', 'UART', 'RS-485', 'SPI')
 * @returns {string|null} - Assigned bus slot (e.g., 'BUS3') or null if no slots available
 */
function assignBusSlot(protocol) {
  // Fixed assignments for I2C and 1-Wire
  if (protocol === 'I2C') {
    busSlotAssignments.BUS1 = 'I2C';
    return 'BUS1';
  }
  if (protocol === '1-Wire') {
    busSlotAssignments.BUS2 = '1-Wire';
    return 'BUS2';
  }

  // Fixed assignment for UART
  if (protocol === 'UART') {
    busSlotAssignments.BUS3 = 'UART';
    return 'BUS3';
  }

  // Fixed assignment for RS-485
  if (protocol === 'RS-485') {
    busSlotAssignments.BUS4 = 'RS-485';
    return 'BUS4';
  }

  // Dynamic assignment for SPI - find first available slot
  if (protocol === 'SPI') {
    // Check if SPI is already assigned to a slot (reuse existing slot)
    for (let i = 1; i <= 4; i++) {
      const slot = `BUS${i}`;
      if (busSlotAssignments[slot] === 'SPI') {
        console.log(`[Scope] Reusing existing SPI slot: ${slot}`);
        return slot;
      }
    }

    // Find first available slot for new SPI assignment
    for (let i = 1; i <= 4; i++) {
      const slot = `BUS${i}`;
      if (!busSlotAssignments[slot]) {
        busSlotAssignments[slot] = 'SPI';
        console.log(`[Scope] Assigned SPI to slot: ${slot}`);
        return slot;
      }
    }

    // No slots available
    console.error('[Scope] No bus slots available for SPI');
    return null;
  }

  // Unknown protocol
  console.error(`[Scope] Unknown protocol: ${protocol}`);
  return null;
}

/**
 * Check if a bus slot is available for SPI
 * @returns {boolean} - True if at least one slot is available
 */
function isSPISlotAvailable() {
  // Check if SPI is already assigned (always available to reconfigure)
  for (let i = 1; i <= 4; i++) {
    const slot = `BUS${i}`;
    if (busSlotAssignments[slot] === 'SPI') {
      return true;
    }
  }

  // Check if any slot is unassigned
  for (let i = 1; i <= 4; i++) {
    const slot = `BUS${i}`;
    if (!busSlotAssignments[slot]) {
      return true;
    }
  }

  return false;
}

/**
 * Get the current bus slot assignments
 * @returns {object} - Copy of current bus slot assignments
 */
function getBusSlotAssignments() {
  return { ...busSlotAssignments };
}

async function measureChannel(scopeClient, channel) {
  try {
    const ch = `CHANnel${channel}`;
    const params = ['FREQuency', 'PERiod', 'VRMS', 'VPP', 'VMAX', 'VMIN'];
    const result = {};
    
    for (const param of params) {
      try {
        const value = await scopeClient.query(`:MEASure:${param}? ${ch}`);
        console.log(`[Scope] Measure ${param} raw response:`, value);
        const parts = value.split(',');
        const numValue = parseFloat(parts[0]);
        result[param.toLowerCase()] = numValue;
      } catch (e) {
        console.error(`[Scope] Measure ${param} failed:`, e.message);
        result[param.toLowerCase()] = null;
      }
    }
    
    console.log('[Scope] Measure result:', result);
    return { ok: true, data: result };
  } catch (e) {
    console.error('[Scope] Measure error:', e);
    return { ok: false, error: e.message };
  }
}

async function setupI2C(scopeClient, clkCh, dataCh) {
  try {
    // Assign bus slot for I2C (fixed to BUS1)
    const busSlot = assignBusSlot('I2C');
    
    scopeClient.write(':BUS1:MODE I2C');
    scopeClient.write(`:BUS1:I2C:CLOCk:SOURce CHANnel${clkCh}`);
    scopeClient.write(`:BUS1:I2C:DATA:SOURce CHANnel${dataCh}`);
    scopeClient.write(':BUS1:DISPlay ON');
    await delay(300);
    return { ok: true };
  } catch (e) {
    console.error('[Scope] I2C setup error:', e);
    return { ok: false, error: e.message };
  }
}

async function readI2C(scopeClient) {
  try {
    const raw = await scopeClient.query(':BUS1:RESult?');
    const parts = raw.split(',');
    const frames = [];
    
    for (let i = 0; i < parts.length; i += 4) {
      if (!parts[i]) break;
      frames.push({
        time: parts[i]?.trim(),
        type: parts[i + 1]?.trim(),
        address: parts[i + 2] ? `0x${parseInt(parts[i + 2]).toString(16).toUpperCase().padStart(2, '0')}` : '--',
        data: parts[i + 3] ? `0x${parseInt(parts[i + 3]).toString(16).toUpperCase().padStart(2, '0')}` : '--',
      });
    }
    
    return { ok: true, frames };
  } catch (e) {
    console.error('[Scope] I2C read error:', e);
    return { ok: false, error: e.message };
  }
}

async function setupOneWire(scopeClient, dataCh) {
  try {
    // Assign bus slot for 1-Wire (fixed to BUS2)
    const busSlot = assignBusSlot('1-Wire');
    
    scopeClient.write(':BUS2:MODE OWIRe');
    scopeClient.write(`:BUS2:OWIRe:SOURce CHANnel${dataCh}`);
    scopeClient.write(':BUS2:DISPlay ON');
    await delay(300);
    return { ok: true };
  } catch (e) {
    console.error('[Scope] 1-Wire setup error:', e);
    return { ok: false, error: e.message };
  }
}

async function readOneWire(scopeClient) {
  try {
    const raw = await scopeClient.query(':BUS2:RESult?');
    const parts = raw.split(',');
    const frames = [];
    
    for (let i = 0; i < parts.length; i += 3) {
      if (!parts[i]) break;
      frames.push({
        time: parts[i]?.trim(),
        type: parts[i + 1]?.trim(),
        data: parts[i + 2] ? `0x${parseInt(parts[i + 2]).toString(16).toUpperCase().padStart(2, '0')}` : '--',
      });
    }
    
    return { ok: true, frames };
  } catch (e) {
    console.error('[Scope] 1-Wire read error:', e);
    return { ok: false, error: e.message };
  }
}
async function setTrigger(scopeClient, { source, slope, mode, level }) {
  try {
    const ch = `CHANnel${source}`;

    // Set trigger mode
    scopeClient.write(`:TRIGger:MODE ${mode}`);
    await delay(100);

    // Set trigger source
    scopeClient.write(`:TRIGger:EDGE:SOURce ${ch}`);
    await delay(100);

    // Set trigger slope
    scopeClient.write(`:TRIGger:EDGE:SLOPe ${slope}`);
    await delay(100);

    // Set trigger level
    scopeClient.write(`:TRIGger:EDGE:LEVel ${level}`);
    await delay(100);

    console.log(`[Scope] Trigger set: ${ch}, ${slope}, ${mode}, ${level}V`);
    return { ok: true };
  } catch (e) {
    console.error('[Scope] Trigger setup error:', e);
    return { ok: false, error: e.message };
  }
}

/**
 * Configure UART decode on BUS3
 * @param {ScopeClient} scopeClient - Connected scope client
 * @param {number} dataCh - Data channel (1-4)
 * @param {object} config - UART configuration
 * @param {number} config.baud - Baud rate (300-115200)
 * @param {number} config.dataBits - Data bits (5-8)
 * @param {string} config.parity - Parity (NONE, EVEN, ODD)
 * @param {number} config.stopBits - Stop bits (1 or 2)
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
async function setupUART(scopeClient, dataCh, config) {
  try {
    // Validate channel (1-4)
    if (dataCh < 1 || dataCh > 4) {
      return { ok: false, error: 'Invalid channel: must be 1-4' };
    }

    // Validate baud rate (300-115200)
    if (config.baud < 300 || config.baud > 115200) {
      return { ok: false, error: 'Invalid baud rate: must be 300-115200' };
    }

    // Validate data bits (5-8)
    if (config.dataBits < 5 || config.dataBits > 8) {
      return { ok: false, error: 'Invalid data bits: must be 5-8' };
    }

    // Validate parity
    const validParity = ['NONE', 'EVEN', 'ODD'];
    if (!validParity.includes(config.parity)) {
      return { ok: false, error: 'Invalid parity: must be NONE, EVEN, or ODD' };
    }

    // Validate stop bits (1 or 2)
    if (config.stopBits !== 1 && config.stopBits !== 2) {
      return { ok: false, error: 'Invalid stop bits: must be 1 or 2' };
    }

    // Assign bus slot for UART (fixed to BUS3)
    const busSlot = assignBusSlot('UART');

    // Send SCPI commands to configure UART on BUS3
    scopeClient.write(':BUS3:MODE UART');
    scopeClient.write(`:BUS3:UART:SOURce CHANnel${dataCh}`);
    scopeClient.write(`:BUS3:UART:BAUD ${config.baud}`);
    scopeClient.write(`:BUS3:UART:BITCount ${config.dataBits}`);
    scopeClient.write(`:BUS3:UART:PARity ${config.parity}`);
    scopeClient.write(`:BUS3:UART:SBIT ${config.stopBits}`);
    scopeClient.write(':BUS3:DISPlay ON');

    await delay(300);
    console.log(`[Scope] UART configured: CH${dataCh}, ${config.baud} baud, ${config.dataBits}${config.parity[0]}${config.stopBits}`);
    return { ok: true };
  } catch (e) {
    console.error('[Scope] UART setup error:', e);
    return { ok: false, error: e.message };
  }
}

/**
 * Read decoded UART frames from BUS3
 * @param {ScopeClient} scopeClient - Connected scope client
 * @returns {Promise<{ok: boolean, frames?: Array, error?: string}>}
 */
async function readUART(scopeClient) {
  try {
    const raw = await scopeClient.query(':BUS3:RESult?');

    // Handle empty response
    if (!raw || raw.trim() === '') {
      return { ok: true, frames: [] };
    }

    const parts = raw.split(',');
    const frames = [];

    // Parse frames in groups of 3: time, type, data
    for (let i = 0; i < parts.length; i += 3) {
      if (!parts[i]) break;

      const time = parts[i]?.trim();
      const type = parts[i + 1]?.trim();
      const dataRaw = parts[i + 2]?.trim();

      // Format data as hexadecimal with 0x prefix
      let data = '--';
      if (dataRaw) {
        const dataValue = parseInt(dataRaw);
        if (!isNaN(dataValue)) {
          data = `0x${dataValue.toString(16).toUpperCase().padStart(2, '0')}`;
        }
      }

      frames.push({
        time: time || '--',
        type: type || '--',
        data: data
      });
    }

    return { ok: true, frames };
  } catch (e) {
    console.error('[Scope] UART read error:', e);
    return { ok: false, error: e.message };
  }
}

/**
 * Configure RS-485 decode on BUS4
 * @param {ScopeClient} scopeClient - Connected scope client
 * @param {number} posCh - Positive channel (1-4)
 * @param {number} negCh - Negative channel (1-4)
 * @param {object} config - RS-485 configuration
 * @param {number} config.baud - Baud rate (300-115200)
 * @param {number} config.dataBits - Data bits (5-8)
 * @param {string} config.parity - Parity (NONE, EVEN, ODD)
 * @param {number} config.stopBits - Stop bits (1 or 2)
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
async function setupRS485(scopeClient, posCh, negCh, config) {
  try {
    // Validate positive channel (1-4)
    if (posCh < 1 || posCh > 4) {
      return { ok: false, error: 'Invalid positive channel: must be 1-4' };
    }

    // Validate negative channel (1-4)
    if (negCh < 1 || negCh > 4) {
      return { ok: false, error: 'Invalid negative channel: must be 1-4' };
    }

    // Validate baud rate (300-115200)
    if (config.baud < 300 || config.baud > 115200) {
      return { ok: false, error: 'Invalid baud rate: must be 300-115200' };
    }

    // Validate data bits (5-8)
    if (config.dataBits < 5 || config.dataBits > 8) {
      return { ok: false, error: 'Invalid data bits: must be 5-8' };
    }

    // Validate parity
    const validParity = ['NONE', 'EVEN', 'ODD'];
    if (!validParity.includes(config.parity)) {
      return { ok: false, error: 'Invalid parity: must be NONE, EVEN, or ODD' };
    }

    // Validate stop bits (1 or 2)
    if (config.stopBits !== 1 && config.stopBits !== 2) {
      return { ok: false, error: 'Invalid stop bits: must be 1 or 2' };
    }

    // Assign bus slot for RS-485 (fixed to BUS4)
    const busSlot = assignBusSlot('RS-485');

    // Send SCPI commands to configure RS-485 on BUS4 using RS232 mode with differential inputs
    scopeClient.write(':BUS4:MODE RS232');
    scopeClient.write(`:BUS4:RS232:TX:SOURce CHANnel${posCh}`);
    scopeClient.write(`:BUS4:RS232:RX:SOURce CHANnel${negCh}`);
    scopeClient.write(`:BUS4:RS232:BAUD ${config.baud}`);
    scopeClient.write(`:BUS4:RS232:BITCount ${config.dataBits}`);
    scopeClient.write(`:BUS4:RS232:PARity ${config.parity}`);
    scopeClient.write(`:BUS4:RS232:SBIT ${config.stopBits}`);
    scopeClient.write(':BUS4:DISPlay ON');

    await delay(300);
    console.log(`[Scope] RS-485 configured: CH${posCh}(+)/CH${negCh}(-), ${config.baud} baud, ${config.dataBits}${config.parity[0]}${config.stopBits}`);
    return { ok: true };
  } catch (e) {
    console.error('[Scope] RS-485 setup error:', e);
    return { ok: false, error: e.message };
  }
}
/**
 * Read decoded RS-485 frames from BUS4
 * @param {ScopeClient} scopeClient - Connected scope client
 * @returns {Promise<{ok: boolean, frames?: Array, error?: string}>}
 */
async function readRS485(scopeClient) {
  try {
    const raw = await scopeClient.query(':BUS4:RESult?');

    // Handle empty response
    if (!raw || raw.trim() === '') {
      return { ok: true, frames: [] };
    }

    const parts = raw.split(',');
    const frames = [];

    // Parse frames in groups of 3: time, type, data
    for (let i = 0; i < parts.length; i += 3) {
      if (!parts[i]) break;

      const time = parts[i]?.trim();
      const type = parts[i + 1]?.trim();
      const dataRaw = parts[i + 2]?.trim();

      // Format data as hexadecimal with 0x prefix
      let data = '--';
      if (dataRaw) {
        const dataValue = parseInt(dataRaw);
        if (!isNaN(dataValue)) {
          data = `0x${dataValue.toString(16).toUpperCase().padStart(2, '0')}`;
        }
      }

      frames.push({
        time: time || '--',
        type: type || '--',
        data: data
      });
    }

    return { ok: true, frames };
  } catch (e) {
    console.error('[Scope] RS-485 read error:', e);
    return { ok: false, error: e.message };
  }
}

/**
 * Configure SPI decode on first available bus slot
 * @param {ScopeClient} scopeClient - Connected scope client
 * @param {object} channels - SPI channel assignments
 * @param {number} channels.clk - Clock channel (1-4)
 * @param {number} channels.mosi - MOSI channel (1-4)
 * @param {number} channels.miso - MISO channel (1-4)
 * @param {number} channels.cs - Chip select channel (1-4)
 * @param {object} config - SPI configuration
 * @param {number} config.polarity - Clock polarity (0 or 1)
 * @param {number} config.phase - Clock phase (0 or 1)
 * @param {string} config.bitOrder - Bit order (MSB or LSB)
 * @param {number} config.wordSize - Data word size (4-16)
 * @returns {Promise<{ok: boolean, busSlot?: string, error?: string}>}
 */
async function setupSPI(scopeClient, channels, config) {
  try {
    // Validate channels (1-4)
    if (channels.clk < 1 || channels.clk > 4) {
      return { ok: false, error: 'Invalid clock channel: must be 1-4' };
    }
    if (channels.mosi < 1 || channels.mosi > 4) {
      return { ok: false, error: 'Invalid MOSI channel: must be 1-4' };
    }
    if (channels.miso < 1 || channels.miso > 4) {
      return { ok: false, error: 'Invalid MISO channel: must be 1-4' };
    }
    if (channels.cs < 1 || channels.cs > 4) {
      return { ok: false, error: 'Invalid CS channel: must be 1-4' };
    }

    // Validate polarity (0 or 1)
    if (config.polarity !== 0 && config.polarity !== 1) {
      return { ok: false, error: 'Invalid polarity: must be 0 or 1' };
    }

    // Validate phase (0 or 1)
    if (config.phase !== 0 && config.phase !== 1) {
      return { ok: false, error: 'Invalid phase: must be 0 or 1' };
    }

    // Validate bit order
    const validBitOrder = ['MSB', 'LSB'];
    if (!validBitOrder.includes(config.bitOrder)) {
      return { ok: false, error: 'Invalid bit order: must be MSB or LSB' };
    }

    // Validate word size (4-16)
    if (config.wordSize < 4 || config.wordSize > 16) {
      return { ok: false, error: 'Invalid word size: must be 4-16' };
    }

    // Assign bus slot for SPI (dynamic allocation)
    const busSlot = assignBusSlot('SPI');
    if (!busSlot) {
      return { ok: false, error: 'No bus slots available for SPI' };
    }

    // Extract bus number from slot (e.g., 'BUS1' -> '1')
    const busNum = busSlot.replace('BUS', '');

    // Convert phase to edge (0 = RISing, 1 = FALLing)
    const edge = config.phase === 0 ? 'RISing' : 'FALLing';

    // Send SCPI commands to configure SPI
    scopeClient.write(`:${busSlot}:MODE SPI`);
    scopeClient.write(`:${busSlot}:SPI:CLOCk:SOURce CHANnel${channels.clk}`);
    scopeClient.write(`:${busSlot}:SPI:MOSI:SOURce CHANnel${channels.mosi}`);
    scopeClient.write(`:${busSlot}:SPI:MISO:SOURce CHANnel${channels.miso}`);
    scopeClient.write(`:${busSlot}:SPI:SS:SOURce CHANnel${channels.cs}`);
    scopeClient.write(`:${busSlot}:SPI:CLOCk:POLarity ${config.polarity}`);
    scopeClient.write(`:${busSlot}:SPI:CLOCk:EDGE ${edge}`);
    scopeClient.write(`:${busSlot}:SPI:BITorder ${config.bitOrder}`);
    scopeClient.write(`:${busSlot}:SPI:WIDTh ${config.wordSize}`);
    scopeClient.write(`:${busSlot}:DISPlay ON`);

    await delay(300);
    console.log(`[Scope] SPI configured on ${busSlot}: CLK=CH${channels.clk}, MOSI=CH${channels.mosi}, MISO=CH${channels.miso}, CS=CH${channels.cs}, CPOL=${config.polarity}, CPHA=${config.phase}, ${config.bitOrder}, ${config.wordSize}-bit`);
    return { ok: true, busSlot };
  } catch (e) {
    console.error('[Scope] SPI setup error:', e);
    return { ok: false, error: e.message };
  }
}

/**
 * Read decoded SPI frames from assigned bus slot
 * @param {ScopeClient} scopeClient - Connected scope client
 * @param {string} busSlot - Bus slot to read from (e.g., 'BUS1')
 * @returns {Promise<{ok: boolean, frames?: Array, error?: string}>}
 */
async function readSPI(scopeClient, busSlot) {
  try {
    // Validate bus slot format
    if (!busSlot || !busSlot.match(/^BUS[1-4]$/)) {
      return { ok: false, error: 'Invalid bus slot: must be BUS1, BUS2, BUS3, or BUS4' };
    }

    const raw = await scopeClient.query(`:${busSlot}:RESult?`);

    // Handle empty response
    if (!raw || raw.trim() === '') {
      return { ok: true, frames: [] };
    }

    const parts = raw.split(',');
    const frames = [];

    // Parse frames in groups of 3: time, direction, data
    for (let i = 0; i < parts.length; i += 3) {
      if (!parts[i]) break;

      const time = parts[i]?.trim();
      const direction = parts[i + 1]?.trim();
      const dataRaw = parts[i + 2]?.trim();

      // Format data as hexadecimal with 0x prefix
      let data = '--';
      if (dataRaw) {
        const dataValue = parseInt(dataRaw);
        if (!isNaN(dataValue)) {
          data = `0x${dataValue.toString(16).toUpperCase().padStart(2, '0')}`;
        }
      }

      frames.push({
        time: time || '--',
        direction: direction || '--',
        data: data
      });
    }

    return { ok: true, frames };
  } catch (e) {
    console.error('[Scope] SPI read error:', e);
    return { ok: false, error: e.message };
  }
}




module.exports = {
  measureChannel,
  setupI2C,
  readI2C,
  setupOneWire,
  readOneWire,
  setTrigger,
  setupUART,
  readUART,
  setupRS485,
  readRS485,
  setupSPI,
  readSPI,
  assignBusSlot,
  isSPISlotAvailable,
  getBusSlotAssignments
};

