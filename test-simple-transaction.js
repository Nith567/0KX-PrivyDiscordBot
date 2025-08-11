import * as dotenv from 'dotenv';
import { privyWalletManager } from './dist/privy-wallet-manager.js';

// Load environment variables
dotenv.config();

const BASE_WALLET = {
  address: '0x133B5eEF026E807ee8Af03Dc5480c534A8e0CBa3',
  walletId: 'g9d8wzt6chbpy0bt47flpft1',
  chainId: '8453' // Base chain
};

async function testSimpleTransaction() {
  console.log('🧪 Testing Simple Transaction\n');

  try {
    // Test sending a very simple transaction
    const simpleTransactionData = {
      to: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', // USDC contract
      data: '0x095ea7b3000000000000000000000000833589fcd6edb6e08f4c7c32d4f71b54bda029130000000000000000000000000000000000000000000000000000000000000001', // Simple approve 1 wei
      value: '0x0' // No ETH value
    };

    console.log('📋 Transaction Data:');
    console.log(JSON.stringify(simpleTransactionData, null, 2));
    console.log('');

    console.log('🚀 Sending transaction...');
    const result = await privyWalletManager.sendTransaction(
      BASE_WALLET.walletId,
      simpleTransactionData,
      BASE_WALLET.chainId
    );

    if (result) {
      console.log('✅ Transaction successful!');
      console.log('📊 Result:', JSON.stringify(result, null, 2));
    } else {
      console.log('❌ Transaction failed - null result');
    }

  } catch (error) {
    console.error('💥 Test failed:', error.message);
  }
}

testSimpleTransaction().catch(console.error);
