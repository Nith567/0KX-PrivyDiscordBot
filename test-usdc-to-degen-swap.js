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

async function executeUSDCtoDegenSwapNoApproval() {
  console.log('🔵 USDC → DEGEN Swap Test (SKIP APPROVAL)\n');
  console.log('⚠️ WARNING: This will execute a real transaction!');
  console.log('💰 Cost: 0.1 USDC + gas fees');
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
    console.log(`🏷️ Token Name: ${degenToken.name}`);
    console.log(`📜 Contract Address: ${degenToken.contractAddress}`);
    console.log('');

    // Step 2: Get swap quote
    console.log('📊 Getting USDC → DEGEN Swap Quote...');
    const swapQuote = await baseDexManager.getSwapQuote(
      'USDC',
      degenToken.symbol,
      '0.1',
      BASE_WALLET.address,
      '0.5'
    );

    if (!swapQuote) {
      throw new Error('Failed to get swap quote');
    }

    console.log('✅ Swap quote received!');
    console.log(`📈 Input: ${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, 6)} USDC`);
    console.log(`📉 Output: ${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, degenToken.decimals)} ${degenToken.symbol}`);
    console.log(`🔗 Router: ${swapQuote.routerAddress}`);
    console.log('');

    // Step 3: Execute the swap (no approval)
    console.log('🔄 Executing USDC → DEGEN Swap (NO APPROVAL)...');
    console.log('⚠️ This assumes USDC is already approved or approval is not needed');
    console.log('');

    const swapTransactionData = {
      to: swapQuote.routerAddress,
      value: swapQuote.value || '0',
      data: swapQuote.data
    };

    console.log('📋 Swap Transaction Data:');
    console.log(`   To: ${swapTransactionData.to}`);
    console.log(`   Value: ${swapTransactionData.value}`);
    console.log(`   Data: ${swapTransactionData.data.substring(0, 20)}...`);
    console.log('');

    const swapResult = await privyWalletManager.executeOKXSwap(
      BASE_WALLET.walletId,
      swapTransactionData,
      BASE_WALLET.chainId
    );

    if (swapResult && swapResult.data) {
      console.log('🎉 SWAP EXECUTED SUCCESSFULLY!');
      console.log('');
      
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
      console.log(`   🪙 DEGEN Token: https://basescan.org/token/${degenToken.contractAddress}`);
      console.log('');

      console.log('🎯 Swap Summary:');
      console.log(`   📤 Sent: 0.1 USDC`);
      console.log(`   📥 Received: ~${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, degenToken.decimals)} ${degenToken.symbol}`);
      console.log(`   🏦 DEX: OKX Aggregator on Base`);
      console.log('');

      return {
        success: true,
        transactionHash: swapResult.data.hash,
        baseScanUrl: `https://basescan.org/tx/${swapResult.data.hash}`,
        swapDetails: {
          from: '0.1 USDC',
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

executeUSDCtoDegenSwapNoApproval().then(result => {
  console.log('🎯 FINAL RESULT:');
  console.log('=' .repeat(30));
  
  if (result.success) {
    console.log('✅ USDC → DEGEN SWAP SUCCESSFUL!');
    console.log(`🧾 Transaction: ${result.transactionHash}`);
    console.log(`🔗 BaseScan: ${result.baseScanUrl}`);
    console.log('🚀 DEGEN tokens acquired! Ready for Discord integration!');
  } else {
    console.log('❌ USDC → DEGEN SWAP FAILED!');
    console.log(`💥 Error: ${result.error}`);
  }
}).catch(console.error);
