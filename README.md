# DSOX1204G Oscilloscope Viewer

Desktop application for viewing and controlling the Keysight DSOX1204G oscilloscope over TCP/IP.

## Features

- Real-time waveform visualization for 4 channels
- Configurable streaming with adjustable capture intervals
- Automated measurements (frequency, period, Vrms, Vpp, Vmax, Vmin)
- Protocol decoding for I2C, 1-Wire, UART/Serial, RS-485, and SPI buses
- CSV export for decoded protocol frames
- Oscilloscope-style UI with grid overlay

## Protocol Decode Capabilities

### I2C Decode
- Configure clock and data channels
- Decode START, STOP, ADDRESS, DATA, ACK/NACK frames
- Display address and data in hexadecimal format

### 1-Wire Decode
- Configure data channel
- Decode RESET, PRESENCE, DATA frames
- Display data in hexadecimal format

### UART/Serial Decode
- Configure data channel, baud rate (300-115200), data bits (5-8), parity (None/Even/Odd), stop bits (1-2)
- Decode DATA and ERROR frames
- Export frames to CSV for offline analysis

### RS-485 Decode
- Configure differential signal pair (positive and negative channels)
- Configure baud rate, data bits, parity, stop bits
- Decode DATA and ERROR frames
- Export frames to CSV for offline analysis

### SPI Decode
- Configure 4 channels: CLK, MOSI, MISO, CS
- Configure clock polarity (CPOL), clock phase (CPHA), bit order (MSB/LSB), word size (4-16 bits)
- Decode MOSI and MISO data frames with direction indicators
- Dynamic bus slot assignment (uses first available slot)
- Export frames to CSV for offline analysis

### CSV Export
All serial protocols (UART, RS-485, SPI) support exporting decoded frames to CSV files for:
- Offline analysis and documentation
- Integration with emulation tools
- Pattern matching and statistical analysis
- Timing analysis and protocol validation

## Requirements

- Node.js 16+
- Keysight DSOX1204G oscilloscope connected to network
- Oscilloscope SCPI interface enabled on port 5025

## Installation

```bash
npm install
```

## Usage

```bash
npm start
```

1. Enter the oscilloscope IP address
2. Click CONNECT
3. Select channels to display
4. Use STREAM for continuous capture or SNAP for single capture

### Protocol Decode Workflow

1. Connect oscilloscope channels to the bus signals you want to decode
2. In the right panel, select the appropriate protocol section (I2C, 1-Wire, UART, RS-485, or SPI)
3. Configure the protocol parameters:
   - **UART**: Data channel, baud rate, data bits, parity, stop bits
   - **RS-485**: Positive/negative channels, baud rate, data bits, parity, stop bits
   - **SPI**: CLK/MOSI/MISO/CS channels, CPOL, CPHA, bit order, word size
4. Click SETUP to configure the decode on the oscilloscope
5. Click READ FRAMES to capture and display decoded protocol data
6. Click EXPORT to save frames to CSV file (UART, RS-485, SPI only)

### Troubleshooting

**No frames captured:**
- Ensure the oscilloscope is triggering on the bus activity
- Verify channel assignments match your physical connections
- Check that the protocol parameters (baud rate, polarity, etc.) match your device

**Bus slot exhaustion (SPI only):**
- The oscilloscope has 4 bus decode slots (BUS1-BUS4)
- I2C uses BUS1, 1-Wire uses BUS2, UART uses BUS3, RS-485 uses BUS4
- SPI uses the first available slot
- If all slots are occupied, you'll need to disconnect from the oscilloscope and reconnect to reset slot assignments

**Export fails:**
- Ensure you have read frames before attempting to export
- Check that you have write permissions to the selected directory

## Project Structure

```
src/
├── main/                   # Electron main process
│   ├── index.js           # Application entry point
│   ├── ipc.js             # IPC handler setup
│   ├── scope-client.js    # TCP/SCPI client
│   ├── scope-commands.js  # Measurement & protocol commands
│   ├── stream-manager.js  # Streaming capture manager
│   └── waveform-capture.js # Waveform data acquisition
├── preload/               # Secure IPC bridge
│   └── index.js
└── renderer/              # UI layer
    ├── index.html         # Main UI structure
    ├── styles.css         # Application styles
    ├── app.js             # Application initialization
    ├── canvas.js          # Waveform rendering
    ├── ui-state.js        # UI state management
    ├── scope-controls.js  # Scope control logic
    └── protocol-decode.js # Protocol decoding UI
```

## Architecture

- **Main Process**: Handles TCP connection, SCPI protocol, and data processing
- **Preload Script**: Provides secure IPC bridge via contextBridge
- **Renderer Process**: UI rendering and user interaction

## Development

The application uses vanilla JavaScript with no build step required for development. All modules are organized by responsibility:

- Connection management and SCPI communication in `scope-client.js`
- Waveform capture logic in `waveform-capture.js`
- Streaming coordination in `stream-manager.js`
- UI components separated by concern in the renderer directory

## License

MIT
