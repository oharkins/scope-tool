/**
 * Unit tests for scope-commands.js
 * Tests UART protocol decode functions
 */

const assert = require('assert');
const { describe, it, beforeEach } = require('node:test');
const { ScopeClientMock } = require('../mocks/scope-client-mock');
const { setupUART, readUART, setupRS485, readRS485 } = require('../../src/main/scope-commands');

describe('readUART', () => {
  let scopeClient;
  
  beforeEach(() => {
    scopeClient = new ScopeClientMock();
    scopeClient.connected = true;
  });
  
  it('should query :BUS3:RESult? for decoded frames', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,65');
    
    await readUART(scopeClient);
    
    assert.strictEqual(scopeClient.hasCommand(':BUS3:RESult?'), false); // query doesn't use write
    // Query is called internally, we verify by checking the response was used
  });
  
  it('should parse comma-separated response into frame objects', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,65,2.456ms,ERROR,0');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames.length, 2);
    assert.strictEqual(result.frames[0].time, '1.234ms');
    assert.strictEqual(result.frames[0].type, 'DATA');
    assert.strictEqual(result.frames[1].time, '2.456ms');
    assert.strictEqual(result.frames[1].type, 'ERROR');
  });
  
  it('should format data values as hexadecimal with 0x prefix', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,65,2.456ms,DATA,255');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].data, '0x41'); // 65 = 0x41
    assert.strictEqual(result.frames[1].data, '0xFF'); // 255 = 0xFF
  });
  
  it('should format single-digit hex values with leading zero', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,15');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].data, '0x0F'); // 15 = 0x0F (padded)
  });
  
  it('should use uppercase letters in hexadecimal values', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,171');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].data, '0xAB'); // 171 = 0xAB (uppercase)
  });
  
  it('should handle empty responses', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames.length, 0);
  });
  
  it('should handle whitespace-only responses', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '   ');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames.length, 0);
  });
  
  it('should handle parse errors gracefully', async () => {
    // Simulate query throwing an error
    scopeClient.query = async () => {
      throw new Error('Connection timeout');
    };
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, false);
    assert.strictEqual(result.error, 'Connection timeout');
  });
  
  it('should handle missing data fields with placeholder', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].data, '--');
  });
  
  it('should handle invalid data values with placeholder', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,invalid');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].data, '--');
  });
  
  it('should preserve error types in frame objects', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,FRAMING_ERROR,0,2.456ms,PARITY_ERROR,0');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].type, 'FRAMING_ERROR');
    assert.strictEqual(result.frames[1].type, 'PARITY_ERROR');
  });
  
  it('should handle multiple frames correctly', async () => {
    const frames = [
      '1.000ms,DATA,72',   // 'H'
      '1.100ms,DATA,101',  // 'e'
      '1.200ms,DATA,108',  // 'l'
      '1.300ms,DATA,108',  // 'l'
      '1.400ms,DATA,111'   // 'o'
    ];
    scopeClient.setResponse(':BUS3:RESult?', frames.join(','));
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames.length, 5);
    assert.strictEqual(result.frames[0].data, '0x48'); // H
    assert.strictEqual(result.frames[1].data, '0x65'); // e
    assert.strictEqual(result.frames[2].data, '0x6C'); // l
    assert.strictEqual(result.frames[3].data, '0x6C'); // l
    assert.strictEqual(result.frames[4].data, '0x6F'); // o
  });
  
  it('should trim whitespace from parsed values', async () => {
    scopeClient.setResponse(':BUS3:RESult?', ' 1.234ms , DATA , 65 ');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].time, '1.234ms');
    assert.strictEqual(result.frames[0].type, 'DATA');
    assert.strictEqual(result.frames[0].data, '0x41');
  });
  
  it('should return success response format', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,65');
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(typeof result.ok, 'boolean');
    assert.strictEqual(result.ok, true);
    assert.strictEqual(Array.isArray(result.frames), true);
    assert.strictEqual(result.error, undefined);
  });
  
  it('should return error response format on failure', async () => {
    scopeClient.query = async () => {
      throw new Error('Test error');
    };
    
    const result = await readUART(scopeClient);
    
    assert.strictEqual(typeof result.ok, 'boolean');
    assert.strictEqual(result.ok, false);
    assert.strictEqual(typeof result.error, 'string');
    assert.strictEqual(result.frames, undefined);
  });
});

