# 🚀 Discord Bot Setup Guide

## Step-by-Step Instructions to Add Your Bot to Discord

### 1. Create Discord Application & Bot

1. **Visit Discord Developer Portal**
   ```
   https://discord.com/developers/applications
   ```

2. **Create New Application**
   - Click "New Application"
   - Name: "OKX DEX Bot" (or any name you prefer)
   - Click "Create"

3. **Create Bot**
   - Go to "Bot" section in left sidebar
   - Click "Add Bot" → "Yes, do it!"

4. **Copy Important IDs**
   - **Bot Token**: In Bot section, click "Copy" under Token
   - **Application ID**: In General Information section, copy the Application ID

### 2. Configure Your .env File

Replace these values in your `.env` file:

```env
CLIENT_TOKEN=paste_your_bot_token_here
APPLICATION_ID=paste_your_application_id_here
```

### 3. Set Bot Permissions

1. **Go to OAuth2 → URL Generator**
2. **Select Scopes:**
   - ✅ `bot`
   - ✅ `applications.commands`

3. **Select Bot Permissions:**
   - ✅ Send Messages
   - ✅ Use Slash Commands  
   - ✅ Embed Links
   - ✅ Read Message History
   - ✅ Add Reactions

4. **Copy the Generated URL** - This is your bot invite link!

### 4. Invite Your Bot to a Server

1. **Paste the invite URL** in your browser
2. **Select a Discord server** you own or have permission to add bots
3. **Click "Authorize"**
4. **Complete the captcha**

### 5. Run Your Bot

```bash
# Make sure dependencies are installed
npm install

# Build the project
npm run build

# Start the bot
node dist/index.js
```

### 6. Test Your Bot

Once running, try these commands in your Discord server:

```
/price symbol:BTC-USDT
/wallet create
/market
/gas chain:1
```

## 🔧 Troubleshooting

### Bot Not Responding?
1. Check if bot is online (should show as online in server member list)
2. Verify `.env` file has correct `CLIENT_TOKEN` and `APPLICATION_ID`
3. Make sure bot has proper permissions in the channel

### Commands Not Showing?
1. Bot needs "Use Slash Commands" permission
2. Wait a few minutes for Discord to sync commands
3. Try restarting the bot

### Permission Issues?
1. Bot needs "Send Messages" and "Embed Links" permissions
2. Check channel-specific permissions
3. Verify bot role is above other roles if needed

## 🎯 Example Bot Invite URL Format

Your invite URL will look like this:
```
https://discord.com/api/oauth2/authorize?client_id=YOUR_APPLICATION_ID&permissions=277025523712&scope=bot%20applications.commands
```

Replace `YOUR_APPLICATION_ID` with your actual Application ID from the Discord Developer Portal.

## 🔐 Security Notes

- **Never share your bot token publicly**
- **Keep your `.env` file private**
- **Don't commit tokens to version control**
- **Regenerate tokens if accidentally exposed**
