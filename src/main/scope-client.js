const net = require('net');

class ScopeClient {
  constructor() {
    this.client = null;
    this.buffer = '';
    this.resolvers = [];
    this.connected = false;
  }

  connect(ip, port = 5025) {
    return new Promise((resolve) => {
      if (this.client) {
        this.client.destroy();
        this.client = null;
      }

      this.client = net.createConnection(port, ip);
      this.client.setTimeout(6000);

      this.client.on('connect', async () => {
        this.connected = true;
        try {
          const idn = await this.query('*IDN?');
          resolve({ ok: true, idn });
        } catch (e) {
          console.error('[Scope] Connect error:', e);
          resolve({ ok: false, error: e.message });
        }
      });

      this.client.on('data', (data) => {
        this.buffer += data.toString('binary');
        if (this.resolvers.length > 0 && this.buffer.includes('\n')) {
          const resolver = this.resolvers.shift();
          const value = this.buffer.trim();
          this.buffer = '';
          resolver(value);
        }
      });

      this.client.on('error', (err) => {
        console.error('[Scope] Connection error:', err);
        this.connected = false;
        if (this.resolvers.length > 0) {
          const resolver = this.resolvers.shift();
          resolver('ERROR');
        }
        resolve({ ok: false, error: err.message });
      });

      this.client.on('close', () => {
        this.connected = false;
      });

      this.client.on('timeout', () => {
        resolve({ ok: false, error: 'Connection timed out' });
      });
    });
  }

  disconnect() {
    if (this.client) {
      this.client.destroy();
      this.client = null;
    }
    this.connected = false;
  }

  write(command) {
    if (this.client && this.connected && !this.client.destroyed) {
      this.client.write(command + '\n');
    }
  }

  query(command, timeoutMs = 5000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.resolvers = this.resolvers.filter(r => r._resolve !== resolve);
        console.error(`[Scope] Query timeout: ${command}`);
        reject(new Error(`Timeout: ${command}`));
      }, timeoutMs);

      const wrappedResolve = (value) => {
        clearTimeout(timer);
        resolve(value);
      };
      wrappedResolve._resolve = resolve;
      this.resolvers.push(wrappedResolve);
      
      this.buffer = '';
      this.write(command);
    });
  }

  isConnected() {
    return this.connected;
  }

  onClose(callback) {
    if (this.client) {
      this.client.on('close', callback);
    }
  }
}

module.exports = { ScopeClient };
