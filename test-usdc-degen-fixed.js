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

async function executeUSDCtoDegenSwapFixed() {
  console.log('🔵 USDC → DEGEN Swap Test (FIXED VERSION)\n');
  console.log('💰 Cost: 0.1 USDC + gas fees');
  console.log('🎯 Goal: Get DEGEN tokens');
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
    console.log(`📍 USDC: ${usdcToken.contractAddress}`);
    console.log(`📍 DEGEN: ${degenToken.contractAddress}`);
    console.log('');

    // Step 2: Get swap quote FIRST to know which router to approve
    console.log('📊 Getting USDC → DEGEN Swap Quote...');
    const swapQuote = await baseDexManager.getSwapQuote(
      'USDC',
      'DEGEN',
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

    // Step 3: Approve USDC for the SPECIFIC router from the swap quote
    console.log('🔐 Creating approval for the swap router...');
    console.log(`   Approving USDC for router: ${swapQuote.routerAddress}`);
    
    const approvalData = await baseDexManager.getApprovalTransaction(
      usdcToken.contractAddress,
      '0.1', // 0.1 USDC
      swapQuote.routerAddress // THIS IS THE KEY FIX - approve the router from swap quote
    );

    console.log('✅ Approval transaction prepared!');
    console.log(`🏦 Target Contract (Router): ${approvalData.dexContractAddress}`);
    console.log(`📊 Amount: ${approvalData.amount}`);
    console.log(`🧾 Approval Data: ${approvalData.txData.substring(0, 20)}...`);
    console.log('');

    // Execute approval transaction
    console.log('🚀 Executing USDC approval transaction...');
    
    const approvalTxData = {
      to: usdcToken.contractAddress, // Send TO the USDC token contract
      value: '0',
      data: approvalData.txData,
      gasLimit: '100000'
    };

    console.log('📋 Approval Transaction:');
    console.log(`   To (USDC Contract): ${approvalTxData.to}`);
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
    console.log('🔄 Executing USDC → DEGEN Swap...');
    
    const swapTransactionData = {
      to: swapQuote.routerAddress,
      value: swapQuote.value || '0',
      data: swapQuote.data
    };

    console.log('📋 Swap Transaction Data:');
    console.log(`   To (Router): ${swapTransactionData.to}`);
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
      
      console.log('📊 Transaction Result:');
      console.log(`   Hash: ${swapResult.data.hash}`);
      console.log(`   Transaction ID: ${swapResult.data.transaction_id}`);
      console.log('');

      console.log('🔗 Base Chain Explorer Links:');
      console.log(`   📱 BaseScan Transaction: https://basescan.org/tx/${swapResult.data.hash}`);
      console.log(`   💳 Wallet Address: https://basescan.org/address/${BASE_WALLET.address}`);
      console.log('');

      console.log('🎯 Swap Summary:');
      console.log(`   📤 Sent: 0.1 USDC`);
      console.log(`   📥 Expected: ~${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, degenToken.decimals)} ${degenToken.symbol}`);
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

executeUSDCtoDegenSwapFixed().then(result => {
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
