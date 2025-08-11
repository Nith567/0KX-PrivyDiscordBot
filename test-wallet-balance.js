import * as dotenv from 'dotenv';
import { privyWalletManager } from './dist/privy-wallet-manager.js';
import { baseDexManager } from './dist/okx-dex-manager.js';

// Load environment variables
dotenv.config();

// Your Base wallet details
const BASE_WALLET = {
  address: '0x133B5eEF026E807ee8Af03Dc5480c534A8e0CBa3',
  walletId: 'g9d8wzt6chbpy0bt47flpft1',
  chainId: '8453' // Base chain
};

async function checkWalletBalances() {
  console.log('🔍 WALLET BALANCE CHECK\n');
  console.log('=' .repeat(50));
  console.log('💳 Wallet Address:', BASE_WALLET.address);
  console.log('🔗 BaseScan:', `https://basescan.org/address/${BASE_WALLET.address}`);
  console.log('');

  try {
    // Check if we can get supported tokens
    console.log('1️⃣ Getting supported tokens...');
    const tokens = await baseDexManager.getSupportedTokens();
    console.log(`✅ Found ${tokens.length} supported tokens on Base`);

    // Find USDC
    const usdcToken = tokens.find(t => t.symbol.toLowerCase() === 'usdc');
    const degenToken = tokens.find(t => t.symbol.toLowerCase() === 'degen');
    
    if (usdcToken) {
      console.log(`✅ USDC: ${usdcToken.contractAddress}`);
    } else {
      console.log('❌ USDC not found');
    }
    
    if (degenToken) {
      console.log(`✅ DEGEN: ${degenToken.contractAddress}`);
    } else {
      console.log('❌ DEGEN not found');
    }
    
    console.log('');

    // Try a very small swap quote to test
    console.log('2️⃣ Testing small swap quote (0.01 USDC → DEGEN)...');
    
    try {
      const testQuote = await baseDexManager.getSwapQuote(
        'USDC',
        'DEGEN', 
        '0.01', // Very small amount
        BASE_WALLET.address,
        '1.0' // 1% slippage
      );
      
      if (testQuote) {
        console.log('✅ Small quote successful!');
        console.log(`📊 0.01 USDC → ${baseDexManager.formatTokenAmount(testQuote.toTokenAmount, 18)} DEGEN`);
        console.log(`⛽ Gas Estimate: ${testQuote.estimateGas}`);
        console.log(`🏦 Router: ${testQuote.routerAddress}`);
      } else {
        console.log('❌ Could not get small quote');
      }
    } catch (quoteError) {
      console.log('❌ Quote failed:', quoteError.message);
    }

    console.log('');

    // Check wallet verification
    console.log('3️⃣ Verifying wallet access...');
    const wallet = await privyWalletManager.getWallet(BASE_WALLET.walletId);
    
    if (wallet) {
      console.log('✅ Wallet accessible');
      console.log(`📍 Address: ${wallet.address}`);
    } else {
      console.log('❌ Cannot access wallet');
    }

    console.log('');
    console.log('🎯 RECOMMENDATIONS:');
    console.log('=' .repeat(30));
    
    if (!usdcToken) {
      console.log('❌ USDC not available on Base - check token list');
    } else if (!degenToken) {
      console.log('❌ DEGEN not available on Base - check token availability');
    } else {
      console.log('✅ Both tokens available');
      console.log('💡 Check if wallet has USDC balance on BaseScan');
      console.log('💡 Try approval transaction first before swap');
      console.log('💡 Start with very small amounts (0.01 USDC)');
    }

  } catch (error) {
    console.error('❌ Balance check failed:', error.message);
  }
}

checkWalletBalances().catch(console.error);
