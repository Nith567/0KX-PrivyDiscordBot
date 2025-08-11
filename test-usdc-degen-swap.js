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

async function executeUSDCtoDegenSwap() {
  console.log('🔵 USDC → DEGEN Swap Test (Base Chain)\n');
  console.log('=' .repeat(60));
  console.log('');
  console.log('💳 Wallet Details:');
  console.log(`📍 Address: ${BASE_WALLET.address}`);
  console.log(`🆔 Wallet ID: ${BASE_WALLET.walletId}`);
  console.log(`⛓️ Chain: Base (${BASE_WALLET.chainId})`);
  console.log(`🔍 BaseScan: https://basescan.org/address/${BASE_WALLET.address}`);
  console.log('');

  try {
    // Step 1: Verify DEGEN token exists and get its address
    console.log('🔍 Step 1: Finding DEGEN Token on Base');
    console.log('=' .repeat(40));

    const supportedTokens = await baseDexManager.getSupportedTokens();
    
    // Search for DEGEN token
    const degenToken = supportedTokens.find(token => 
      token.symbol.toLowerCase() === 'degen' || 
      token.name.toLowerCase().includes('degen')
    );

    if (!degenToken) {
      throw new Error('DEGEN token not found in supported tokens on Base chain');
    }

    console.log('✅ DEGEN token found!');
    console.log(`📍 Token Symbol: ${degenToken.symbol}`);
    console.log(`🏷️ Token Name: ${degenToken.name}`);
    console.log(`📜 Contract Address: ${degenToken.contractAddress}`);
    console.log(`🔢 Decimals: ${degenToken.decimals}`);
    console.log('');

    // Step 2: Get swap quote from USDC to DEGEN
    console.log('📊 Step 2: Getting USDC → DEGEN Swap Quote');
    console.log('=' .repeat(45));
    console.log('Getting swap quote: 0.1 USDC → DEGEN...');

    const swapQuote = await baseDexManager.getSwapQuote(
      'USDC',                    // From token
      degenToken.symbol,         // To token (DEGEN)
      '0.1',                     // Amount (0.1 USDC)
      BASE_WALLET.address,       // User wallet
      '0.5'                     // 0.5% slippage
    );

    if (!swapQuote) {
      throw new Error('Failed to get USDC → DEGEN swap quote');
    }

    console.log('✅ Swap quote received!');
    console.log(`📈 Input: ${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, 6)} USDC`);
    console.log(`📉 Output: ${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, degenToken.decimals)} ${degenToken.symbol}`);
    console.log(`⛽ Gas Estimate: ${baseDexManager.formatTokenAmount(swapQuote.estimateGasFee, 18)} ETH`);
    console.log(`🔗 Router: ${swapQuote.routerAddress}`);
    console.log(`🧾 Min Receive: ${baseDexManager.formatTokenAmount(swapQuote.minReceiveAmount, degenToken.decimals)} ${degenToken.symbol}`);
    console.log('');

    // Step 3: Check if USDC needs approval first
    console.log('✅ Step 3: Checking USDC Approval Status');
    console.log('=' .repeat(40));
    
    try {
      // Get USDC token details
      const usdcToken = supportedTokens.find(token => 
        token.symbol.toLowerCase() === 'usdc'
      );

      if (!usdcToken) {
        throw new Error('USDC token not found');
      }

      console.log('📋 USDC Token Details:');
      console.log(`   Contract: ${usdcToken.contractAddress}`);
      console.log(`   Decimals: ${usdcToken.decimals}`);
      console.log('');

      // Get approval data for 0.1 USDC
      console.log('🔐 Getting approval transaction data...');
      const approvalData = await baseDexManager.getApprovalTransaction(
        usdcToken.contractAddress,
        '0.1' // 0.1 USDC
      );

      if (approvalData) {
        console.log('✅ Approval transaction prepared!');
        console.log(`🏦 DEX Contract: ${approvalData.dexContractAddress}`);
        console.log(`📊 Amount: ${approvalData.amount}`);
        console.log(`🧾 Approval Data: ${approvalData.txData.substring(0, 20)}...`);
        console.log('');

        // Execute approval transaction
        console.log('🚀 Executing USDC approval transaction...');
        
        const approvalTxData = {
          to: approvalData.dexContractAddress,
          value: '0',
          data: approvalData.txData,
          gasLimit: '100000' // Standard approval gas limit
        };

        const approvalResult = await privyWalletManager.sendTransaction(
          BASE_WALLET.walletId,
          approvalTxData,
          BASE_WALLET.chainId
        );

        if (approvalResult && approvalResult.data) {
          console.log('✅ APPROVAL SUCCESSFUL!');
          console.log(`🧾 Approval Hash: ${approvalResult.data.hash}`);
          console.log(`🔗 BaseScan: https://basescan.org/tx/${approvalResult.data.hash}`);
          console.log('');

          // Wait a bit for approval to be mined
          console.log('⏳ Waiting for approval confirmation...');
          await new Promise(resolve => setTimeout(resolve, 5000));
        } else {
          throw new Error('Approval transaction failed');
        }
      }
    } catch (approvalError) {
      console.log(`⚠️ Approval step failed: ${approvalError.message}`);
      console.log('ℹ️ Continuing with swap (approval might already exist)...');
    }

    // Step 4: Execute the USDC → DEGEN swap
    console.log('🔄 Step 4: Executing USDC → DEGEN Swap');
    console.log('=' .repeat(45));
    console.log('⚠️ REAL TRANSACTION - This will spend your USDC!');
    console.log('');

    const swapTransactionData = {
      to: swapQuote.routerAddress,
      value: swapQuote.value || '0',
      data: swapQuote.data,
      gasLimit: swapQuote.estimateGas && swapQuote.estimateGas !== '0' ? swapQuote.estimateGas : '400000' // Default 400k gas
    };

    console.log('📋 Swap Transaction Data:');
    console.log(`   To: ${swapTransactionData.to}`);
    console.log(`   Value: ${swapTransactionData.value}`);
    console.log(`   Data: ${swapTransactionData.data.substring(0, 20)}...`);
    console.log(`   Gas Limit: ${swapTransactionData.gasLimit}`);
    console.log('');

    console.log('🔄 Executing USDC → DEGEN swap...');

    const swapResult = await privyWalletManager.executeOKXSwap(
      BASE_WALLET.walletId,
      swapTransactionData,
      BASE_WALLET.chainId
    );

    if (swapResult && swapResult.data) {
      console.log('🎉 SWAP EXECUTED SUCCESSFULLY!');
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

      console.log('🔍 Transaction Details:');
      console.log(`   ✅ Status: SUCCESS`);
      console.log(`   🧾 Transaction Hash: ${swapResult.data.hash}`);
      console.log(`   🆔 Transaction ID: ${swapResult.data.transaction_id}`);
      console.log(`   ⛓️ Chain: ${swapResult.data.caip2}`);
      console.log('');

      console.log('🔗 Base Chain Explorer Links:');
      console.log(`   📱 BaseScan Transaction: https://basescan.org/tx/${swapResult.data.hash}`);
      console.log(`   💳 Wallet Address: https://basescan.org/address/${BASE_WALLET.address}`);
      console.log(`   🪙 DEGEN Token: https://basescan.org/token/${degenToken.contractAddress}`);
      console.log('');

      console.log('🎯 Swap Summary:');
      console.log(`   📤 Sent: 0.1 USDC`);
      console.log(`   📥 Received: ~${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, degenToken.decimals)} ${degenToken.symbol}`);
      console.log(`   ⛽ Gas: Paid from ETH balance`);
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
        },
        fullResult: transactionResult
      };

    } else {
      throw new Error('Swap transaction failed - no result returned from Privy');
    }

  } catch (error) {
    console.error('❌ USDC → DEGEN SWAP FAILED!');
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
    console.error('   1. Check wallet has sufficient USDC balance');
    console.error('   2. Verify USDC is approved for spending');
    console.error('   3. Confirm DEGEN token is available on Base');
    console.error('   4. Check network connectivity');

    return {
      success: false,
      error: error.message
    };
  }
}

