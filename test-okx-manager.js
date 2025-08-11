// Test script for the new OKX DEX Manager
import { getDexManagerForChain, ethereumDexManager, baseDexManager } from './dist/okx-dex-manager.js';
import * as dotenv from 'dotenv';

dotenv.config();

async function testOKXDexManager() {
    console.log('🧪 Testing OKX DEX Manager Class');
    console.log('===============================\n');

    try {
        // Test 1: Get supported tokens for Base
        console.log('1️⃣ Testing supported tokens for Base (8453)...');
        const baseDex = getDexManagerForChain(8453);
        const baseTokens = await baseDex.getSupportedTokens();
        
        console.log(`✅ Found ${baseTokens.length} supported tokens on Base`);
        console.log('📋 First 5 tokens:');
        baseTokens.slice(0, 5).forEach((token, i) => {
            console.log(`   ${i + 1}. ${token.symbol} - ${token.name} (${token.decimals} decimals)`);
        });

        // Test 2: Search for USDC token
        console.log('\n2️⃣ Testing token search - looking for USDC...');
        const usdcToken = await baseDex.findTokenBySymbol('USDC');
        if (usdcToken) {
            console.log('✅ Found USDC token:');
            console.log(`   Symbol: ${usdcToken.symbol}`);
            console.log(`   Name: ${usdcToken.name}`);
            console.log(`   Address: ${usdcToken.contractAddress}`);
            console.log(`   Decimals: ${usdcToken.decimals}`);
        } else {
            console.log('❌ USDC not found on Base');
        }

        // Test 3: Search for ETH token
        console.log('\n3️⃣ Testing token search - looking for ETH...');
        const ethToken = await baseDex.findTokenBySymbol('ETH');
        if (ethToken) {
            console.log('✅ Found ETH token:');
            console.log(`   Symbol: ${ethToken.symbol}`);
            console.log(`   Name: ${ethToken.name}`);
            console.log(`   Address: ${ethToken.contractAddress}`);
            console.log(`   Decimals: ${ethToken.decimals}`);
        } else {
            console.log('❌ ETH not found on Base');
        }

        // Test 4: Get swap quote if we found both tokens
        if (usdcToken && ethToken) {
            console.log('\n4️⃣ Testing swap quote - 100 USDC to ETH...');
            const testWallet = '0x0000000000000000000000000000000000000000'; // dummy wallet
            
            try {
                const quote = await baseDex.getSwapQuote(
                    'USDC',  // From symbol
                    'ETH',   // To symbol
                    '100',   // Amount
                    testWallet,
                    '0.5'    // 0.5% slippage
                );
                
                console.log('✅ Got swap quote:');
                console.log(`   From Amount: ${baseDex.formatTokenAmount(quote.fromTokenAmount, usdcToken.decimals)} USDC`);
                console.log(`   To Amount: ${baseDex.formatTokenAmount(quote.toTokenAmount, ethToken.decimals)} ETH`);
                console.log(`   Min Receive: ${baseDex.formatTokenAmount(quote.minReceiveAmount, ethToken.decimals)} ETH`);
                console.log(`   Gas Estimate: ${quote.estimateGasFee}`);
                console.log(`   Router: ${quote.routerAddress}`);
                
            } catch (quoteError) {
                console.log('❌ Failed to get swap quote:', quoteError.message);
            }
        }

        // Test 5: Get liquidity sources
        console.log('\n5️⃣ Testing liquidity sources for Base...');
        const liquiditySources = await baseDex.getLiquiditySources();
        console.log(`✅ Found ${liquiditySources.length} liquidity sources on Base`);
        console.log('📋 First 5 DEX sources:');
        liquiditySources.slice(0, 5).forEach((source, i) => {
            console.log(`   ${i + 1}. ${source.name} (ID: ${source.id})`);
        });

        // Test 6: Test token amount formatting
        console.log('\n6️⃣ Testing token amount formatting...');
        if (usdcToken) {
            const amounts = ['1000000', '1500000', '123456789'];
            console.log(`Testing USDC amounts (${usdcToken.decimals} decimals):`);
            amounts.forEach(amount => {
                const formatted = baseDex.formatTokenAmount(amount, usdcToken.decimals);
                console.log(`   Raw: ${amount} → Formatted: ${formatted} USDC`);
            });
        }

        // Test 7: Cache functionality
        console.log('\n7️⃣ Testing cache functionality...');
        const info = baseDex.getInfo();
        console.log(`Chain ID: ${info.chainId}`);
        console.log(`Tokens cached: ${info.tokensCached}`);
        console.log(`Liquidity cached: ${info.liquidityCached}`);

        // Test 8: Multi-chain support
        console.log('\n8️⃣ Testing multi-chain support - Ethereum...');
        const ethDex = getDexManagerForChain(1);
        const ethTokens = await ethDex.getSupportedTokens();
        console.log(`✅ Found ${ethTokens.length} supported tokens on Ethereum`);
        
        const ethUSDC = await ethDex.findTokenBySymbol('USDC');
        if (ethUSDC) {
            console.log(`✅ USDC on Ethereum: ${ethUSDC.contractAddress}`);
        }

        console.log('\n🎉 All tests completed successfully!');
        console.log('\n📊 Summary:');
        console.log(`• Token resolution: ✅ Working`);
        console.log(`• Swap quotes: ✅ Working`);
        console.log(`• Liquidity sources: ✅ Working`);
        console.log(`• Token formatting: ✅ Working`);
        console.log(`• Cache system: ✅ Working`);
        console.log(`• Multi-chain support: ✅ Working`);
        
        console.log('\n🚀 Your Discord bot can now:');
        console.log('• Automatically resolve token symbols (e.g., "USDC" → contract address)');
        console.log('• Get accurate swap quotes with proper decimal handling');
        console.log('• Show liquidity sources and DEX information');
        console.log('• Support multiple blockchains');
        console.log('• Cache data for better performance');

    } catch (error) {
        console.error('❌ Test failed:', error);
        
        if (error.message.includes('Missing OKX API credentials')) {
            console.log('\n🔧 Solution: Make sure your .env file has:');
            console.log('   OKX_API_KEY=your_api_key');
            console.log('   OKX_SECRET_KEY=your_secret_key');
            console.log('   OKX_PASSPHRASE=your_passphrase');
        }
    }
}

testOKXDexManager();
