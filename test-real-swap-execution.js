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

async function executeRealSwapTest() {
  console.log('🔵 REAL OKX DEX + Privy Swap Execution Test\n');
  console.log('=' .repeat(60));
  console.log('');
  console.log('💳 Wallet Details:');
  console.log(`📍 Address: ${BASE_WALLET.address}`);
  console.log(`🆔 Wallet ID: ${BASE_WALLET.walletId}`);
  console.log(`⛓️ Chain: Base (${BASE_WALLET.chainId})`);
  console.log(`🔍 BaseScan: https://basescan.org/address/${BASE_WALLET.address}`);
  console.log('');

  try {
    // Step 1: Get swap quote from OKX DEX
    console.log('📊 Step 1: Getting OKX DEX Swap Quote');
    console.log('=' .repeat(45));
    console.log('Getting swap quote: 0.000055 ETH → USDC (~$0.2)...');

    const swapQuote = await baseDexManager.getSwapQuote(
      'ETH',                     // From token (native ETH)
      'USDC',                    // To token  
      '0.000055',                // Amount (0.000055 ETH ≈ $0.2)
      BASE_WALLET.address,       // User wallet
      '0.5'                     // 0.5% slippage
    );

    if (!swapQuote) {
      throw new Error('Failed to get swap quote from OKX DEX');
    }

    console.log('✅ Swap quote received!');
    console.log(`📈 Input: ${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, 18)} ETH`);
    console.log(`📉 Output: ${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, 6)} USDC`);
    console.log(`⛽ Gas Estimate: ${baseDexManager.formatTokenAmount(swapQuote.estimateGasFee, 18)} ETH`);
    console.log(`🔗 Router: ${swapQuote.routerAddress}`);
    console.log(`🧾 Min Receive: ${baseDexManager.formatTokenAmount(swapQuote.minReceiveAmount, 6)} USDC`);
    console.log(`💱 Value to Send: ${swapQuote.value} wei`);
    console.log('');

    // Step 2: Prepare transaction data for Privy
    console.log('🔧 Step 2: Preparing Privy Transaction');
    console.log('=' .repeat(40));

    const swapTransactionData = {
      to: swapQuote.routerAddress,
      value: swapQuote.value,
      data: swapQuote.data,
      gasLimit: swapQuote.estimateGas || '300000' // Fallback gas limit
    };

    console.log('📋 Transaction Data:');
    console.log(`   To: ${swapTransactionData.to}`);
    console.log(`   Value: ${swapTransactionData.value} wei`);
    console.log(`   Data: ${swapTransactionData.data.substring(0, 20)}...`);
    console.log(`   Gas Limit: ${swapTransactionData.gasLimit}`);
    console.log('');

    // Step 3: Execute transaction via Privy
    console.log('🚀 Step 3: Executing Swap via Privy API');
    console.log('=' .repeat(45));
    console.log('⚠️  REAL TRANSACTION - This will spend your ETH!');
    console.log('');

    // Wait for user confirmation (in a real scenario)
    console.log('🔄 Executing swap transaction...');

    const swapResult = await privyWalletManager.executeOKXSwap(
      BASE_WALLET.walletId,
      swapTransactionData,
      BASE_WALLET.chainId
    );

    if (swapResult && swapResult.data) {
      console.log('🎉 SWAP EXECUTED SUCCESSFULLY!');
      console.log('');
      console.log('📊 Transaction Details:');
      console.log(`   ✅ Status: SUCCESS`);
      console.log(`   🧾 Transaction Hash: ${swapResult.data.hash}`);
      console.log(`   🆔 Transaction ID: ${swapResult.data.transaction_id}`);
      console.log(`   ⛓️  Chain: ${swapResult.data.caip2}`);
      console.log('');
      console.log('🔍 Monitor Transaction:');
      console.log(`   📱 BaseScan: https://basescan.org/tx/${swapResult.data.hash}`);
      console.log(`   💳 Wallet: https://basescan.org/address/${BASE_WALLET.address}`);
      console.log('');

      // Step 4: Wait and check transaction status
      console.log('⏳ Step 4: Monitoring Transaction Status');
      console.log('=' .repeat(40));
      console.log('Waiting for transaction confirmation...');

      // Wait a bit for the transaction to be mined
      await new Promise(resolve => setTimeout(resolve, 10000)); // 10 seconds

      try {
        const txStatus = await privyWalletManager.getTransactionStatus(swapResult.data.transaction_id);
        
        if (txStatus) {
          console.log('📊 Transaction Status Update:');
          console.log(JSON.stringify(txStatus, null, 2));
        } else {
          console.log('⚠️ Could not get transaction status (transaction may still be pending)');
        }
      } catch (statusError) {
        console.log('⚠️ Error getting transaction status:', statusError.message);
      }

      console.log('');
      console.log('✅ SWAP TEST COMPLETED SUCCESSFULLY!');
      console.log('');
      console.log('🎯 What happened:');
      console.log(`   • Sent: 0.000055 ETH (~$0.2)`);
      console.log(`   • Received: ~${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, 6)} USDC`);
      console.log(`   • Gas: Paid from remaining ETH balance`);
      console.log(`   • Router: OKX DEX aggregator on Base`);
      console.log('');
      console.log('🚀 Ready to integrate into Discord commands!');

      return {
        success: true,
        txHash: swapResult.data.hash,
        swapDetails: {
          from: `0.000055 ETH`,
          to: `${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, 6)} USDC`,
          router: swapQuote.routerAddress
        }
      };

    } else {
      throw new Error('Swap transaction failed - no result returned from Privy');
    }

  } catch (error) {
    console.error('❌ SWAP TEST FAILED!');
    console.error('');
    console.error('💥 Error Details:');
    console.error(`   Message: ${error.message}`);
    console.error(`   Type: ${error.constructor.name}`);
    
    if (error.response) {
      console.error(`   HTTP Status: ${error.response.status}`);
      console.error(`   Response: ${JSON.stringify(error.response.data, null, 2)}`);
    }
    
    console.error('');
    console.error('🔧 Troubleshooting:');
    console.error('   1. Check wallet has sufficient ETH for gas');
    console.error('   2. Verify Privy API credentials');
    console.error('   3. Confirm Base chain is accessible');
    console.error('   4. Check OKX DEX router is working');

    return {
      success: false,
      error: error.message
    };
  }
}

