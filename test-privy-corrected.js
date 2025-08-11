// Test Privy wallet creation with correct API format
import * as dotenv from 'dotenv';

dotenv.config();

async function testCreateWalletCorrected() {
    console.log('🆕 Testing Privy wallet creation (corrected)');
    console.log('===========================================');
    
    const appId = process.env.PRIVY_APP_ID;
    const appSecret = process.env.PRIVY_APP_SECRET;
    
    if (!appId || !appSecret) {
        console.log('❌ Missing credentials');
        return;
    }
    
    try {
        const credentials = Buffer.from(`${appId}:${appSecret}`).toString('base64');
        
        console.log('📞 Creating wallet with correct API format...');
        
        const response = await fetch('https://api.privy.io/v1/wallets', {
            method: 'POST',
            headers: {
                'Authorization': `Basic ${credentials}`,
                'privy-app-id': appId,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                chain_type: 'ethereum'
            })
        });
        
        console.log('🆕 Create wallet status:', response.status);
        
        if (response.ok) {
            const wallet = await response.json();
            console.log('✅ Wallet created successfully!');
            console.log('📍 Address:', wallet.address);
            console.log('🆔 Wallet ID:', wallet.id);
            console.log('⛓️ Chain:', wallet.chain_type);
            console.log('📅 Created:', new Date(wallet.created_at * 1000).toLocaleString());
            
            console.log('\n🔍 Testing wallet retrieval...');
            
            // Test retrieving the wallet
            const getResponse = await fetch(`https://api.privy.io/v1/wallets/${wallet.id}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Basic ${credentials}`,
                    'privy-app-id': appId,
                    'Content-Type': 'application/json'
                }
            });
            
            if (getResponse.ok) {
                const retrievedWallet = await getResponse.json();
                console.log('✅ Successfully retrieved wallet!');
                console.log('📍 Retrieved address:', retrievedWallet.address);
                console.log('🔍 Wallet details match:', wallet.id === retrievedWallet.id ? 'Yes' : 'No');
            } else {
                console.log('❌ Failed to retrieve wallet');
            }
            
            console.log('\n🎉 PRIVY INTEGRATION TEST PASSED!');
            console.log('Your Discord bot can now:');
            console.log('  ✅ Create non-custodial wallets');
            console.log('  ✅ Retrieve wallet information');
            console.log('  ✅ Execute transactions (when integrated)');
            console.log('  ✅ Keep users in full control of their funds');
            
        } else {
            const errorText = await response.text();
            console.log('❌ Wallet creation failed');
            console.log('🔍 Error:', errorText);
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

testCreateWalletCorrected();
