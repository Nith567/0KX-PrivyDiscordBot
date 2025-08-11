# 📊 OKX DEX Discord Bot with Wallet Integration

Welcome to the OKX DEX Discord Bot repository! This bot allows you to interact with OKX DEX APIs and manage your crypto wallet directly from your Discord server. Each Discord user gets their own encrypted wallet that's securely stored and linked to their Discord ID.

## ✨ What This Bot Offers

This comprehensive Discord bot provides a complete DeFi experience with:

- **📈 Real-time Price Data** - Get live prices for any trading pairs from OKX
- **🔍 Liquidity Sources** - View all available DEX liquidity sources on Base chain
- **🪙 Token Discovery** - Search and explore supported tokens with detailed information
- **🔄 DEX Swaps** - Get swap quotes and execute trades directly from Discord
- **👛 Privy Wallet Integration** - Create secure, non-custodial wallets using advanced MPC technology (automatically linked to your Discord ID)
- **🐋 Whale Roles** - Automatic role assignment based on wallet balance
- **🔒 Enhanced Security** - Private keys sent via DM only, never exposed in public channels
- **⚡ Base Chain Optimized** - Low fees and fast transactions on Base Layer 2
- **🎯 Auto-Detection** - All commands automatically find your wallet using your Discord username

## � Gallery

See the bot in action! Here are some screenshots showcasing the key features:

<div align="center">

### 📊 Price Bot in Action
![Price Bot](gallery/price-okx-bot.png)
*Real-time price data and market information directly in Discord*

### 🔄 Swap & Transaction Management
![Swap Transaction](gallery/swap-access-bot-transaction.png)
*DEX swap quotes and transaction execution on Base chain*

### 🔐 Secure Private Key Export
![Private Key Export](gallery/okx-reveal-pk.png)
*Private keys securely sent via DM for enhanced security*

</div>

## �🚀 Features

### OKX DEX Integration
- **Price Command** (`/price`) - Get current price data for any trading pair on OKX
- **Swap Command** (`/swap`) - Get DEX swap quotes between any two tokens
- **Gas Command** (`/gas`) - Check current gas prices for different blockchains
- **Market Command** (`/market`) - View top trading pairs and market overview

### Wallet Management (Base Chain Only)

> **📋 Note:** Privy's server wallet architecture creates separate wallet instances for different chains. To ensure optimal user experience and avoid confusion, we've configured the swap execution feature to work exclusively on Base chain.

- **Create Privy Wallet** (`/privywallet create`) - Generate a non-custodial wallet using Privy's MPC technology (Base chain only)
- **Check Wallet Info** (`/privywallet info`) - View your wallet details and funding status
- **Secure Private Key Export** - Private keys are sent via DM for security (never exposed in public chat)
- **Enhanced Swap Quotes** (`/swap`) - Get DEX swap quotes with token symbol resolution
- **Liquidity Sources** (`/liquidity`) - View supported DEX liquidity sources
- **Token Search** (`/tokens`) - Search and list supported tokens by symbol or name
- **Whale Roles** (`/whale-role`) - Automatic role assignment based on ETH balance (0.1+ ETH)

## 🔐 Security & Wallet Configuration

### Base Chain Only Configuration
This bot is specifically configured for **Base chain (Chain ID: 8453)** operations only. Privy's server wallet architecture requires separate wallet instances for different chains, so we've optimized for Base chain to provide:
- **Lower Transaction Fees** - Base offers significantly cheaper transactions than Ethereum mainnet
- **Faster Confirmations** - Layer 2 solution with quicker block times
- **Optimal DEX Integration** - Comprehensive support for Base-native DEX protocols

### Privy Wallets (Base Chain)
- **Non-Custodial**: You control your funds completely
- **MPC Technology**: Multi-Party Computation secures your keys
- **Base Chain Optimized**: Configured specifically for Base chain operations
- **API Integration**: We use Privy API to create/manage wallets, but you own the funds
- **Manual Funding Required**: You must transfer ETH, USDC, or other tokens to your Base wallet address

### Enhanced Security Features
- **Private Key Protection**: Private keys are **never exposed in public Discord channels**
- **Secure DM Export**: If you need to export your private key, the bot will send it via **Direct Message only**
- **Encrypted Storage**: All wallet data is encrypted using AES encryption
- **Discord ID Mapping**: Each wallet is securely linked to a Discord user ID - **no need to remember wallet IDs!**
- **Auto-Detection**: All commands automatically detect your wallet using your Discord username
- **Role-Based Access**: Automatic whale role assignment for users with 0.1+ ETH

## 👾 Add Bot to Your Server

**🚀 Ready to use! Add this bot to your Discord server:**

