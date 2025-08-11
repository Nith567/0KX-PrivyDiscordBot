// Test script for Privy wallet integration
import { privyWalletManager } from './dist/privy-wallet-manager.js';
import { userMappingManager } from './dist/user-mapping-manager.js';
import * as dotenv from 'dotenv';

dotenv.config();

async function testPrivyIntegration() {
    console.log('🔬 PRIVY INTEGRATION TEST');
    console.log('========================');
    
    try {
        // Test Discord user ID
        const testUserId = 'privy-test-user-456';
        
        console.log(`\n1️⃣ Testing Privy wallet creation for user: ${testUserId}`);
        
        // Clean up any existing mapping first
        if (userMappingManager.hasWallet(testUserId)) {
            userMappingManager.removeMapping(testUserId);
            console.log('🗑️ Cleaned up existing test mapping');
        }
        
        // Create a new Privy wallet
        console.log('📞 Calling Privy API to create wallet...');
        const wallet = await privyWalletManager.createWallet(testUserId, 'ethereum');
        
        if (wallet) {
            console.log('✅ Privy wallet created successfully!');
            console.log('📍 Wallet Address:', wallet.address);
            console.log('🆔 Privy Wallet ID:', wallet.id);
            console.log('⛓️ Chain Type:', wallet.chain_type);
            console.log('📅 Created At:', new Date(wallet.created_at * 1000).toLocaleDateString());
            
            // Save the mapping
            userMappingManager.addMapping(testUserId, wallet.id, wallet.address, 'ethereum');
            console.log('🔗 User mapping saved locally');
            
            // Test retrieving wallet info
            console.log('\n2️⃣ Testing wallet retrieval...');
            const retrievedWallet = await privyWalletManager.getWallet(wallet.id);
            if (retrievedWallet) {
                console.log('✅ Successfully retrieved wallet from Privy');
                console.log('📍 Retrieved Address:', retrievedWallet.address);
            } else {
                console.log('❌ Failed to retrieve wallet');
            }
            
            // Test mapping lookup
            console.log('\n3️⃣ Testing user mapping lookup...');
            const mapping = userMappingManager.getMapping(testUserId);
            if (mapping) {
                console.log('✅ Successfully found user mapping');
                console.log('🔗 Mapped to Privy wallet:', mapping.privyWalletId);
                console.log('📍 Address from mapping:', mapping.walletAddress);
            } else {
                console.log('❌ Failed to find user mapping');
            }
            
        } else {
            console.log('❌ Failed to create Privy wallet');
            console.log('🔍 Check your Privy credentials in .env file');
            console.log('📋 Current App ID:', process.env.PRIVY_APP_ID ? 'Set' : 'Not set');
            console.log('🔑 Current App Secret:', process.env.PRIVY_APP_SECRET ? 'Set' : 'Not set');
        }
        
        console.log('\n🛡️ SECURITY COMPARISON:');
        console.log('CUSTODIAL (old system):');
        console.log('  ❌ Private keys stored encrypted on your server');
        console.log('  ❌ You can decrypt and see all private keys');
        console.log('  ❌ Single point of failure (.env file)');
        
        console.log('\nPRIVY (new system):');
        console.log('  ✅ NO private keys stored on your server');
        console.log('  ✅ You CANNOT see users\' private keys');
        console.log('  ✅ Multi-party computation (MPC) security');
        console.log('  ✅ Users control their own funds');
        
        console.log('\n📊 What\'s stored locally with Privy:');
        if (userMappingManager.hasWallet(testUserId)) {
            const mapping = userMappingManager.getMapping(testUserId);
            console.log('💾 Only non-sensitive mapping data:');
            console.log('  - Discord ID:', mapping?.discordId);
            console.log('  - Privy Wallet ID:', mapping?.privyWalletId);
            console.log('  - Public Address:', mapping?.walletAddress);
            console.log('  - Creation Date:', mapping?.createdAt);
            console.log('  - Chain Type:', mapping?.chainType);
            console.log('🔒 NO private keys, NO sensitive data!');
        }
        
        // Clean up test data
        if (userMappingManager.hasWallet(testUserId)) {
            userMappingManager.removeMapping(testUserId);
            console.log('\n🗑️ Test mapping cleaned up');
        }
        
    } catch (error) {
        console.error('❌ Error during Privy test:', error);
        
        if (error.message.includes('Missing Privy credentials')) {
            console.log('🔧 SOLUTION: Make sure your .env file has:');
            console.log('   PRIVY_APP_ID=cmdx0623400sll80ciouitzld');
            console.log('   PRIVY_APP_SECRET=54FreREy4JgzRuysewGhD9Twppi9kNPjwEDwRKYDTpZxxrg96tgTVxR4Mb4LcFgnkvvNqQfteH7Huqu7rwLL2gkE');
        }
    }
}

console.log('🚀 Starting Privy integration test...\n');
testPrivyIntegration();
