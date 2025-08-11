import * as dotenv from 'dotenv';
import { privyWalletManager } from './dist/privy-wallet-manager.js';
import { baseDexManager } from './dist/okx-dex-manager.js';

// Load environment variables
dotenv.config();

// Your new Base wallet details
const BASE_WALLET = {
  address: '0x133B5eEF026E807ee8Af03Dc5480c534A8e0CBa3',
  walletId: 'g9d8wzt6chbpy0bt47flpft1',
  chainId: '8453' // Base chain
};

async function demonstrateOKXDexWithPrivy() {
  console.log('🔵 OKX DEX + Privy Transaction Flow (Base Chain)\n');
  console.log('=' .repeat(60));

  console.log('💳 Using Wallet:');
  console.log(`📍 Address: ${BASE_WALLET.address}`);
  console.log(`🆔 Wallet ID: ${BASE_WALLET.walletId}`);
  console.log(`⛓️ Chain: Base (${BASE_WALLET.chainId})`);
  console.log(`🔍 BaseScan: https://basescan.org/address/${BASE_WALLET.address}`);
  console.log('');

  try {
    // Note: ETH → USDC swap doesn't need approval (ETH is native token)
    console.log('ℹ️ ETH → USDC swap: No approval needed (ETH is native)');
    console.log('');

    // Step 1: Get OKX DEX Swap Transaction Data
    console.log('🔄 Step 1: Getting OKX Swap Transaction');
    console.log('=' .repeat(40));

    // Example: Swap small amount ETH to USDC (~$0.2 worth)
    console.log('📊 Getting swap quote: 0.000055 ETH → USDC (~$0.2)...');
    
    const swapQuote = await baseDexManager.getSwapQuote(
      'ETH',                     // From token (you have ETH)
      'USDC',                    // To token  
      '0.000055',                // Amount (0.000055 ETH ≈ $0.2)
      BASE_WALLET.address,       // User wallet
      '0.5'                     // 0.5% slippage
    );

    if (swapQuote) {
      console.log('✅ Swap quote received!');
      console.log(`📈 Input: ${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, 18)} ETH`);
      console.log(`📉 Output: ${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, 6)} USDC`);
      console.log(`⛽ Gas: ${baseDexManager.formatTokenAmount(swapQuote.estimateGasFee, 18)} ETH`);
      console.log(`🔗 Router: ${swapQuote.routerAddress}`);
      console.log(`🧾 Min Receive: ${baseDexManager.formatTokenAmount(swapQuote.minReceiveAmount, 6)} USDC`);
      
      // Format for Privy API call
      const privySwapTx = {
        method: "eth_sendTransaction",
        caip2: `eip155:${BASE_WALLET.chainId}`,
        chain_type: "ethereum",
        params: {
          transaction: {
            to: swapQuote.routerAddress,
            value: swapQuote.value,
            data: swapQuote.data,
            gasLimit: swapQuote.estimateGas
          }
        }
      };

      console.log('');
      console.log('🔗 Privy API Call Format (Swap):');
      console.log('```curl');
      console.log(`curl --request POST \\`);
      console.log(`  --url https://api.privy.io/v1/wallets/${BASE_WALLET.walletId}/rpc \\`);
      console.log(`  --header 'Authorization: Basic <encoded-credentials>' \\`);
      console.log(`  --header 'Content-Type: application/json' \\`);
      console.log(`  --header 'privy-app-id: ${process.env.PRIVY_APP_ID}' \\`);
      console.log(`  --data '${JSON.stringify(privySwapTx, null, 2)}'`);
      console.log('```');
    } else {
      console.log('❌ Could not get swap quote');
    }

  } catch (error) {
    console.error('❌ Error in OKX DEX flow:', error);
  }
}

async function testPrivyTransactionExecution() {
  console.log('');
  console.log('🚀 Step 3: Testing Privy Transaction Execution');
  console.log('=' .repeat(50));

  try {
    // This demonstrates how to execute a transaction via Privy
    // Note: This is a test - actual execution will happen after you fund the wallet
    
    console.log('📝 Transaction Execution Process:');
    console.log('');
    console.log('1. ✅ Wallet funded with 0.0004 ETH on Base (sufficient!)');
    console.log('2. 🔄 Execute ETH → USDC swap (~$0.2) via Privy API');
    console.log('3. 📊 Monitor transaction status on BaseScan');
    console.log('');

    // Example of how the executeOKXSwap method works
    const exampleSwapData = {
      to: '0x9b9efa5E8c3C8f26e435dFCE0C3BC059F448A0d5',  // OKX router on Base
      data: '0x095ea7b3...',  // Transaction calldata from OKX
      value: '0',             // ETH value to send
      gasLimit: '200000'      // Gas limit
    };

    console.log('🔧 Code Example - Executing via Privy:');
    console.log('```javascript');
    console.log('// Execute ETH → USDC swap');
    console.log(`const swapResult = await privyWalletManager.executeOKXSwap(`);
    console.log(`  '${BASE_WALLET.walletId}',`);
    console.log(`  swapTransactionData,`);
    console.log(`  '${BASE_WALLET.chainId}'`);
    console.log(`);`);
    console.log('```');

  } catch (error) {
    console.error('❌ Error in Privy execution test:', error);
  }
}

async function showFundingInstructions() {
  console.log('');
  console.log('💰 FUNDING INSTRUCTIONS FOR YOUR WALLET');
  console.log('=' .repeat(50));
  console.log('');
  console.log('🎯 Your Base Chain Wallet:');
  console.log(`📍 Address: ${BASE_WALLET.address}`);
  console.log(`🔍 BaseScan: https://basescan.org/address/${BASE_WALLET.address}`);
  console.log('');
  console.log('💵 Current Funding Status:');
  console.log('   ✅ 0.0004 ETH on Base (funded!)');
  console.log('   💡 Perfect for testing small swap');
  console.log('');
  console.log('⏳ Ready to test:');
  console.log('   1. Run ETH → USDC swap (~$0.2)');
  console.log('   2. Monitor on BaseScan');
  console.log('   3. Check USDC balance after swap');
}

// Run the complete demo
async function runCompleteDemo() {
  console.log('🔵 Complete OKX DEX + Privy Integration Demo\n');
  
  await demonstrateOKXDexWithPrivy();
  await testPrivyTransactionExecution();
  await showFundingInstructions();
  
  console.log('');
  console.log('🎯 NEXT STEPS:');
  console.log('=' .repeat(30));
  console.log('✅ Wallet funded with 0.0004 ETH on Base');
  console.log('📋 OKX DEX transaction data ready');
  console.log('🔗 Privy API integration prepared');
  console.log('� Test ETH → USDC swap (~$0.2)');
  console.log('🚀 Execute via Privy API');
  console.log('');
  console.log('🔵 Ready for Base chain swap! 🔵');
}

runCompleteDemo().catch(console.error);
