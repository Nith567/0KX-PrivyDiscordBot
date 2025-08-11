// Test script to show security analysis
import { walletManager } from './dist/wallet-manager.js';
import * as dotenv from 'dotenv';
import * as fs from 'fs';

dotenv.config();

async function securityAnalysis() {
    console.log('� SECURITY ANALYSIS - What can developers see?');
    console.log('================================================');
    
    try {
        // Clean up any existing test wallet first
        walletManager.deleteWallet('security-test-user-123');
        
        // Test with a dummy Discord ID
        const testUserId = 'security-test-user-123';
        console.log(`\n1️⃣ Creating test wallet for user: ${testUserId}`);
        
        const wallet = await walletManager.createWallet(testUserId);
        console.log('✅ Wallet created!');
        console.log('📍 Public Address:', wallet.address);
        console.log('📅 Created:', wallet.createdAt);
        
        // Show what's stored in the file
        console.log('\n2️⃣ What developers can see in data/wallets.json:');
        const fileContent = fs.readFileSync('./data/wallets.json', 'utf8');
        const walletData = JSON.parse(fileContent);
        console.log('📁 Raw file content:');
        console.log(JSON.stringify(walletData, null, 2));
        
        // Show the encrypted private key
        console.log('\n3️⃣ The encrypted private key looks like:');
        console.log('🔒 Encrypted:', walletData.wallets[testUserId].encryptedPrivateKey);
        console.log('⚠️  This is ENCRYPTED and useless without the master key!');
        
        // Test export to show what the actual private key looks like
        console.log('\n4️⃣ What the ACTUAL private key looks like (decrypted):');
        const actualPrivateKey = walletManager.exportPrivateKey(testUserId);
        console.log('� Real Private Key:', actualPrivateKey);
        console.log('⚠️  This is what users get when they export!');
        
        // Show encryption key location
        console.log('\n5️⃣ Security depends on your master encryption key:');
        console.log('🗝️  Encryption key from .env:', process.env.WALLET_ENCRYPTION_KEY ? 'Set' : 'Not set');
        console.log('📂 Location: In your .env file');
        
        console.log('\n🛡️  SECURITY SUMMARY:');
        console.log('✅ Private keys are encrypted in storage');
        console.log('❌ But anyone with .env file access can decrypt them');
        console.log('❌ Server admin/developer CAN see private keys if they have .env access');
        console.log('⚠️  This is a CUSTODIAL wallet system (you control the master key)');
        
        // Clean up
        walletManager.deleteWallet(testUserId);
        console.log('\n🗑️ Test wallet deleted');
        
    } catch (error) {
        console.error('❌ Error during security analysis:', error);
    }
}

securityAnalysis();
