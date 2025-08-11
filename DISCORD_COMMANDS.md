# 🤖 Discord Bot Commands

## Available Commands

### `/swap`
Execute token swaps on Base chain using OKX DEX aggregator.

**Format:** `/swap [amount] [from_token] to [to_token]`

**Examples:**
- `/swap 24 degen to usdc` - Swap 24 DEGEN to USDC
- `/swap 0.1 eth to degen` - Swap 0.1 ETH to DEGEN  
- `/swap 100 usdc to degen` - Swap 100 USDC to DEGEN
- `/swap 5 degen to eth` - Swap 5 DEGEN to ETH

**Required:**
- `swap`: Natural language swap format
- `wallet`: Your Privy wallet ID (get from `/privy-wallet`)

**Optional:**
- `slippage`: Slippage tolerance (default: 0.5%)

### `/supported-tokens`
View all tokens supported by OKX DEX on Base chain.

**Examples:**
- `/supported-tokens` - Show all available tokens
- `/supported-tokens search:degen` - Search for DEGEN-related tokens

### `/liquidity-sources`
View all DEX liquidity sources that OKX aggregates from on Base chain.

**What it shows:**
- List of all integrated DEXs
- How OKX finds the best rates
- Usage examples

## Other Commands

- `/privy-wallet` - Manage your Privy wallet
- `/price` - Get token prices
- `/gas` - Check gas prices
- `/market` - Market data
- `/wallet` - Wallet operations

## 🚀 Getting Started

1. **Get your wallet:** `/privy-wallet`
2. **Check supported tokens:** `/supported-tokens`
3. **Start swapping:** `/swap 24 degen to usdc`

## 💡 Tips

- **No ETH needed as intermediate:** Direct swaps work perfectly (DEGEN ↔ USDC)
- **Best rates:** OKX automatically finds the best route across multiple DEXs
- **Base chain only:** Currently supports Base chain (more chains coming soon)
- **Approval + Swap:** Bot handles both approval and swap transactions automatically

## 🔐 Security

- Your private keys stay with Privy (never shared with the bot)
- Bot only initiates transactions - you control the wallet
- All transactions are on-chain and verifiable

## ✨ Features

- **Natural language:** Just type "24 degen to usdc"
- **Auto-approval:** Handles ERC20 approvals automatically  
- **Best rates:** Aggregates multiple DEXs for optimal pricing
- **Real-time:** Live quotes and instant execution
- **Secure:** Non-custodial through Privy integration