[**📥 Invite Bot to Your Server**](https://discord.com/oauth2/authorize?client_id=1401872776943636573&permissions=2048&scope=bot%20applications.commands)

> Click the link above to add the OKX DEX Discord Bot to your server. The bot is deployed and ready to use with full MongoDB integration!

## 📦 On-premise installation

If you want to install the bot on your own server, you can follow these steps:

1. Clone the repository

```bash
git clone https://github.com/ajaybutti/discord-bot-okx.git
```

2. Install the dependencies

```bash
yarn install
```

3. Create a `.env` file with the following content:

```bash
CLIENT_TOKEN="" # Your Discord bot token
APPLICATION_ID="" # Your Discord application ID
# OKX DEX API credentials
OKX_API_KEY=""
OKX_SECRET_KEY=""
OKX_PASSPHRASE=""
# Privy API credentials (for non-custodial wallets)
PRIVY_APP_ID=""
PRIVY_APP_SECRET=""
# Base chain RPC (Alchemy recommended for better performance)
BASE_RPC_URL="https://base-mainnet.g.alchemy.com/v2/YOUR_API_KEY"
# MongoDB connection (for production deployment)
MONGODB_URI="mongodb+srv://username:password@cluster0.wptvipi.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"
# Legacy wallet encryption key (for custodial wallets)
WALLET_ENCRYPTION_KEY="your-super-secure-encryption-key" 
```

4. Build and start the bot

```bash
yarn install
yarn build
pm2 start dist/index.js
```

We suggest using [pm2](https://pm2.keymetrics.io/) to manage the bot process. Otherwise you can simply start it using node.

## 💡 Usage Examples

### Base Chain Wallet Commands

#### Create Base Chain Wallet
```
/privywallet create
```
Generate a new non-custodial wallet using Privy's MPC technology, specifically configured for Base chain. **Your wallet is automatically linked to your Discord ID** - no need to remember wallet IDs or usernames! The bot will automatically associate your wallet with your Discord account, making it seamless to use across all commands.

> **💡 Why Privy Wallets?** Privy wallets use advanced Multi-Party Computation (MPC) technology, making them more secure than traditional wallets. You maintain full control of your funds while benefiting from enterprise-grade security. No private keys are stored locally, and the wallet is truly non-custodial - meaning only you have access to your funds.

**You must fund this address with Base ETH before using DEX features.**

#### Check Wallet Info
```
/privywallet info
```
View your Base chain wallet address, creation date, and funding instructions.

#### Whale Role Management
```
/whale-role check
/whale-role setup    (Admin only)
/whale-role update   (Admin only)
```
Check your whale status or manage whale roles for users with 0.1+ ETH balance.

#### **IMPORTANT: Funding Your Base Wallet**
After creating a Privy wallet, you must:
1. Copy your wallet address from the bot response
2. **Bridge ETH to Base chain** or transfer Base ETH, USDC, DEGEN, or other Base tokens to this address
3. Use a bridge like [Base Bridge](https://bridge.base.org/) to move funds from Ethereum to Base
4. Wait for confirmation on the Base blockchain
5. Now you can use DEX features like `/swap` for quotes

### Security Note
🔒 **Private Key Export**: If you need to export your private key, the bot will send it via **Direct Message only** to protect your security. Private keys are never displayed in public channels.

### Base Chain DEX Commands

#### Enhanced Swap Command (Base Chain)
```
/swap from:USDC to:ETH amount:100 slippage:0.5
```
Get a swap quote with user-friendly token symbols on Base chain. Supports both symbols (USDC, ETH, DEGEN) and contract addresses.

#### Token Search (Base Chain)
```
/tokens search query:DEGEN
```
Search for tokens by symbol or name on Base chain. Shows contract addresses, decimals, and logos.

#### Liquidity Sources (Base Chain)
```
/liquidity
```
View all supported DEX liquidity sources (Uniswap V3, SushiSwap, etc.) on Base chain.

### Legacy Commands

#### Price Command
```
/price symbol:BTC-USDT
```
Get the current price, 24h change, volume, and other trading data.

#### Gas Command
```
/gas chain:1
```
Check current gas prices on Ethereum (chain ID 1).

#### Market Command
```
/market
```
View the top 10 trading pairs with their prices and 24h changes.

## 🔧 Supported Chain

- **Base** (Chain ID: 8453) - Primary and only supported chain for optimal user experience
  - Lower transaction fees compared to Ethereum mainnet
  - Faster confirmations with Layer 2 technology
  - Comprehensive DEX integration (Uniswap V3, SushiSwap, etc.)
  - Popular tokens: ETH, USDC, DEGEN, and many more

> **Note**: This bot is specifically optimized for Base chain only. Privy's server wallet architecture requires separate configurations for different chains, so we've focused on Base for the best user experience and lowest fees.

## 🛠️ Development

To run the bot in development mode:

```bash
npm run build
node dist/index.js
```