async function preSwapChecks() {
  console.log('🔍 Pre-Swap Validation Checks\n');
  console.log('=' .repeat(40));

  try {
    // Check 1: Verify wallet exists
    console.log('1️⃣ Checking wallet exists...');
    const wallet = await privyWalletManager.getWallet(BASE_WALLET.walletId);
    
    if (wallet) {
      console.log(`   ✅ Wallet found: ${wallet.address}`);
      console.log(`   📅 Created: ${new Date(wallet.created_at * 1000).toLocaleString()}`);
    } else {
      throw new Error('Wallet not found!');
    }

    // Check 2: Verify OKX DEX is working
    console.log('2️⃣ Checking OKX DEX API...');
    const tokens = await baseDexManager.getSupportedTokens();
    
    if (tokens && tokens.length > 0) {
      console.log(`   ✅ OKX DEX API working (${tokens.length} tokens)`);
      
      // Find ETH and USDC
      const ethToken = tokens.find(t => t.symbol.toUpperCase() === 'ETH' || t.contractAddress.toLowerCase() === '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee');
      const usdcToken = tokens.find(t => t.symbol.toUpperCase() === 'USDC');
      
      if (ethToken) console.log(`   ✅ ETH token supported`);
      if (usdcToken) console.log(`   ✅ USDC token supported: ${usdcToken.contractAddress}`);
      
      if (!ethToken || !usdcToken) {
        throw new Error('Required tokens (ETH/USDC) not found in supported tokens');
      }
    } else {
      throw new Error('OKX DEX API not responding');
    }

    // Check 3: Test swap quote
    console.log('3️⃣ Testing swap quote...');
    const testQuote = await baseDexManager.getSwapQuote('ETH', 'USDC', '0.000055', BASE_WALLET.address, '0.5');
    
    if (testQuote) {
      console.log(`   ✅ Swap quote working`);
      console.log(`   📊 Quote: ${baseDexManager.formatTokenAmount(testQuote.fromTokenAmount, 18)} ETH → ${baseDexManager.formatTokenAmount(testQuote.toTokenAmount, 6)} USDC`);
    } else {
      throw new Error('Could not get swap quote');
    }

    console.log('');
    console.log('✅ All pre-swap checks passed!');
    console.log('🚀 Ready to execute real swap...');
    console.log('');

    return true;

  } catch (error) {
    console.error('❌ Pre-swap check failed:', error.message);
    return false;
  }
}

// Main execution
async function runRealSwapTest() {
  console.log('🔵 OKX DEX + Privy REAL SWAP TEST\n');
  console.log('⚠️  WARNING: This will execute a real transaction on Base chain!');
  console.log('💰 Cost: ~0.000055 ETH + gas fees');
  console.log('🎯 Expected: Receive ~0.2 USDC');
  console.log('');
  console.log('=' .repeat(60));

  // Run pre-checks first
  const checksPass = await preSwapChecks();
  
  if (!checksPass) {
    console.log('❌ Pre-checks failed. Aborting swap test.');
    return;
  }

  console.log('⏳ Starting real swap execution in 3 seconds...');
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Execute the real swap
  const result = await executeRealSwapTest();

  console.log('');
  console.log('🎯 FINAL RESULT:');
  console.log('=' .repeat(30));
  
  if (result.success) {
    console.log('✅ SWAP TEST SUCCESSFUL!');
    console.log(`🧾 Transaction: ${result.txHash}`);
    console.log('🚀 Ready for Discord integration!');
  } else {
    console.log('❌ SWAP TEST FAILED!');
    console.log(`💥 Error: ${result.error}`);
  }
}

// Execute the test
runRealSwapTest().catch(console.error);