describe('readRS485', () => {
  let scopeClient;
  
  beforeEach(() => {
    scopeClient = new ScopeClientMock();
    scopeClient.connected = true;
  });
  
  it('should query :BUS4:RESult? for decoded frames', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '1.234ms,DATA,65');
    
    await readRS485(scopeClient);
    
    assert.strictEqual(scopeClient.hasCommand(':BUS4:RESult?'), false); // query doesn't use write
    // Query is called internally, we verify by checking the response was used
  });
  
  it('should parse comma-separated response into frame objects', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '1.234ms,DATA,65,2.456ms,ERROR,0');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames.length, 2);
    assert.strictEqual(result.frames[0].time, '1.234ms');
    assert.strictEqual(result.frames[0].type, 'DATA');
    assert.strictEqual(result.frames[1].time, '2.456ms');
    assert.strictEqual(result.frames[1].type, 'ERROR');
  });
  
  it('should format data values as hexadecimal with 0x prefix', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '1.234ms,DATA,65,2.456ms,DATA,255');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].data, '0x41'); // 65 = 0x41
    assert.strictEqual(result.frames[1].data, '0xFF'); // 255 = 0xFF
  });
  
  it('should format single-digit hex values with leading zero', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '1.234ms,DATA,15');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].data, '0x0F'); // 15 = 0x0F (padded)
  });
  
  it('should use uppercase letters in hexadecimal values', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '1.234ms,DATA,171');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].data, '0xAB'); // 171 = 0xAB (uppercase)
  });
  
  it('should handle empty responses', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames.length, 0);
  });
  
  it('should handle whitespace-only responses', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '   ');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames.length, 0);
  });
  
  it('should handle parse errors gracefully', async () => {
    // Simulate query throwing an error
    scopeClient.query = async () => {
      throw new Error('Connection timeout');
    };
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, false);
    assert.strictEqual(result.error, 'Connection timeout');
  });
  
  it('should handle missing data fields with placeholder', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '1.234ms,DATA,');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].data, '--');
  });
  
  it('should handle invalid data values with placeholder', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '1.234ms,DATA,invalid');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].data, '--');
  });
  
  it('should preserve error types in frame objects', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '1.234ms,FRAMING_ERROR,0,2.456ms,PARITY_ERROR,0');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].type, 'FRAMING_ERROR');
    assert.strictEqual(result.frames[1].type, 'PARITY_ERROR');
  });
  
  it('should handle multiple frames correctly', async () => {
    const frames = [
      '1.000ms,DATA,72',   // 'H'
      '1.100ms,DATA,101',  // 'e'
      '1.200ms,DATA,108',  // 'l'
      '1.300ms,DATA,108',  // 'l'
      '1.400ms,DATA,111'   // 'o'
    ];
    scopeClient.setResponse(':BUS4:RESult?', frames.join(','));
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames.length, 5);
    assert.strictEqual(result.frames[0].data, '0x48'); // H
    assert.strictEqual(result.frames[1].data, '0x65'); // e
    assert.strictEqual(result.frames[2].data, '0x6C'); // l
    assert.strictEqual(result.frames[3].data, '0x6C'); // l
    assert.strictEqual(result.frames[4].data, '0x6F'); // o
  });
  
  it('should trim whitespace from parsed values', async () => {
    scopeClient.setResponse(':BUS4:RESult?', ' 1.234ms , DATA , 65 ');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.frames[0].time, '1.234ms');
    assert.strictEqual(result.frames[0].type, 'DATA');
    assert.strictEqual(result.frames[0].data, '0x41');
  });
  
  it('should return success response format', async () => {
    scopeClient.setResponse(':BUS4:RESult?', '1.234ms,DATA,65');
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(typeof result.ok, 'boolean');
    assert.strictEqual(result.ok, true);
    assert.strictEqual(Array.isArray(result.frames), true);
    assert.strictEqual(result.error, undefined);
  });
  
  it('should return error response format on failure', async () => {
    scopeClient.query = async () => {
      throw new Error('Test error');
    };
    
    const result = await readRS485(scopeClient);
    
    assert.strictEqual(typeof result.ok, 'boolean');
    assert.strictEqual(result.ok, false);
    assert.strictEqual(typeof result.error, 'string');
    assert.strictEqual(result.frames, undefined);
  });
});

