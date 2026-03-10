/**
 * Mock ScopeClient for testing
 * Simulates the oscilloscope TCP client without requiring hardware connection
 */
class ScopeClientMock {
  constructor() {
    this.connected = false;
    this.commands = [];
    this.responses = new Map();
  }
  
  /**
   * Check if mock client is connected
   * @returns {boolean}
   */
  isConnected() {
    return this.connected;
  }
  
  /**
   * Record a command write
   * @param {string} command - SCPI command to write
   */
  write(command) {
    this.commands.push(command);
  }
  
  /**
   * Query with mock response
   * @param {string} command - SCPI query command
   * @returns {Promise<string>} Mock response
   */
  async query(command) {
    return this.responses.get(command) || '';
  }
  
  /**
   * Set a mock response for a specific query
   * @param {string} command - SCPI query command
   * @param {string} response - Mock response to return
   */
  setResponse(command, response) {
    this.responses.set(command, response);
  }
  
  /**
   * Reset mock state (clear commands and responses)
   */
  reset() {
    this.commands = [];
    this.responses.clear();
  }
  
  /**
   * Get all recorded commands
   * @returns {string[]} Array of commands
   */
  getCommands() {
    return [...this.commands];
  }
  
  /**
   * Check if a specific command was sent
   * @param {string} command - Command to check for
   * @returns {boolean}
   */
  hasCommand(command) {
    return this.commands.includes(command);
  }
  
  /**
   * Get count of how many times a command was sent
   * @param {string} command - Command to count
   * @returns {number}
   */
  countCommand(command) {
    return this.commands.filter(cmd => cmd === command).length;
  }
}

module.exports = { ScopeClientMock };
