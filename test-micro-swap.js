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

async function testMicroSwap() {
  console.log('🔬 Testing Micro USDC → DEGEN Swap (0.01 USDC)\n');
  console.log('=' .repeat(60));

  try {
    // Step 1: Get quote for very small amount
    console.log('📊 Getting quote for 0.01 USDC → DEGEN...');
    
    const swapQuote = await baseDexManager.getSwapQuote(
      'USDC',                    // From token
      'DEGEN',                   // To token
      '0.01',                    // Amount (0.01 USDC)
      BASE_WALLET.address,       // User wallet
      '0.5'                      // 0.5% slippage
    );

    console.log('✅ Quote received!');
    console.log(`📈 Input: 0.01 USDC`);
    console.log(`📉 Output: ${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, 18)} DEGEN`);
    console.log(`🔗 Router: ${swapQuote.routerAddress}`);
    console.log('');

    // Step 2: Try approval for 0.01 USDC (use raw amount)
    console.log('🔐 Testing approval for 0.01 USDC...');
    
    const approvalData = await baseDexManager.getApprovalTransaction(
      'USDC',                    // Token
      '10000'                    // 0.01 USDC = 10000 units (6 decimals)
    );

    console.log('✅ Approval data generated!');
    console.log(`🏦 DEX Contract: ${approvalData.dexContractAddress}`);
    console.log(`📊 Amount: ${approvalData.amount}`);
    console.log('');

    // Step 3: Try executing the approval (very small amount)
    console.log('🚀 Executing micro approval...');
    
    const approvalTxData = {
      to: approvalData.dexContractAddress,
      data: approvalData.txData,
      value: '0x0'
    };

    const approvalResult = await privyWalletManager.sendTransaction(
      BASE_WALLET.walletId,
      approvalTxData,
      BASE_WALLET.chainId
    );

    if (approvalResult && approvalResult.data) {
      console.log('✅ MICRO APPROVAL SUCCESSFUL!');
      console.log(`🧾 Approval Hash: ${approvalResult.data.hash}`);
      console.log(`🔗 BaseScan: https://basescan.org/tx/${approvalResult.data.hash}`);
      
      // Wait for approval
      console.log('⏳ Waiting 5 seconds for approval confirmation...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Step 4: Try the micro swap
      console.log('🔄 Executing micro swap...');
      
      const swapTxData = {
        to: swapQuote.routerAddress,
        data: swapQuote.data,
        value: swapQuote.value || '0x0'
      };

      const swapResult = await privyWalletManager.sendTransaction(
        BASE_WALLET.walletId,
        swapTxData,
        BASE_WALLET.chainId
      );

      if (swapResult && swapResult.data) {
        console.log('🎉 MICRO SWAP SUCCESSFUL!');
        console.log(`🧾 Swap Hash: ${swapResult.data.hash}`);
        console.log(`🔗 BaseScan: https://basescan.org/tx/${swapResult.data.hash}`);
        
        return {
          success: true,
          approvalHash: approvalResult.data.hash,
          swapHash: swapResult.data.hash
        };
      } else {
        console.log('❌ Micro swap failed');
      }
    } else {
      console.log('❌ Micro approval failed');
    }

  } catch (error) {
    console.error('💥 Micro swap test failed:', error.message);
    
    if (error.message.includes('execution reverted')) {
      console.log('');
      console.log('🔍 DIAGNOSIS: Transaction reverted');
      console.log('💡 Possible causes:');
      console.log('   1. Insufficient USDC balance (most likely)');
      console.log('   2. Token not approved');
      console.log('   3. Slippage too low');
      console.log('   4. Network issues');
      console.log('');
      console.log('🎯 SOLUTION: Check wallet USDC balance on BaseScan:');
      console.log(`   https://basescan.org/address/${BASE_WALLET.address}`);
    }
    
    return { success: false, error: error.message };
  }
}

testMicroSwap().catch(console.error);