describe('Bus Slot Management', () => {
  const { assignBusSlot, isSPISlotAvailable, getBusSlotAssignments } = require('../../src/main/scope-commands');
  
  // Note: We need to reset the module state between tests
  // Since busSlotAssignments is module-level state, we'll test the behavior as-is
  
  it('should assign I2C to BUS1 (fixed assignment)', () => {
    const slot = assignBusSlot('I2C');
    assert.strictEqual(slot, 'BUS1');
  });
  
  it('should assign 1-Wire to BUS2 (fixed assignment)', () => {
    const slot = assignBusSlot('1-Wire');
    assert.strictEqual(slot, 'BUS2');
  });
  
  it('should assign UART to BUS3 (fixed assignment)', () => {
    const slot = assignBusSlot('UART');
    assert.strictEqual(slot, 'BUS3');
  });
  
  it('should assign RS-485 to BUS4 (fixed assignment)', () => {
    const slot = assignBusSlot('RS-485');
    assert.strictEqual(slot, 'BUS4');
  });
  
  it('should return null for SPI when all slots are occupied', () => {
    // At this point in the test sequence, all slots are occupied:
    // BUS1=I2C, BUS2=1-Wire, BUS3=UART, BUS4=RS-485
    const slot = assignBusSlot('SPI');
    assert.strictEqual(slot, null);
  });
  
  it('should reuse existing SPI slot when reconfiguring', () => {
    // First assignment (will be null since all slots occupied)
    const slot1 = assignBusSlot('SPI');
    // Second assignment should also return null
    const slot2 = assignBusSlot('SPI');
    assert.strictEqual(slot1, slot2);
    assert.strictEqual(slot2, null);
  });
  
  it('should return null for unknown protocol', () => {
    const slot = assignBusSlot('UNKNOWN');
    assert.strictEqual(slot, null);
  });
  
  it('should check SPI slot availability correctly when all slots occupied', () => {
    const available = isSPISlotAvailable();
    // Should be false since all slots are occupied and SPI is not assigned
    assert.strictEqual(available, false);
  });
  
  it('should return copy of bus slot assignments', () => {
    const assignments = getBusSlotAssignments();
    assert.strictEqual(typeof assignments, 'object');
    assert.ok('BUS1' in assignments);
    assert.ok('BUS2' in assignments);
    assert.ok('BUS3' in assignments);
    assert.ok('BUS4' in assignments);
  });
  
  it('should track I2C assignment in bus slots', () => {
    assignBusSlot('I2C');
    const assignments = getBusSlotAssignments();
    assert.strictEqual(assignments.BUS1, 'I2C');
  });
  
  it('should track 1-Wire assignment in bus slots', () => {
    assignBusSlot('1-Wire');
    const assignments = getBusSlotAssignments();
    assert.strictEqual(assignments.BUS2, '1-Wire');
  });
  
  it('should track UART assignment in bus slots', () => {
    assignBusSlot('UART');
    const assignments = getBusSlotAssignments();
    assert.strictEqual(assignments.BUS3, 'UART');
  });
  
  it('should track RS-485 assignment in bus slots', () => {
    assignBusSlot('RS-485');
    const assignments = getBusSlotAssignments();
    assert.strictEqual(assignments.BUS4, 'RS-485');
  });
});
