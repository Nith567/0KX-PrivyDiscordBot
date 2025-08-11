import * as dotenv from 'dotenv';
import { privyWalletManager } from './dist/privy-wallet-manager.js';
import { baseDexManager } from './dist/okx-dex-manager.js';

// Load environment variables
dotenv.config();

const BASE_WALLET = {
  address: '0x133B5eEF026E807ee8Af03Dc5480c534A8e0CBa3',
  walletId: 'g9d8wzt6chbpy0bt47flpft1',
  chainId: '8453' // Base chain
};

async function executeSmallUSDCtoDegenSwap() {
  console.log('🔵 SMALL USDC → DEGEN Swap Test\n');
  console.log('💰 Cost: 0.01 USDC + gas fees');
  console.log('🎯 Goal: Get DEGEN tokens');
  console.log('');

  try {
    // Step 1: Get DEGEN token info
    const supportedTokens = await baseDexManager.getSupportedTokens();
    const degenToken = supportedTokens.find(token => 
      token.symbol.toLowerCase() === 'degen'
    );

    if (!degenToken) {
      throw new Error('DEGEN token not found');
    }

    console.log('✅ DEGEN token found!');
    console.log(`📍 Token Symbol: ${degenToken.symbol}`);
    console.log(`📜 Contract Address: ${degenToken.contractAddress}`);
    console.log('');

    // Step 2: Get swap quote with same slippage as before
    console.log('📊 Getting USDC → DEGEN Swap Quote...');
    const swapQuote = await baseDexManager.getSwapQuote(
      'USDC',
      degenToken.symbol,
      '0.01',        // Smaller amount: 0.01 USDC
      BASE_WALLET.address,
      '0.5'          // Same slippage as before: 0.5%
    );

    if (!swapQuote) {
      throw new Error('Failed to get swap quote');
    }

    console.log('✅ Swap quote received!');
    console.log(`📈 Input: ${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, 6)} USDC`);
    console.log(`📉 Output: ${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, degenToken.decimals)} ${degenToken.symbol}`);
    console.log(`🔗 Router: ${swapQuote.routerAddress}`);
    console.log(`⛽ Gas: ${swapQuote.estimateGas}`);
    console.log('');

    // Step 3: Execute the swap (approval should already exist)
    console.log('🔄 Executing SMALL USDC → DEGEN Swap...');
    console.log('ℹ️ Using existing approval from previous test');
    console.log('');

    const swapTransactionData = {
      to: swapQuote.routerAddress,
      value: swapQuote.value || '0',
      data: swapQuote.data,
      gasLimit: '500000' // Higher gas limit
    };

    console.log('📋 Swap Transaction Data:');
    console.log(`   To: ${swapTransactionData.to}`);
    console.log(`   Value: ${swapTransactionData.value}`);
    console.log(`   Gas Limit: ${swapTransactionData.gasLimit}`);
    console.log(`   Data: ${swapTransactionData.data.substring(0, 20)}...`);
    console.log('');

    const swapResult = await privyWalletManager.sendTransaction(
      BASE_WALLET.walletId,
      swapTransactionData,
      BASE_WALLET.chainId
    );

    if (swapResult && swapResult.data) {
      console.log('🎉 SWAP EXECUTED SUCCESSFULLY!');
      console.log('');
      
      console.log('📊 Transaction Result:');
      console.log(`   Hash: ${swapResult.data.hash}`);
      console.log('');

      console.log('🔗 Base Chain Explorer Links:');
      console.log(`   📱 BaseScan Transaction: https://basescan.org/tx/${swapResult.data.hash}`);
      console.log(`   💳 Wallet Address: https://basescan.org/address/${BASE_WALLET.address}`);
      console.log('');

      console.log('🎯 Swap Summary:');
      console.log(`   📤 Sent: 0.01 USDC`);
      console.log(`   📥 Expected: ~${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, degenToken.decimals)} ${degenToken.symbol}`);
      console.log(`   🏦 DEX: OKX Aggregator on Base`);
      console.log('');

      return {
        success: true,
        transactionHash: swapResult.data.hash,
        baseScanUrl: `https://basescan.org/tx/${swapResult.data.hash}`,
        swapDetails: {
          from: '0.01 USDC',
          to: `${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, degenToken.decimals)} ${degenToken.symbol}`,
          degenTokenAddress: degenToken.contractAddress
        }
      };
    } else {
      throw new Error('Swap transaction failed');
    }

  } catch (error) {
    console.error('❌ USDC → DEGEN SWAP FAILED!');
    console.error('');
    console.error('💥 Error Details:');
    console.error(`   Message: ${error.message}`);
    console.error(`   Type: ${error.constructor.name}`);
    
    return {
      success: false,
      error: error.message
    };
  }
}

executeSmallUSDCtoDegenSwap().then(result => {
  console.log('🎯 FINAL RESULT:');
  console.log('=' .repeat(30));
  
  if (result.success) {
    console.log('✅ SMALL USDC → DEGEN SWAP SUCCESSFUL!');
    console.log(`🧾 Transaction: ${result.transactionHash}`);
    console.log(`🔗 BaseScan: ${result.baseScanUrl}`);
    console.log('🚀 DEGEN tokens acquired!');
  } else {
    console.log('❌ SMALL USDC → DEGEN SWAP FAILED!');
    console.log(`💥 Error: ${result.error}`);
  }
}).catch(console.error);
