// Popup script for managing bet tracking

class PopupController {
  constructor() {
    this.availableBets = [];
    this.trackedBets = [];
    this.selectedBet = null;
    this.init();
  }

  async init() {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab.url || !tab.url.includes('betclic.pl')) {
      this.showError('Please open a Betclic page to use this extension');
      return;
    }

    // Load available bets from current page
    await this.loadAvailableBets(tab.id);

    // Load tracked bets
    await this.loadTrackedBets();

    // Set up event listeners
    this.setupEventListeners();

    // Refresh every 3 seconds
    setInterval(() => {
      this.loadAvailableBets(tab.id);
      this.loadTrackedBets();
    }, 3000);
  }

  async loadAvailableBets(tabId) {
    try {
      const response = await chrome.tabs.sendMessage(tabId, { action: 'getBets' });

      if (response && response.bets) {
        this.availableBets = response.bets;
        this.renderAvailableBets();
        this.hideStatus();
      }
    } catch (error) {
      console.error('Failed to load bets:', error);
      this.showError('Failed to extract bets. Make sure the page is fully loaded.');
    }
  }

  async loadTrackedBets() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getTrackedBets' });

      if (response && response.trackedBets) {
        this.trackedBets = response.trackedBets;
        this.renderTrackedBets();
      }
    } catch (error) {
      console.error('Failed to load tracked bets:', error);
    }
  }

  renderAvailableBets() {
    const container = document.getElementById('available-bets');

    if (this.availableBets.length === 0) {
      container.innerHTML = '<div class="empty-message">No bets found on this page</div>';
      return;
    }

    // Filter out already tracked bets
    const trackedIds = new Set(this.trackedBets.map(b => b.id));
    const untracked = this.availableBets.filter(b => !trackedIds.has(b.id));

    if (untracked.length === 0) {
      container.innerHTML = '<div class="empty-message">All bets are already tracked</div>';
      return;
    }

    container.innerHTML = untracked.map(bet => `
      <div class="bet-item ${bet.isAvailable ? '' : 'disabled'}" data-bet-id="${bet.id}">
        <div class="bet-name">${this.escapeHtml(bet.name)}</div>
        <div class="bet-odds">${bet.odds}</div>
        <div class="bet-status">${bet.isAvailable ? '✅ Available' : '🔒 Disabled'}</div>
      </div>
    `).join('');

    // Add click listeners
    container.querySelectorAll('.bet-item').forEach(item => {
      item.addEventListener('click', () => {
        const betId = item.dataset.betId;
        const bet = this.availableBets.find(b => b.id === betId);
        if (bet) {
          this.showConditionModal(bet);
        }
      });
    });
  }

  renderTrackedBets() {
    const container = document.getElementById('tracked-bets');
    const noTracked = document.getElementById('no-tracked');

    if (this.trackedBets.length === 0) {
      container.innerHTML = '';
      noTracked.style.display = 'block';
      return;
    }

    noTracked.style.display = 'none';

    container.innerHTML = this.trackedBets.map(bet => {
      const conditions = [];

      if (bet.conditions.notifyWhenAvailable) {
        conditions.push('🔔 Notify when available');
      }

      if (bet.conditions.targetOdds) {
        const direction = bet.conditions.direction || 'reaches';
        conditions.push(`🎯 Target odds: ${direction} ${bet.conditions.targetOdds}`);
      }

      return `
        <div class="bet-item tracked" data-bet-id="${bet.id}">
          <div class="bet-name">${this.escapeHtml(bet.name)}</div>
          <div class="bet-odds">Current: ${bet.odds}</div>
          <div class="bet-conditions">${conditions.join(' • ')}</div>
          <button class="btn-untrack" data-bet-id="${bet.id}">Stop Tracking</button>
        </div>
      `;
    }).join('');

    // Add untrack listeners
    container.querySelectorAll('.btn-untrack').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const betId = btn.dataset.betId;
        this.untrackBet(betId);
      });
    });
  }

  showConditionModal(bet) {
    this.selectedBet = bet;

    const modal = document.getElementById('condition-modal');
    const betNameDisplay = document.getElementById('selected-bet-name');

    betNameDisplay.textContent = `${bet.name} (${bet.odds})`;
    modal.style.display = 'flex';
  }

  hideConditionModal() {
    const modal = document.getElementById('condition-modal');
    modal.style.display = 'none';
    this.selectedBet = null;

    // Reset form
    document.getElementById('notify-available').checked = false;
    document.getElementById('notify-odds').checked = false;
    document.getElementById('target-odds').value = '';
    document.getElementById('odds-direction').value = 'reaches';
  }

  setupEventListeners() {
    document.getElementById('save-tracking').addEventListener('click', () => {
      this.saveTracking();
    });

    document.getElementById('cancel-tracking').addEventListener('click', () => {
      this.hideConditionModal();
    });

    // Enable/disable target odds input based on checkbox
    document.getElementById('notify-odds').addEventListener('change', (e) => {
      document.getElementById('target-odds').disabled = !e.target.checked;
      document.getElementById('odds-direction').disabled = !e.target.checked;
    });
  }

  async saveTracking() {
    if (!this.selectedBet) return;

    const notifyAvailable = document.getElementById('notify-available').checked;
    const notifyOdds = document.getElementById('notify-odds').checked;
    const targetOdds = document.getElementById('target-odds').value;
    const direction = document.getElementById('odds-direction').value;

    if (!notifyAvailable && !notifyOdds) {
      this.showError('Please select at least one condition');
      return;
    }

    if (notifyOdds && !targetOdds) {
      this.showError('Please enter target odds');
      return;
    }

    const conditions = {
      notifyWhenAvailable: notifyAvailable,
      targetOdds: notifyOdds ? parseFloat(targetOdds) : null,
      direction: notifyOdds ? direction : null
    };

    try {
      await chrome.runtime.sendMessage({
        action: 'trackBet',
        bet: this.selectedBet,
        conditions: conditions
      });

      this.showSuccess('Bet tracking started!');
      this.hideConditionModal();

      // Refresh lists
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await this.loadAvailableBets(tab.id);
      await this.loadTrackedBets();
    } catch (error) {
      this.showError('Failed to start tracking');
      console.error(error);
    }
  }

  async untrackBet(betId) {
    try {
      await chrome.runtime.sendMessage({
        action: 'untrackBet',
        betId: betId
      });

      this.showSuccess('Stopped tracking bet');

      // Refresh lists
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await this.loadAvailableBets(tab.id);
      await this.loadTrackedBets();
    } catch (error) {
      this.showError('Failed to stop tracking');
      console.error(error);
    }
  }

  showError(message) {
    const status = document.getElementById('status');
    status.textContent = message;
    status.className = 'status-message error';
    status.style.display = 'block';
  }

  showSuccess(message) {
    const status = document.getElementById('status');
    status.textContent = message;
    status.className = 'status-message success';
    status.style.display = 'block';

    setTimeout(() => this.hideStatus(), 3000);
  }

  hideStatus() {
    const status = document.getElementById('status');
    status.style.display = 'none';
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});