async function preSwapValidation() {
  console.log('🔍 Pre-Swap Validation (USDC → DEGEN)\n');
  console.log('=' .repeat(50));

  try {
    // Check 1: Verify tokens exist
    console.log('1️⃣ Checking supported tokens...');
    const tokens = await baseDexManager.getSupportedTokens();
    
    const usdcToken = tokens.find(t => t.symbol.toLowerCase() === 'usdc');
    const degenToken = tokens.find(t => t.symbol.toLowerCase() === 'degen');
    
    if (usdcToken) {
      console.log(`   ✅ USDC found: ${usdcToken.contractAddress}`);
    } else {
      throw new Error('USDC token not found');
    }
    
    if (degenToken) {
      console.log(`   ✅ DEGEN found: ${degenToken.contractAddress}`);
    } else {
      throw new Error('DEGEN token not found');
    }

    // Check 2: Test swap quote
    console.log('2️⃣ Testing USDC → DEGEN quote...');
    const testQuote = await baseDexManager.getSwapQuote('USDC', 'DEGEN', '0.1', BASE_WALLET.address, '0.5');
    
    if (testQuote) {
      console.log(`   ✅ Quote successful`);
      console.log(`   📊 0.1 USDC → ${baseDexManager.formatTokenAmount(testQuote.toTokenAmount, degenToken.decimals)} DEGEN`);
    } else {
      throw new Error('Could not get USDC → DEGEN quote');
    }

    // Check 3: Verify wallet
    console.log('3️⃣ Checking wallet...');
    const wallet = await privyWalletManager.getWallet(BASE_WALLET.walletId);
    
    if (wallet) {
      console.log(`   ✅ Wallet verified: ${wallet.address}`);
    } else {
      throw new Error('Wallet not found');
    }

    console.log('');
    console.log('✅ All validation checks passed!');
    console.log('🚀 Ready to execute USDC → DEGEN swap...');
    console.log('');

    return true;

  } catch (error) {
    console.error('❌ Validation failed:', error.message);
    return false;
  }
}

