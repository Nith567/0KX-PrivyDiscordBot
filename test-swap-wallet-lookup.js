import { databaseManager } from './dist/database-manager.js';
import { userMappingManager } from './dist/user-mapping-manager.js';
import { walletManagerMongo } from './dist/wallet-manager-mongo.js';
import dotenv from 'dotenv';

dotenv.config();

async function testSwapWalletLookup() {
  console.log('🧪 Testing swap wallet lookup functionality...');
  
  try {
    // Connect to database
    await databaseManager.connect();
    console.log('✅ Database connected');
    
    const testDiscordId = `swap_test_${Date.now()}`;
    
    // Test 1: Check wallet lookup when no wallet exists
    console.log('\n📋 Test 1: Testing wallet lookup with no wallet...');
    
    // Check for Privy wallet
    const privyMapping = await userMappingManager.getMapping(testDiscordId);
    console.log(`🔍 Privy wallet check: ${privyMapping ? 'Found' : 'None'}`);
    
    // Check for legacy wallet
    const legacyWallet = await databaseManager.getLegacyWallet(testDiscordId);
    console.log(`🔍 Legacy wallet check: ${legacyWallet ? 'Found' : 'None'}`);
    
    if (!privyMapping && !legacyWallet) {
      console.log('✅ Correctly detected no wallet exists');
    }
    
    // Test 2: Create a legacy wallet and test lookup
    console.log('\n🔐 Test 2: Creating legacy wallet and testing lookup...');
    const newWallet = await walletManagerMongo.createWallet(testDiscordId);
    console.log(`✅ Created legacy wallet: ${newWallet.address}`);
    
    // Test wallet lookup logic (same as in swap command)
    let userWalletAddress = null;
    let walletType = null;
    
    // First check for Privy wallet (preferred)
    const privyMappingCheck = await userMappingManager.getMapping(testDiscordId);
    if (privyMappingCheck) {
      userWalletAddress = privyMappingCheck.walletAddress;
      walletType = 'privy';
      console.log(`🔍 Found Privy wallet: ${userWalletAddress}`);
    } else {
      // Check for legacy wallet in MongoDB
      const legacyWalletCheck = await databaseManager.getLegacyWallet(testDiscordId);
      if (legacyWalletCheck) {
        userWalletAddress = legacyWalletCheck.address;
        walletType = 'legacy';
        console.log(`🔍 Found legacy wallet: ${userWalletAddress}`);
      }
    }
    
    if (userWalletAddress && walletType === 'legacy') {
      console.log('✅ Wallet lookup logic working correctly');
      console.log(`📍 Address: ${userWalletAddress}`);
      console.log(`💼 Type: ${walletType}`);
    } else {
      console.log('❌ Wallet lookup logic failed');
    }
    
    // Test 3: Simulate what happens in swap command
    console.log('\n🔄 Test 3: Simulating swap command wallet detection...');
    
    if (!userWalletAddress) {
      console.log('❌ No wallet found - swap would show create wallet message');
    } else {
      console.log('✅ Wallet found - swap would proceed with:');
      console.log(`   📍 Address: ${userWalletAddress}`);
      console.log(`   💼 Type: ${walletType}`);
      console.log(`   🔧 Transaction method: ${walletType === 'privy' ? 'privyWalletManager.sendTransaction' : 'walletManagerMongo.sendTransaction'}`);
    }
    
    console.log('\n🎉 Swap wallet lookup test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await databaseManager.disconnect();
    console.log('🔌 Database connection closed');
  }
}

testSwapWalletLookup();
