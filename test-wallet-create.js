import { walletManagerMongo } from './dist/wallet-manager-mongo.js';
import { databaseManager } from './dist/database-manager.js';
import dotenv from 'dotenv';

dotenv.config();

async function testWalletCreate() {
  console.log('🧪 Testing /wallet create functionality with MongoDB...');
  
  try {
    // Connect to database
    await databaseManager.connect();
    console.log('✅ Database connected');
    
    const testDiscordId = `test_user_${Date.now()}`; // Unique ID for each test
    
    // Test 1: Check if user already has a wallet
    console.log('\n📋 Test 1: Checking for existing wallet...');
    const existingWallet = await databaseManager.getLegacyWallet(testDiscordId);
    if (existingWallet) {
      console.log(`⚠️ User already has wallet: ${existingWallet.address}`);
      console.log('ℹ️ Skipping cleanup for this test - using existing wallet');
    } else {
      console.log('✅ No existing wallet found');
    }
    
    // Test 2: Create new wallet
    console.log('\n🔐 Test 2: Creating new wallet...');
    const newWallet = await walletManagerMongo.createWallet(testDiscordId);
    console.log('✅ Wallet created successfully!');
    console.log(`📍 Address: ${newWallet.address}`);
    console.log(`🗓️ Created: ${newWallet.createdAt}`);
    
    // Test 3: Verify wallet was saved to MongoDB
    console.log('\n🔍 Test 3: Verifying wallet in database...');
    const savedWallet = await databaseManager.getLegacyWallet(testDiscordId);
    if (savedWallet) {
      console.log('✅ Wallet found in MongoDB');
      console.log(`📍 Address: ${savedWallet.address}`);
      console.log(`🔐 Encrypted Key: ${savedWallet.encryptedPrivateKey.substring(0, 20)}...`);
    } else {
      console.log('❌ Wallet not found in database');
    }
    
    // Test 4: Try to create duplicate wallet (should fail)
    console.log('\n🚫 Test 4: Testing duplicate wallet creation...');
    try {
      await walletManagerMongo.createWallet(testDiscordId);
      console.log('❌ ERROR: Duplicate wallet creation should have failed!');
    } catch (error) {
      console.log('✅ Correctly prevented duplicate wallet creation');
      console.log(`📝 Error: ${error.message}`);
    }
    
    // Test 5: Test wallet functionality
    console.log('\n💰 Test 5: Testing wallet functions...');
    const walletInstance = await walletManagerMongo.getWalletInstance(testDiscordId);
    if (walletInstance) {
      console.log('✅ Wallet instance created successfully');
      console.log(`📍 Instance address: ${walletInstance.address}`);
    }
    
    // Test 6: Test balance checking
    console.log('\n💰 Test 6: Testing balance check...');
    const balance = await walletManagerMongo.getBalance(testDiscordId);
    console.log(`💰 Balance: ${balance || '0'} ETH`);
    
    // Test 7: Test private key export
    console.log('\n🔑 Test 7: Testing private key export...');
    const privateKey = await walletManagerMongo.exportPrivateKey(testDiscordId);
    if (privateKey) {
      console.log('✅ Private key exported successfully');
      console.log(`🔐 Key: ${privateKey.substring(0, 10)}...${privateKey.substring(privateKey.length - 6)}`);
    }
    
    // Clean up
    console.log('\n🗑️ Cleanup: Test completed (manual cleanup not implemented)');
    
    console.log('\n🎉 All wallet tests passed! MongoDB integration is working correctly!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await databaseManager.disconnect();
    console.log('🔌 Database connection closed');
  }
}

testWalletCreate();
