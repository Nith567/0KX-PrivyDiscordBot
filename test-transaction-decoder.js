import { ethereumDexManager } from './dist/okx-dex-manager.js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function testTransactionDecoding() {
  console.log('🧪 Testing Transaction Decoding Functionality\n');

  // Example transaction data from your code snippet
  const approveTransaction = "0x095ea7b300000000000000000000000057df6092665eb6058de53939612413ff4b09114e0000000000000000000000000000000000000000000000000000000000989680";
  
  const swapTransaction = "0xb80c2f090000000000000000000000000000000000000000000000000000000000032e91000000000000000000000000fde4c96c8593536e31f229ea8f37b2ada2699bb2000000000000000000000000833589fcd6edb6e08f4c7c32d4f71b54bda0291300000000000000000000000000000000000000000000000000000000000186a0000000000000000000000000000000000000000000000000000000000001730a0000000000000000000000000000000000000000000000000000000068804ef6000000000000000000000000000000000000000000000000000000000000012000000000000000000000000000000000000000000000000000000000000001600000000000000000000000000000000000000000000000000000000000000440000000000000000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000186a0000000000000000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000000200000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000002000000000000000000000000000000000000000000000000000000000000000a000000000000000000000000000000000000000000000000000000000000000e000000000000000000000000000000000000000000000000000000000000001200000000000000000000000000000000000000000000000000000000000000160000000000000000000000000fde4c96c8593536e31f229ea8f37b2ada2699bb20000000000000000000000000000000000000000000000000000000000000001000000000000000000000000411d2c093e4c2e69bf0d8e94be1bf13dadd879c60000000000000000000000000000000000000000000000000000000000000001000000000000000000000000411d2c093e4c2e69bf0d8e94be1bf13dadd879c60000000000000000000000000000000000000000000000000000000000000001800000000000000000002710d56da2b74ba826f19015e6b7dd9dae1903e85da10000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000002000000000000000000000000000000000000000000000000000000000000000a0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000400000000000000000000000000000000000000000000000000000000000000040000000000000000000000000fde4c96c8593536e31f229ea8f37b2ada2699bb2000000000000000000000000833589fcd6edb6e08f4c7c32d4f71b54bda029130000000000000000000000000000000000000000000000000000000000000000";

  try {
    // Test approve transaction decoding
    console.log('📋 Testing APPROVE transaction:');
    console.log('Data:', approveTransaction.substring(0, 50) + '...');
    
    const approveDecoded = await ethereumDexManager.decodeTransactionData(approveTransaction);
    console.log('Decoded:', approveDecoded);
    
    const approveDesc = await ethereumDexManager.getTransactionDescription(approveTransaction);
    console.log('Description:', approveDesc);
    console.log('');

    // Test swap transaction decoding  
    console.log('📋 Testing SWAP transaction:');
    console.log('Data:', swapTransaction.substring(0, 50) + '...');
    
    const swapDecoded = await ethereumDexManager.decodeTransactionData(swapTransaction);
    console.log('Decoded:', swapDecoded);
    
    const swapDesc = await ethereumDexManager.getTransactionDescription(swapTransaction, '100000');
    console.log('Description:', swapDesc);
    console.log('');

  } catch (error) {
    console.error('❌ Error testing transaction decoding:', error);
  }
}

async function testOKXAPISignature() {
  console.log('🔐 Testing OKX API Signature Setup\n');

  try {
    // Test getting supported tokens (this will use our signature setup)
    console.log('📊 Getting supported tokens for Ethereum...');
    const tokens = await ethereumDexManager.getSupportedTokens();
    
    if (tokens && tokens.length > 0) {
      console.log(`✅ Successfully authenticated with OKX API`);
      console.log(`📈 Found ${tokens.length} supported tokens`);
      console.log('🔝 Top 5 tokens:', tokens.slice(0, 5).map(t => `${t.symbol} (${t.name})`));
    } else {
      console.log('⚠️ No tokens returned - check API credentials');
    }
    
    console.log('');

    // Test getting liquidity sources
    console.log('💧 Getting liquidity sources for Ethereum...');
    const liquiditySources = await ethereumDexManager.getLiquiditySources();
    
    if (liquiditySources && liquiditySources.length > 0) {
      console.log(`✅ Found ${liquiditySources.length} liquidity sources`);
      console.log('🏦 DEXs:', liquiditySources.slice(0, 5).map(l => l.name));
    } else {
      console.log('⚠️ No liquidity sources returned');
    }

  } catch (error) {
    console.error('❌ Error testing OKX API:', error);
  }
}

// Run both tests
async function runAllTests() {
  console.log('🚀 Starting OKX DEX API and Transaction Decoder Tests\n');
  console.log('=' .repeat(60));
  
  await testOKXAPISignature();
  console.log('=' .repeat(60));
  await testTransactionDecoding();
  
  console.log('✨ Tests completed!');
}

runAllTests().catch(console.error);
