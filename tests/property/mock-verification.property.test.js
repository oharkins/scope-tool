/**
 * Property test to verify fast-check infrastructure is working
 * This test validates that fast-check can generate test cases
 */

const fc = require('fast-check');
const assert = require('assert');
const { describe, it } = require('node:test');
const { ScopeClientMock } = require('../mocks/scope-client-mock');

describe('Property: ScopeClientMock Command Recording', () => {
  it('should record all commands written to it', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 1, maxLength: 10 }),
        (commands) => {
          const scopeClient = new ScopeClientMock();
          
          // Write all commands
          commands.forEach(cmd => scopeClient.write(cmd));
          
          // Verify all commands were recorded
          const recorded = scopeClient.getCommands();
          assert.strictEqual(recorded.length, commands.length);
          
          // Verify order is preserved
          commands.forEach((cmd, idx) => {
            assert.strictEqual(recorded[idx], cmd);
          });
        }
      )
    );
  });
  
  it('should correctly count command occurrences', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 20 }),
        fc.integer({ min: 1, max: 10 }),
        (command, count) => {
          const scopeClient = new ScopeClientMock();
          
          // Write command multiple times
          for (let i = 0; i < count; i++) {
            scopeClient.write(command);
          }
          
          // Verify count is correct
          assert.strictEqual(scopeClient.countCommand(command), count);
        }
      )
    );
  });
  
  it('should preserve query responses', () => {
    fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 30 }),
        fc.string({ minLength: 0, maxLength: 100 }),
        async (query, response) => {
          const scopeClient = new ScopeClientMock();
          
          scopeClient.setResponse(query, response);
          const result = await scopeClient.query(query);
          
          assert.strictEqual(result, response);
        }
      )
    );
  });
});
