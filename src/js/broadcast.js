// Real-time inter-window sync using BroadcastChannel API

const CHANNEL_NAME = 'lumi_project_channel_v1';

export class SyncManager {
  constructor(isOperator = true) {
    this.isOperator = isOperator;
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.onMessageCallback = null;

    this.channel.onmessage = (event) => {
      if (this.onMessageCallback) {
        this.onMessageCallback(event.data);
      }
    };
  }

  send(type, payload = {}) {
    try {
      this.channel.postMessage({
        type,
        payload,
        sender: this.isOperator ? 'operator' : 'projector',
        timestamp: Date.now()
      });
    } catch (err) {
      console.error('BroadcastChannel error:', err);
    }
  }

  onMessage(callback) {
    this.onMessageCallback = callback;
  }

  destroy() {
    this.channel.close();
  }
}
