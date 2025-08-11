import { fallbackDatabaseManager } from './dist/fallback-database-manager.js';
import dotenv from 'dotenv';

dotenv.config();

async function testFallbackDatabase() {
  console.log('🧪 Testing Fallback Database Manager...');
  
  try {
    // Test connection
    console.log('🔌 Attempting to connect...');
    const connected = await fallbackDatabaseManager.connect();
    console.log(`📊 Database Status: ${fallbackDatabaseManager.getStatus()}`);
    
    // Test ping
    const pingResult = await fallbackDatabaseManager.ping();
    console.log(`📍 Ping result: ${pingResult ? 'SUCCESS' : 'FAILED'}`);
    
    // Test user mapping
    console.log('👤 Testing user mapping...');
    const testMapping = {
      discordId: 'test_12345',
      privyWalletId: 'privy_wallet_123',
      walletAddress: '0x1234567890abcdef1234567890abcdef12345678',
      chainType: 'base',
      createdAt: new Date()
    };
    
    // Create user mapping
    const createResult = await fallbackDatabaseManager.createUserMapping(testMapping);
    console.log(`✅ User mapping created: ${createResult}`);
    
    // Check if user exists
    const hasUser = await fallbackDatabaseManager.hasUserMapping('test_12345');
    console.log(`🔍 User exists: ${hasUser}`);
    
    // Get user mapping
    const retrievedMapping = await fallbackDatabaseManager.getUserMapping('test_12345');
    console.log('📄 Retrieved mapping:', retrievedMapping);
    
    // Test whale role
    console.log('🐋 Testing whale role...');
    const whaleResult = await fallbackDatabaseManager.setWhaleRole('test_12345', true, '0.5');
    console.log(`✅ Whale role set: ${whaleResult}`);
    
    // Get whale role
    const whaleRole = await fallbackDatabaseManager.getWhaleRole('test_12345');
    console.log('🐋 Whale role:', whaleRole);
    
    // Get all whale roles
    const allWhales = await fallbackDatabaseManager.getAllWhaleRoles();
    console.log(`🐋 Total whale roles: ${allWhales.length}`);
    
    console.log('🎉 All tests completed successfully!');
    console.log(`📊 Final Status: ${fallbackDatabaseManager.getStatus()}`);
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await fallbackDatabaseManager.close();
    console.log('🔌 Database connection closed');
  }
}

testFallbackDatabase();
