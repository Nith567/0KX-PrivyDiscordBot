import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const WALLET_ADDRESS = '0x133B5eEF026E807ee8Af03Dc5480c534A8e0CBa3';

async function checkCurrentBalance() {
  console.log('🔍 Checking Current Wallet Balance\n');
  console.log(`📍 Wallet: ${WALLET_ADDRESS}`);
  console.log(`🔗 BaseScan: https://basescan.org/address/${WALLET_ADDRESS}`);
  console.log('');
  
  console.log('💡 Please check BaseScan to see:');
  console.log('   1. Current ETH balance');
  console.log('   2. Current DEGEN token balance');
  console.log('   3. Current USDC balance');
  console.log('   4. Recent transaction history');
  console.log('');
  
  console.log('❓ Key Questions:');
  console.log('   • Do you see DEGEN tokens in your wallet?');
  console.log('   • Did the DEGEN get converted back to ETH/WETH?');
  console.log('   • Are there any additional transactions after the swap?');
  console.log('');
  
  console.log('🔍 Transaction to analyze:');
  console.log('   📱 https://basescan.org/tx/0x1bca1a72f6da8d9442a4ed772c1970343f62ba34465970af524e7f6c30b8fa94');
  console.log('');
  
  // Let's try to understand what happened by checking if this is normal DEX behavior
  console.log('🤔 Possible explanations:');
  console.log('   1. MEV bot sandwich attack (front-run + back-run)');
  console.log('   2. Auto-rebalancing by the DEX router');
  console.log('   3. Failed swap with automatic revert');
  console.log('   4. Multi-hop routing through multiple pools');
  console.log('');
}

checkCurrentBalance().catch(console.error);
