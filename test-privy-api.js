// Quick test to verify Privy API credentials
import * as dotenv from 'dotenv';

dotenv.config();

async function testPrivyAPI() {
    console.log('🔑 Testing Privy API Credentials');
    console.log('================================');
    
    const appId = process.env.PRIVY_APP_ID;
    const appSecret = process.env.PRIVY_APP_SECRET;
    
    console.log('📋 App ID:', appId ? `${appId.substring(0, 10)}...` : 'Not set');
    console.log('🔐 App Secret:', appSecret ? `${appSecret.substring(0, 10)}...` : 'Not set');
    
    if (!appId || !appSecret) {
        console.log('❌ Missing credentials in .env file');
        return;
    }
    
    try {
        console.log('\n📞 Making test API call to Privy...');
        
        // Create Basic Auth header
        const credentials = Buffer.from(`${appId}:${appSecret}`).toString('base64');
        
        const response = await fetch('https://api.privy.io/v1/wallets', {
            method: 'GET',
            headers: {
                'Authorization': `Basic ${credentials}`,
                'privy-app-id': appId,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('📊 Response Status:', response.status);
        console.log('📊 Response Status Text:', response.statusText);
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ API call successful!');
            console.log('📋 Response data:');
            console.log(JSON.stringify(data, null, 2));
            
            if (data.data && Array.isArray(data.data)) {
                console.log(`\n📊 Total wallets in your Privy app: ${data.data.length}`);
            }
            
        } else {
            const errorText = await response.text();
            console.log('❌ API call failed');
            console.log('🔍 Error response:', errorText);
            
            if (response.status === 401) {
                console.log('🚨 Authentication failed - check your credentials');
            } else if (response.status === 403) {
                console.log('🚨 Forbidden - check your app permissions');
            }
        }
        
    } catch (error) {
        console.error('❌ Network error:', error.message);
    }
}

// Also test creating a wallet
async function testCreateWallet() {
    console.log('\n🆕 Testing wallet creation...');
    
    const appId = process.env.PRIVY_APP_ID;
    const appSecret = process.env.PRIVY_APP_SECRET;
    
    if (!appId || !appSecret) {
        console.log('❌ Missing credentials');
        return;
    }
    
    try {
        const credentials = Buffer.from(`${appId}:${appSecret}`).toString('base64');
        
        const response = await fetch('https://api.privy.io/v1/wallets', {
            method: 'POST',
            headers: {
                'Authorization': `Basic ${credentials}`,
                'privy-app-id': appId,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                chain_type: 'ethereum',
                metadata: {
                    test: 'true',
                    created_by: 'discord_bot_test',
                    timestamp: new Date().toISOString()
                }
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
            
        } else {
            const errorText = await response.text();
            console.log('❌ Wallet creation failed');
            console.log('🔍 Error:', errorText);
        }
        
    } catch (error) {
        console.error('❌ Error creating wallet:', error.message);
    }
}

async function runTests() {
    await testPrivyAPI();
    await testCreateWallet();
    
    console.log('\n🎉 Test complete!');
    console.log('\nIf both tests passed, your Privy integration is ready! 🚀');
    console.log('You can now use the /privywallet commands in your Discord bot.');
}

runTests();
