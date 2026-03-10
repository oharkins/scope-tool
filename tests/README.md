# Test Suite for Serial Protocol Expansion

This directory contains unit tests and property-based tests for the serial protocol expansion feature.

## Directory Structure

```
tests/
├── unit/           # Unit tests for specific examples and edge cases
├── property/       # Property-based tests for universal correctness properties
├── mocks/          # Mock objects for testing (ScopeClient, etc.)
└── README.md       # This file
```

## Testing Framework

- **Unit Tests**: Node.js built-in `assert` module
- **Property-Based Tests**: fast-check library
- **Test Runner**: Node.js native test runner or manual execution

## Running Tests

### Run All Tests
```bash
npm test
```

### Run Specific Test File
```bash
node tests/unit/uart-setup.test.js
node tests/property/config-acceptance.property.test.js
```

### Run Tests with Node Test Runner (Node 18+)
```bash
node --test tests/unit/**/*.test.js
node --test tests/property/**/*.test.js
```

## Mock Objects

### ScopeClientMock

Located in `tests/mocks/scope-client-mock.js`, this mock simulates the oscilloscope TCP client for testing without hardware.

**Usage:**
```javascript
const { ScopeClientMock } = require('../mocks/scope-client-mock');

const scopeClient = new ScopeClientMock();
scopeClient.connected = true;
scopeClient.setResponse(':BUS3:RESult?', '1.234ms,DATA,0x41');

// Use in tests
const result = await setupUART(scopeClient, 1, config);
```

**Methods:**
- `isConnected()` - Returns connection state
- `write(command)` - Records a command
- `query(command)` - Returns mock response
- `setResponse(command, response)` - Set mock response for query
- `reset()` - Clear all commands and responses
- `getCommands()` - Get all recorded commands
- `hasCommand(command)` - Check if command was sent
- `countCommand(command)` - Count command occurrences

## Writing Tests

### Unit Test Example

```javascript
const assert = require('assert');
const { setupUART } = require('../../src/main/scope-commands');
const { ScopeClientMock } = require('../mocks/scope-client-mock');

describe('setupUART', () => {
  let scopeClient;
  
  beforeEach(() => {
    scopeClient = new ScopeClientMock();
    scopeClient.connected = true;
  });
  
  it('should configure UART with 9600 8N1', async () => {
    const result = await setupUART(scopeClient, 1, {
      baud: 9600,
      dataBits: 8,
      parity: 'NONE',
      stopBits: 1
    });
    
    assert.strictEqual(result.ok, true);
    assert(scopeClient.hasCommand(':BUS3:MODE UART'));
  });
});
```

### Property Test Example

```javascript
const fc = require('fast-check');
const assert = require('assert');
const { setupUART } = require('../../src/main/scope-commands');
const { ScopeClientMock } = require('../mocks/scope-client-mock');

describe('Property: Valid Configuration Acceptance', () => {
  it('should accept all valid UART configurations', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 4 }),
        fc.integer({ min: 300, max: 115200 }),
        async (channel, baud) => {
          const scopeClient = new ScopeClientMock();
          scopeClient.connected = true;
          
          const result = await setupUART(scopeClient, channel, {
            baud,
            dataBits: 8,
            parity: 'NONE',
            stopBits: 1
          });
          
          assert.strictEqual(result.ok, true);
        }
      )
    );
  });
});
```

## Test Coverage

Tests validate:
- Configuration parameter acceptance
- SCPI command generation
- Frame parsing and formatting
- Error handling
- IPC handler behavior
- Bus slot management
- CSV export functionality
- UI behavior

## Requirements Traceability

Each test includes comments linking to specific requirements from the requirements document. This ensures complete coverage of all acceptance criteria.
