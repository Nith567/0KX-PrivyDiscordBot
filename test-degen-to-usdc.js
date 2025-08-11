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

async function executeDegenToUSDCSwap() {
  console.log('🔵 DEGEN → USDC Swap Test\n');
  console.log('💰 We have: ~52.9 DEGEN tokens');
  console.log('🎯 Goal: Convert some DEGEN back to USDC');
  console.log('🧪 Test amount: 36 DEGEN → USDC');
  console.log('');

  try {
    // Step 1: Get supported tokens
    const supportedTokens = await baseDexManager.getSupportedTokens();
    const degenToken = supportedTokens.find(token => 
      token.symbol.toLowerCase() === 'degen'
    );
    const usdcToken = supportedTokens.find(token => 
      token.symbol.toLowerCase() === 'usdc'
    );

    if (!degenToken || !usdcToken) {
      throw new Error('Required tokens not found');
    }

    console.log('✅ Tokens found!');
    console.log(`📍 DEGEN: ${degenToken.contractAddress}`);
    console.log(`📍 USDC: ${usdcToken.contractAddress}`);
    console.log('');

    // Step 2: Calculate EXACT amount with decimals (like your working code)
    const swapAmount = '36'; // 36 DEGEN
    const amountWithDecimals = (parseFloat(swapAmount) * Math.pow(10, degenToken.decimals)).toString();
    
    console.log('💰 Calculating exact amounts:');
    console.log(`   Swap Amount: ${swapAmount} DEGEN`);
    console.log(`   With Decimals: ${amountWithDecimals}`);
    console.log(`   DEGEN Decimals: ${degenToken.decimals}`);
    console.log('');

    // Step 3: Get swap quote with EXACT amount
    console.log('📊 Getting DEGEN → USDC Swap Quote...');
    const swapQuote = await baseDexManager.getSwapQuote(
      'DEGEN',
      'USDC',
      swapAmount,     // Use original amount for OKX API
      BASE_WALLET.address,
      '0.5'           // 0.5% slippage
    );

    if (!swapQuote) {
      throw new Error('Failed to get swap quote');
    }

    console.log('✅ Swap quote received!');
    console.log(`📈 Input: ${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, degenToken.decimals)} DEGEN`);
    console.log(`📉 Output: ${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, usdcToken.decimals)} USDC`);
    console.log(`🔗 Router: ${swapQuote.routerAddress}`);
    console.log('');

    // Step 3: Get approval transaction from OKX API (like your working code)
    console.log('🔐 Getting OKX approval transaction...');
    console.log(`   Token: ${degenToken.contractAddress}`);
    
    // Calculate approval amount: 50 DEGEN with proper decimals
    const approvalAmount = '50'; // 50 DEGEN (more than 36 we're swapping)
    const approvalWithDecimals = (parseFloat(approvalAmount) * Math.pow(10, degenToken.decimals)).toString();
    
    console.log(`   Approval Amount: ${approvalAmount} DEGEN`);
    console.log(`   With Decimals: ${approvalWithDecimals}`);
    console.log(`   Swap Amount: ${amountWithDecimals} (${swapAmount} DEGEN)`);
    
    // Use OKX API to get approval transaction (not our manual method)
    const approvalData = await baseDexManager.getApprovalTransaction(
      degenToken.contractAddress,
      approvalWithDecimals // Approve 50 DEGEN with proper decimals!
      // Don't pass router address - let OKX API determine the correct contract
    );

    console.log('✅ Approval transaction prepared!');
    console.log(`🏦 Target Contract (Router): ${approvalData.dexContractAddress}`);
    console.log(`📊 Amount: ${approvalData.amount}`);
    console.log(`🧾 Approval Data: ${approvalData.txData.substring(0, 20)}...`);
    console.log('');

    // Execute approval transaction
    console.log('🚀 Executing DEGEN approval transaction...');
    
    const approvalTxData = {
      to: degenToken.contractAddress, // Send TO the DEGEN token contract
      value: '0',
      data: approvalData.txData,
      gasLimit: '100000'
    };

    console.log('📋 Approval Transaction:');
    console.log(`   To (DEGEN Contract): ${approvalTxData.to}`);
    console.log(`   Data: ${approvalTxData.data.substring(0, 20)}...`);
    console.log('');

    const approvalResult = await privyWalletManager.sendTransaction(
      BASE_WALLET.walletId,
      approvalTxData,
      BASE_WALLET.chainId
    );

    if (!approvalResult || !approvalResult.data) {
      console.log('⚠️ Approval failed, but continuing with swap...');
    } else {
      console.log('✅ APPROVAL SUCCESSFUL!');
      console.log(`🧾 Approval Hash: ${approvalResult.data.hash}`);
      console.log(`🔗 BaseScan: https://basescan.org/tx/${approvalResult.data.hash}`);
      console.log('');

      // Wait for approval to be mined
      console.log('⏳ Waiting 3 seconds for approval to be mined...');
      await new Promise(resolve => setTimeout(resolve, 3000));
    }

    // Step 4: Execute the swap
    console.log('🔄 Executing DEGEN → USDC Swap...');
    
    const swapTransactionData = {
      to: swapQuote.routerAddress,
      value: swapQuote.value || '0',
      data: swapQuote.data,
      gasLimit: '500000'
    };

    console.log('📋 Swap Transaction Data:');
    console.log(`   To (Router): ${swapTransactionData.to}`);
    console.log(`   Value: ${swapTransactionData.value}`);
    console.log(`   Data: ${swapTransactionData.data.substring(0, 20)}...`);
    console.log('');

    const swapResult = await privyWalletManager.sendTransaction(
      BASE_WALLET.walletId,
      swapTransactionData,
      BASE_WALLET.chainId
    );

    if (swapResult && swapResult.data) {
      console.log('🎉 DEGEN → USDC SWAP EXECUTED SUCCESSFULLY!');
      console.log('');
      
      console.log('📊 Transaction Result:');
      console.log(`   Hash: ${swapResult.data.hash}`);
      console.log(`   Transaction ID: ${swapResult.data.transaction_id}`);
      console.log('');

      console.log('🔗 Base Chain Explorer Links:');
      console.log(`   📱 BaseScan Transaction: https://basescan.org/tx/${swapResult.data.hash}`);
      console.log(`   💳 Wallet Address: https://basescan.org/address/${BASE_WALLET.address}`);
      console.log('');

      console.log('🎯 Swap Summary:');
      console.log(`   📤 Sent: ${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, degenToken.decimals)} DEGEN`);
      console.log(`   📥 Received: ~${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, usdcToken.decimals)} USDC`);
      console.log(`   🏦 DEX: OKX Aggregator on Base`);
      console.log('');

      console.log('🚀 FULL CYCLE COMPLETE!');
      console.log('   ETH → DEGEN ✅');
      console.log('   DEGEN → USDC ✅');
      console.log('   Ready for Discord bot! 🤖');
      console.log('');

      return {
        success: true,
        transactionHash: swapResult.data.hash,
        baseScanUrl: `https://basescan.org/tx/${swapResult.data.hash}`,
        swapDetails: {
          from: `${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, degenToken.decimals)} DEGEN`,
          to: `${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, usdcToken.decimals)} USDC`,
          usdcReceived: baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, usdcToken.decimals)
        }
      };
    } else {
      throw new Error('Swap transaction failed');
    }

  } catch (error) {
    console.error('❌ DEGEN → USDC SWAP FAILED!');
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

executeDegenToUSDCSwap().then(result => {
  console.log('🎯 FINAL RESULT:');
  console.log('=' .repeat(30));
  
  if (result.success) {
    console.log('✅ DEGEN → USDC SWAP SUCCESSFUL!');
    console.log(`🧾 Transaction: ${result.transactionHash}`);
    console.log(`🔗 BaseScan: ${result.baseScanUrl}`);
    console.log('');
    console.log('🎊 AMAZING! Full swap cycle working:');
    console.log('   1. ETH → DEGEN ✅');
    console.log('   2. DEGEN → USDC ✅');
    console.log('');
    console.log('🤖 Ready to build Discord commands!');
  } else {
    console.log('❌ DEGEN → USDC SWAP FAILED!');
    console.log(`💥 Error: ${result.error}`);
  }
}).catch(console.error);
