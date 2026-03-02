# Betclic Odds Monitor

A Brave/Chrome browser extension that monitors betting odds changes on Betclic.pl and sends notifications when your conditions are met.

## Features

- 🎯 **Smart Tracking**: Monitor specific bets with custom conditions
- 🔔 **Real-time Notifications**: Get browser notifications + sound alerts
- 📊 **Background Monitoring**: Tracks odds even when you're on other tabs
- 🎪 **Flexible Alerts**:
  - Notify when odds reach a specific value (e.g., 2.50)
  - Notify when a disabled bet becomes available
  - Set direction: reaches, above, or below threshold

## Installation

### 1. Download Extension Files

Clone or download this repository to your local machine.

### 2. Load Extension in Brave

1. Open Brave browser
2. Navigate to `brave://extensions/`
3. Enable **Developer mode** (toggle in top right)
4. Click **Load unpacked**
5. Select the `Betclic ext` folder
6. The extension should now appear in your extensions list

### 3. Pin Extension (Optional)

Click the puzzle icon in the toolbar and pin "Betclic Odds Monitor" for easy access.

## Usage

### Step 1: Open a Betclic Match Page

Navigate to any betting page on Betclic.pl, for example:
- Counter-Strike matches
- Football games
- Any live or upcoming event

### Step 2: Open Extension Popup

Click the extension icon in your browser toolbar.

### Step 3: Select a Bet to Track

1. The popup will show all **Available Bets** on the current page
2. Click on any bet you want to monitor
3. A modal will appear to set your alert conditions

### Step 4: Configure Alert Conditions

Choose one or both options:

#### Option 1: Notify When Available
- Check "Notify when bet becomes available"
- You'll get an alert when a disabled bet opens

#### Option 2: Notify When Odds Reach Target
- Check "Notify when odds reach"
- Enter your target odds (e.g., 2.50)
- Select direction:
  - **Reaches**: Alert when odds cross the threshold (either direction)
  - **Goes above**: Alert only when odds increase above target
  - **Drops below**: Alert only when odds decrease below target

### Step 5: Start Tracking

Click **Start Tracking** and the extension will monitor your bet in the background.

### Managing Tracked Bets

- View all tracked bets in the **Tracked Bets** section
- Click **Stop Tracking** to remove a bet from monitoring
- Current odds are displayed and updated in real-time

## How It Works

1. **Content Script**: Extracts betting data from Betclic pages
2. **Background Service Worker**: Monitors odds changes every 2 seconds
3. **Notification System**: Triggers alerts when conditions are met
4. **Audio Alert**: Plays a beep sound along with browser notification

## Notifications

When your conditions are met, you'll receive:

- 🔔 **Browser notification** with bet details
- 🔊 **Sound alert** (beep)
- 📱 **Action button** to open Betclic directly

## Permissions Explained

- **Storage**: Save your tracked bets and preferences
- **Notifications**: Send alerts when conditions are met
- **Alarms**: Periodic background checks for odds updates
- **Host permissions (betclic.pl)**: Access betting data from Betclic pages

## Troubleshooting

### Extension Not Loading Bets

- Make sure you're on a Betclic.pl betting page
- Refresh the page and wait for it to fully load
- Open browser console (F12) and check for errors

### Notifications Not Working

- Check that browser notifications are enabled for Brave
- Make sure "Do Not Disturb" mode is off
- Grant notification permissions when prompted

### Background Monitoring Not Working

- Keep at least one Betclic tab open for monitoring to work
- The extension checks odds every 6 seconds when tabs are open

## Development

### Project Structure

```
Betclic ext/
├── manifest.json          # Extension configuration
├── content.js             # Extracts bet data from pages
├── background.js          # Monitors odds and sends notifications
├── popup.html             # Extension popup UI
├── popup.js               # Popup logic
├── styles.css             # Popup styling
├── generate_icons.py      # Icon generation script
└── icons/                 # Extension icons
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

### Key Technologies

- **Manifest V3**: Latest Chrome extension API
- **Service Workers**: Background processing
- **Chrome Storage API**: Persistent data
- **Chrome Notifications API**: Browser alerts
- **Web Audio API**: Sound notifications

## Privacy

This extension:
- ✅ Works entirely locally in your browser
- ✅ Does NOT send data to external servers
- ✅ Only accesses Betclic.pl pages
- ✅ Stores data locally on your device

## License

MIT License - Feel free to modify and use as needed

## Contributing

Found a bug or have a feature request? Feel free to open an issue or submit a pull request!

## Disclaimer

This extension is for personal use only. Always gamble responsibly and within your means. This tool is not affiliated with or endorsed by Betclic.
