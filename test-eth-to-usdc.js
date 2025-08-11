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

async function swapETHtoUSDC() {
  console.log('💱 ETH → USDC SWAP (To Get USDC for DEGEN swap)\n');
  console.log('=' .repeat(60));
  console.log('💳 Wallet:', BASE_WALLET.address);
  console.log('🔍 BaseScan:', `https://basescan.org/address/${BASE_WALLET.address}`);
  console.log('');

  try {
    // Step 1: Get ETH → USDC swap quote  
    console.log('📊 Step 1: Getting ETH → USDC Swap Quote');
    console.log('=' .repeat(40));
    console.log('Getting swap quote: 0.0001 ETH → USDC (~$0.30)...');

    const swapQuote = await baseDexManager.getSwapQuote(
      'ETH',        // From token (native ETH)
      'USDC',       // To token
      '0.0001',     // Amount (0.0001 ETH ≈ $0.30)
      BASE_WALLET.address,
      '1.0'         // 1% slippage
    );

    if (!swapQuote) {
      throw new Error('Failed to get ETH → USDC swap quote');
    }

    console.log('✅ Swap quote received!');
    console.log(`📈 Input: ${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, 18)} ETH`);
    console.log(`📉 Output: ${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, 6)} USDC`);
    console.log(`⛽ Gas Estimate: ${swapQuote.estimateGas || 'Not provided'}`);
    console.log(`🔗 Router: ${swapQuote.routerAddress}`);
    console.log('');

    // Step 2: Execute ETH → USDC swap
    console.log('🔄 Step 2: Executing ETH → USDC Swap');
    console.log('=' .repeat(40));
    console.log('⚠️ REAL TRANSACTION - This will spend your ETH!');
    console.log('');

    // ETH swaps don't need approval (ETH is native)
    const swapTransactionData = {
      to: swapQuote.routerAddress,
      value: swapQuote.value, // ETH amount to send
      data: swapQuote.data,
      gasLimit: swapQuote.estimateGas && swapQuote.estimateGas !== '0' ? swapQuote.estimateGas : '300000' // Default 300k gas
    };

    console.log('📋 Swap Transaction Data:');
    console.log(`   To: ${swapTransactionData.to}`);
    console.log(`   Value: ${swapTransactionData.value} (${baseDexManager.formatTokenAmount(swapTransactionData.value, 18)} ETH)`);
    console.log(`   Data: ${swapTransactionData.data.substring(0, 20)}...`);
    console.log(`   Gas Limit: ${swapTransactionData.gasLimit}`);
    console.log('');

    console.log('🔄 Executing ETH → USDC swap...');

    const swapResult = await privyWalletManager.executeOKXSwap(
      BASE_WALLET.walletId,
      swapTransactionData,
      BASE_WALLET.chainId
    );

    if (swapResult && swapResult.data) {
      console.log('🎉 ETH → USDC SWAP EXECUTED SUCCESSFULLY!');
      console.log('');
      
      // Format the result like the user requested
      const transactionResult = {
        method: "eth_sendTransaction",
        data: {
          hash: swapResult.data.hash,
          caip2: swapResult.data.caip2,
          transaction_id: swapResult.data.transaction_id
        }
      };

      console.log('📊 Transaction Result:');
      console.log(JSON.stringify(transactionResult, null, 2));
      console.log('');

      console.log('🔗 Base Chain Explorer Links:');
      console.log(`   📱 BaseScan Transaction: https://basescan.org/tx/${swapResult.data.hash}`);
      console.log(`   💳 Wallet Address: https://basescan.org/address/${BASE_WALLET.address}`);
      console.log('');

      console.log('🎯 Swap Summary:');
      console.log(`   📤 Sent: ${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, 18)} ETH`);
      console.log(`   📥 Received: ~${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, 6)} USDC`);
      console.log(`   ⛽ Gas: Paid from ETH balance`);
      console.log(`   🏦 DEX: OKX Aggregator on Base`);
      console.log('');

      console.log('✅ Now you have USDC! Wait for the transaction to confirm, then run the USDC → DEGEN swap.');

      return {
        success: true,
        transactionHash: swapResult.data.hash,
        baseScanUrl: `https://basescan.org/tx/${swapResult.data.hash}`,
        fullResult: transactionResult
      };

    } else {
      throw new Error('ETH → USDC swap transaction failed - no result returned from Privy');
    }

  } catch (error) {
    console.error('❌ ETH → USDC SWAP FAILED!');
    console.error('');
    console.error('💥 Error Details:');
    console.error(`   Message: ${error.message}`);
    console.error(`   Type: ${error.constructor.name}`);
    
    if (error.response) {
      console.error(`   HTTP Status: ${error.response.status}`);
      if (error.response.data) {
        console.error(`   Response: ${JSON.stringify(error.response.data, null, 2)}`);
      }
    }
    
    console.error('');
    console.error('🔧 Troubleshooting:');
    console.error('   1. Check wallet has sufficient ETH balance (need ~0.0001 ETH + gas)');
    console.error('   2. Verify OKX router contract is correct');
    console.error('   3. Check network connectivity');

    return {
      success: false,
      error: error.message
    };
  }
}

// Execute the ETH → USDC swap
swapETHtoUSDC().catch(console.error);