// Main execution
async function runUSDCtoDegenSwap() {
  console.log('🔵 USDC → DEGEN SWAP TEST ON BASE CHAIN\n');
  console.log('⚠️ WARNING: This will execute real transactions!');
  console.log('💰 Cost: 0.1 USDC + gas fees');
  console.log('🎯 Goal: Get DEGEN tokens');
  console.log('');
  console.log('=' .repeat(60));

  // Run validation first
  const validationPass = await preSwapValidation();
  
  if (!validationPass) {
    console.log('❌ Validation failed. Aborting swap.');
    return;
  }

  console.log('⏳ Starting USDC → DEGEN swap in 3 seconds...');
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Execute the swap
  const result = await executeUSDCtoDegenSwap();

  console.log('');
  console.log('🎯 FINAL RESULT:');
  console.log('=' .repeat(30));
  
  if (result.success) {
    console.log('✅ USDC → DEGEN SWAP SUCCESSFUL!');
    console.log(`🧾 Transaction: ${result.transactionHash}`);
    console.log(`🔗 BaseScan: ${result.baseScanUrl}`);
    console.log(`🪙 DEGEN Contract: ${result.swapDetails.degenTokenAddress}`);
    console.log('🚀 Ready for Discord integration!');
  } else {
    console.log('❌ USDC → DEGEN SWAP FAILED!');
    console.log(`💥 Error: ${result.error}`);
  }
}

// Execute the test
runUSDCtoDegenSwap().catch(console.error);
