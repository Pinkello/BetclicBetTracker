// Content script that runs on Betclic pages to extract betting data

class BetclicOddsExtractor {
  constructor() {
    this.currentBets = new Map();
    this.observer = null;
    this.init();
  }

  init() {
    console.log('[Betclic Odds Monitor] Content script loaded');

    // Extract initial bets
    this.extractBets();

    // Set up DOM observer for live updates
    this.setupObserver();

    // Listen for requests from popup and background
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'getBets') {
        sendResponse({ bets: Array.from(this.currentBets.values()) });
      } else if (request.action === 'playSound') {
        this.playNotificationSound();
        sendResponse({ success: true });
      }
      return true;
    });

    // Send updates every 2 seconds
    setInterval(() => this.extractBets(), 2000);
  }

  extractBets() {
    const bets = [];

    // Try to find betting markets - we'll need to inspect the actual page structure
    // This is a generic approach that looks for common betting UI patterns

    // Method 1: Look for odds buttons/elements (common pattern)
    const oddsElements = document.querySelectorAll('[class*="odd"], [class*="cote"], [class*="rate"], button[class*="bet"]');

    oddsElements.forEach((element, index) => {
      const oddsText = element.textContent.trim();
      const oddsValue = parseFloat(oddsText.replace(',', '.'));

      if (!isNaN(oddsValue) && oddsValue > 1) {
        // Try to find the bet name/label
        let betName = this.findBetName(element);

        // Check if bet is disabled
        const isDisabled = element.hasAttribute('disabled') ||
                          element.classList.contains('disabled') ||
                          element.closest('[disabled]') !== null;

        const betId = this.generateBetId(betName, element);

        const betData = {
          id: betId,
          name: betName,
          odds: oddsValue,
          isAvailable: !isDisabled,
          timestamp: Date.now(),
          url: window.location.href
        };

        bets.push(betData);

        // Check if odds changed
        const previousBet = this.currentBets.get(betId);
        if (previousBet) {
          if (previousBet.odds !== betData.odds || previousBet.isAvailable !== betData.isAvailable) {
            // Odds changed - notify background
            this.notifyChange(betData, previousBet);
          }
        }

        this.currentBets.set(betId, betData);
      }
    });

    return bets;
  }

  findBetName(oddsElement) {
    // Try to find descriptive text near the odds
    let name = '';

    // Look for parent containers that might have labels
    let parent = oddsElement.closest('[class*="market"], [class*="bet"], [class*="selection"]');

    if (parent) {
      // Find text nodes or labeled elements
      const labels = parent.querySelectorAll('[class*="label"], [class*="name"], [class*="team"]');
      if (labels.length > 0) {
        name = Array.from(labels).map(l => l.textContent.trim()).join(' - ');
      } else {
        name = parent.textContent.replace(/[0-9.,]+/g, '').trim().substring(0, 100);
      }
    }

    if (!name) {
      // Fallback: use aria-label or title
      name = oddsElement.getAttribute('aria-label') ||
             oddsElement.getAttribute('title') ||
             oddsElement.textContent.trim();
    }

    return name || 'Unknown Bet';
  }

  generateBetId(name, element) {
    // Create a stable ID based on position and name
    const rect = element.getBoundingClientRect();
    return `bet_${name}_${Math.round(rect.top)}_${Math.round(rect.left)}`.replace(/\s+/g, '_');
  }

  notifyChange(newBet, oldBet) {
    chrome.runtime.sendMessage({
      action: 'oddsChanged',
      bet: newBet,
      previousBet: oldBet
    });
  }

  playNotificationSound() {
    // Play a notification beep sound
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800; // Frequency in Hz
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  }

  setupObserver() {
    // Watch for DOM changes (new odds appearing)
    this.observer = new MutationObserver((mutations) => {
      // Debounce extraction
      clearTimeout(this.extractTimeout);
      this.extractTimeout = setTimeout(() => this.extractBets(), 500);
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'disabled']
    });
  }
}

// Initialize when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new BetclicOddsExtractor();
  });
} else {
  new BetclicOddsExtractor();
}
