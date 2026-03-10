let uiState;
let canvas;
let scopeControls;
let protocolDecode;

document.addEventListener('DOMContentLoaded', () => {
  uiState = new UIState();
  canvas = new WaveformCanvas('waveform');
  scopeControls = new ScopeControls(uiState, canvas);
  protocolDecode = new ProtocolDecode(uiState);
});

function doConnect() {
  scopeControls.connect();
}

function doDisconnect() {
  scopeControls.disconnect();
}

function toggleCh(n) {
  uiState.toggleChannel(n);
}

function toggleStream() {
  scopeControls.toggleStream();
}

function doSnap() {
  scopeControls.snap();
}

function doRun() {
  scopeControls.run();
}

function doStop() {
  scopeControls.stop();
}

function doSingle() {
  scopeControls.single();
}

function doMeasure() {
  scopeControls.measure();
}

function updateRate(value) {
  scopeControls.updateRate(value);
}

function doI2CSetup() {
  protocolDecode.setupI2C();
}

function doI2CRead() {
  protocolDecode.readI2C();
}

function doOneWireSetup() {
  protocolDecode.setupOneWire();
}

function doOneWireRead() {
  protocolDecode.readOneWire();
}

function doTriggerUpdate() {
  scopeControls.setTrigger();
}

function doUARTSetup() {
  protocolDecode.setupUART();
}

function doUARTRead() {
  protocolDecode.readUART();
}

function doUARTExport() {
  protocolDecode.exportUART();
}

function doRS485Setup() {
  protocolDecode.setupRS485();
}

function doRS485Read() {
  protocolDecode.readRS485();
}

function doRS485Export() {
  protocolDecode.exportRS485();
}

function doSPISetup() {
  protocolDecode.setupSPI();
}

function doSPIRead() {
  protocolDecode.readSPI();
}

function doSPIExport() {
  protocolDecode.exportSPI();
}

