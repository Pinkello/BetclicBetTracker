// Background service worker for monitoring odds and sending notifications

class OddsMonitor {
  constructor() {
    this.trackedBets = new Map();
    this.notificationSound = null;
    this.init();
  }

  async init() {
    console.log('[Betclic Odds Monitor] Background service worker started');

    // Load tracked bets from storage
    await this.loadTrackedBets();

    // Listen for messages from content script and popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true;
    });

    // Set up periodic check alarm
    chrome.alarms.create('checkOdds', { periodInMinutes: 0.1 }); // Every 6 seconds
    chrome.alarms.onAlarm.addListener((alarm) => {
      if (alarm.name === 'checkOdds') {
        this.checkBetclic();
      }
    });
  }

  async handleMessage(request, sender, sendResponse) {
    switch (request.action) {
      case 'oddsChanged':
        await this.handleOddsChange(request.bet, request.previousBet);
        sendResponse({ success: true });
        break;

      case 'trackBet':
        await this.trackBet(request.bet, request.conditions);
        sendResponse({ success: true });
        break;

      case 'untrackBet':
        await this.untrackBet(request.betId);
        sendResponse({ success: true });
        break;

      case 'getTrackedBets':
        sendResponse({ trackedBets: Array.from(this.trackedBets.values()) });
        break;

      default:
        sendResponse({ success: false, error: 'Unknown action' });
    }
  }

  async handleOddsChange(newBet, previousBet) {
    const tracked = this.trackedBets.get(newBet.id);

    if (!tracked) return;

    let shouldNotify = false;
    let notificationMessage = '';

    // Check if bet became available
    if (tracked.conditions.notifyWhenAvailable) {
      if (!previousBet.isAvailable && newBet.isAvailable) {
        shouldNotify = true;
        notificationMessage = `${newBet.name} is now AVAILABLE! Current odds: ${newBet.odds}`;
      }
    }

    // Check if odds reached target
    if (tracked.conditions.targetOdds) {
      const target = parseFloat(tracked.conditions.targetOdds);
      const direction = tracked.conditions.direction || 'reaches';

      if (direction === 'reaches' || direction === 'above') {
        if (previousBet.odds < target && newBet.odds >= target) {
          shouldNotify = true;
          notificationMessage = `${newBet.name} reached target odds ${target}! Current: ${newBet.odds}`;
        }
      }

      if (direction === 'reaches' || direction === 'below') {
        if (previousBet.odds > target && newBet.odds <= target) {
          shouldNotify = true;
          notificationMessage = `${newBet.name} dropped to target odds ${target}! Current: ${newBet.odds}`;
        }
      }
    }

    if (shouldNotify) {
      await this.sendNotification(newBet.name, notificationMessage, newBet.url);
    }
  }

  async trackBet(bet, conditions) {
    const trackedBet = {
      ...bet,
      conditions: conditions,
      addedAt: Date.now()
    };

    this.trackedBets.set(bet.id, trackedBet);
    await this.saveTrackedBets();

    console.log(`[Betclic Odds Monitor] Now tracking: ${bet.name}`, conditions);
  }

  async untrackBet(betId) {
    this.trackedBets.delete(betId);
    await this.saveTrackedBets();

    console.log(`[Betclic Odds Monitor] Stopped tracking: ${betId}`);
  }

  async sendNotification(title, message, url) {
    // Play notification sound
    await this.playNotificationSound();

    // Show browser notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: `🔔 ${title}`,
      message: message,
      priority: 2,
      requireInteraction: true,
      buttons: [
        { title: 'Open Betclic' }
      ]
    }, (notificationId) => {
      // Store URL for click handler
      chrome.storage.local.set({ [`notification_${notificationId}`]: url });
    });
  }

  async playNotificationSound() {
    // Create audio context and play beep
    // Since we can't use Audio API directly in service worker,
    // we'll send a message to any open tab to play sound
    const tabs = await chrome.tabs.query({ url: 'https://www.betclic.pl/*' });

    if (tabs.length > 0) {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'playSound' });
    }
  }

  async checkBetclic() {
    // Query Betclic tabs to refresh odds data
    const tabs = await chrome.tabs.query({ url: 'https://www.betclic.pl/*' });

    for (const tab of tabs) {
      try {
        chrome.tabs.sendMessage(tab.id, { action: 'getBets' });
      } catch (error) {
        // Tab might not have content script loaded yet
      }
    }
  }

  async loadTrackedBets() {
    const result = await chrome.storage.local.get('trackedBets');
    if (result.trackedBets) {
      this.trackedBets = new Map(Object.entries(result.trackedBets));
      console.log(`[Betclic Odds Monitor] Loaded ${this.trackedBets.size} tracked bets`);
    }
  }

  async saveTrackedBets() {
    const betsObj = Object.fromEntries(this.trackedBets);
    await chrome.storage.local.set({ trackedBets: betsObj });
  }
}

// Handle notification clicks
chrome.notifications.onClicked.addListener(async (notificationId) => {
  const result = await chrome.storage.local.get(`notification_${notificationId}`);
  const url = result[`notification_${notificationId}`];

  if (url) {
    chrome.tabs.create({ url: url });
  }
});

chrome.notifications.onButtonClicked.addListener(async (notificationId, buttonIndex) => {
  if (buttonIndex === 0) {
    const result = await chrome.storage.local.get(`notification_${notificationId}`);
    const url = result[`notification_${notificationId}`];

    if (url) {
      chrome.tabs.create({ url: url });
    }
  }
});

// Initialize monitor
const monitor = new OddsMonitor();
