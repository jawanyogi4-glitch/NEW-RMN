export enum CrossTabEventType {
  ACCOUNT_SWITCH = 'ACCOUNT_SWITCH',
  LOGOUT = 'LOGOUT',
}

export interface CrossTabMessage {
  type: CrossTabEventType;
  payload: {
    accountId?: string;
    userId?: string;
    timestamp: number;
    sourceTabId: string;
  };
}

type EventCallback = (payload?: CrossTabMessage['payload']) => void;

class CrossTabSyncService {
  private channel: BroadcastChannel | null = null;
  private listeners: Map<CrossTabEventType, Set<EventCallback>> = new Map();
  private tabId: string = `tab_${Date.now()}_${Math.random()}`;

  constructor() {
    this.initialize();
  }

  private initialize() {
    if (typeof globalThis.window === 'undefined' || !('BroadcastChannel' in globalThis)) {
      return;
    }

    try {
      this.channel = new BroadcastChannel('rmn_app_sync');
      this.setupBroadcastListener();
    } catch (error) {
      console.error('Failed to initialize BroadcastChannel', error);
    }
  }

  private setupBroadcastListener() {
    if (!this.channel) return;

    this.channel.onmessage = (event: MessageEvent<CrossTabMessage>) => {
      const message = event.data;

      if (message.payload.sourceTabId === this.tabId) return;

      this.notifyListeners(message.type, message.payload);
    };
  }

  private notifyListeners(type: CrossTabEventType, payload?: CrossTabMessage['payload']) {
    const listeners = this.listeners.get(type);
    if (listeners) {
      listeners.forEach(listener => listener(payload));
    }
  }

  public broadcast(
    type: CrossTabEventType,
    payload: Omit<CrossTabMessage['payload'], 'timestamp' | 'sourceTabId'> = {},
  ) {
    if (!this.channel) return;

    const message: CrossTabMessage = {
      type,
      payload: {
        ...payload,
        timestamp: Date.now(),
        sourceTabId: this.tabId,
      },
    };

    this.channel.postMessage(message);
  }

  public subscribe(type: CrossTabEventType, callback: EventCallback): () => void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(callback);

    return () => {
      this.listeners.get(type)?.delete(callback);
    };
  }
}

export const crossTabSyncService = new CrossTabSyncService();
