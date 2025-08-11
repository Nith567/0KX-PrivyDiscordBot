import { databaseManager } from './dist/database-manager.js';
import * as dotenv from 'dotenv';

dotenv.config();

async function testMongoConnection() {
  console.log('🔄 Testing MongoDB connection...');
  
  try {
    // Test connection
    await databaseManager.connect();
    console.log('✅ Connected to MongoDB successfully!');
    
    // Test ping
    const pingResult = await databaseManager.ping();
    console.log(`📍 Database ping: ${pingResult ? 'SUCCESS' : 'FAILED'}`);
    
    // Test basic operations
    console.log('🧪 Testing basic operations...');
    
    // Test user mapping creation
    const testMapping = {
      discordId: 'test_123456789',
      privyWalletId: 'test_wallet_123',
      walletAddress: '0x1234567890abcdef1234567890abcdef12345678',
      chainType: 'base',
      createdAt: new Date()
    };
    
    const createResult = await databaseManager.createUserMapping(testMapping);
    console.log(`✅ Create test mapping: ${createResult ? 'SUCCESS' : 'FAILED'}`);
    
    if (createResult) {
      // Test retrieval
      const retrievedMapping = await databaseManager.getUserMapping('test_123456789');
      console.log(`✅ Retrieve test mapping: ${retrievedMapping ? 'SUCCESS' : 'FAILED'}`);
      
      if (retrievedMapping) {
        console.log('📋 Retrieved mapping:', {
          discordId: retrievedMapping.discordId,
          walletAddress: retrievedMapping.walletAddress,
          chainType: retrievedMapping.chainType
        });
      }
      
      // Test whale status update
      const whaleUpdateResult = await databaseManager.updateUserWhaleStatus('test_123456789', true);
      console.log(`✅ Update whale status: ${whaleUpdateResult ? 'SUCCESS' : 'FAILED'}`);
    }
    
    // Get final stats
    const allMappings = await databaseManager.getAllUserMappings();
    console.log(`📊 Total user mappings in database: ${allMappings.length}`);
    
    const allLegacyWallets = await databaseManager.getAllLegacyWallets();
    console.log(`📊 Total legacy wallets in database: ${allLegacyWallets.length}`);
    
    console.log('🎉 MongoDB test completed successfully!');
    
  } catch (error) {
    console.error('❌ MongoDB test failed:', error);
  } finally {
    await databaseManager.disconnect();
    process.exit(0);
  }
}

// Run the test
testMongoConnection();
