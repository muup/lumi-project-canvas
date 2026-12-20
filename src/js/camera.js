// Camera & Document Camera Feed Manager

export class CameraManager {
  constructor(videoElement) {
    this.videoElement = videoElement;
    this.stream = null;
    this.devices = [];
    this.currentDeviceId = null;
  }

  async getDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      this.devices = devices.filter(d => d.kind === 'videoinput');
      return this.devices;
    } catch (err) {
      console.warn('Could not enumerate camera devices:', err);
      return [];
    }
  }

  async startCamera(deviceId = null) {
    this.stopCamera();
    try {
      const constraints = {
        video: deviceId ? { deviceId: { exact: deviceId } } : true,
        audio: false
      };
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (this.videoElement) {
        this.videoElement.srcObject = this.stream;
        await this.videoElement.play();
      }
      this.currentDeviceId = deviceId || (this.devices[0] && this.devices[0].deviceId);
      return true;
    } catch (err) {
      console.error('Error starting camera stream:', err);
      return false;
    }
  }

  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }
  }
}
