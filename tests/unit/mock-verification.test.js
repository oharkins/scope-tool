/**
 * Unit test to verify mock infrastructure is working
 * This test validates the ScopeClientMock functionality
 */

const assert = require('assert');
const { describe, it, beforeEach } = require('node:test');
const { ScopeClientMock } = require('../mocks/scope-client-mock');

describe('ScopeClientMock', () => {
  let scopeClient;
  
  beforeEach(() => {
    scopeClient = new ScopeClientMock();
  });
  
  it('should start disconnected', () => {
    assert.strictEqual(scopeClient.isConnected(), false);
  });
  
  it('should allow setting connected state', () => {
    scopeClient.connected = true;
    assert.strictEqual(scopeClient.isConnected(), true);
  });
  
  it('should record write commands', () => {
    scopeClient.write(':BUS3:MODE UART');
    scopeClient.write(':BUS3:UART:BAUD 9600');
    
    const commands = scopeClient.getCommands();
    assert.strictEqual(commands.length, 2);
    assert.strictEqual(commands[0], ':BUS3:MODE UART');
    assert.strictEqual(commands[1], ':BUS3:UART:BAUD 9600');
  });
  
  it('should check if command was sent', () => {
    scopeClient.write(':BUS3:MODE UART');
    
    assert.strictEqual(scopeClient.hasCommand(':BUS3:MODE UART'), true);
    assert.strictEqual(scopeClient.hasCommand(':BUS4:MODE SPI'), false);
  });
  
  it('should count command occurrences', () => {
    scopeClient.write(':BUS3:MODE UART');
    scopeClient.write(':BUS3:UART:BAUD 9600');
    scopeClient.write(':BUS3:MODE UART');
    
    assert.strictEqual(scopeClient.countCommand(':BUS3:MODE UART'), 2);
    assert.strictEqual(scopeClient.countCommand(':BUS3:UART:BAUD 9600'), 1);
  });
  
  it('should return mock responses for queries', async () => {
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,0x41');
    
    const result = await scopeClient.query(':BUS3:RESult?');
    assert.strictEqual(result, '1.234ms,DATA,0x41');
  });
  
  it('should return empty string for unset queries', async () => {
    const result = await scopeClient.query(':UNKNOWN:QUERY?');
    assert.strictEqual(result, '');
  });
  
  it('should reset commands and responses', async () => {
    scopeClient.write(':BUS3:MODE UART');
    scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,0x41');
    
    scopeClient.reset();
    
    assert.strictEqual(scopeClient.getCommands().length, 0);
    const result = await scopeClient.query(':BUS3:RESult?');
    assert.strictEqual(result, '');
  });
});
