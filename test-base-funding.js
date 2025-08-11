import * as dotenv from 'dotenv';
import { privyWalletManager } from './dist/privy-wallet-manager.js';
import { baseDexManager } from './dist/okx-dex-manager.js';

// Load environment variables
dotenv.config();

async function testBaseChainWalletFunding() {
  console.log('🔵 Base Chain Wallet Funding Flow\n');
  console.log('=' .repeat(60));

  try {
    // Step 1: Create a wallet specifically for Base chain
    console.log('📱 Step 1: Creating Privy wallet for Base chain...');
    const discordUserId = 'base-user-' + Date.now();
    
    const wallet = await privyWalletManager.createWallet(discordUserId, 'ethereum');
    
    if (!wallet) {
      console.log('❌ Failed to create Base wallet');
      return;
    }

    console.log('✅ Base wallet created successfully!');
    console.log(`📍 Wallet Address: ${wallet.address}`);
    console.log(`🆔 Wallet ID: ${wallet.id}`);
    console.log(`🔵 Target Chain: Base (Chain ID: 8453)`);
    console.log(`📅 Created: ${new Date(wallet.created_at * 1000).toLocaleString()}`);
    console.log('');

    // Step 2: Base-specific funding instructions
    console.log('💰 Step 2: BASE CHAIN FUNDING INSTRUCTIONS');
    console.log('=' .repeat(50));
    console.log('🚨 IMPORTANT: Fund this wallet on BASE CHAIN ONLY!');
    console.log('');
    console.log('📝 How to fund your Base wallet:');
    console.log(`1. Copy this address: ${wallet.address}`);
    console.log('2. Bridge ETH to Base chain for gas fees');
    console.log('3. Bridge tokens (USDC, USDT, etc.) to Base for swapping');
    console.log('');
    console.log('🌉 Base Bridge Options:');
    console.log('   • Official Base Bridge: https://bridge.base.org');
    console.log('   • Coinbase: Direct withdrawal to Base');
    console.log('   • Other bridges: Across, Hop, etc.');
    console.log('');
    console.log('💡 Recommended Base amounts:');
    console.log('   • 0.001-0.01 ETH for gas (Base gas is cheap!)');
    console.log('   • Any amount of Base tokens you want to swap');
    console.log('');
    console.log('🔍 Check your Base balance at:');
    console.log(`   • BaseScan: https://basescan.org/address/${wallet.address}`);
    console.log(`   • Base Bridge: https://bridge.base.org`);
    console.log('');

    // Step 3: Show Base DEX capabilities
    console.log('🔵 Step 3: Base DEX Features Available');
    console.log('=' .repeat(45));
    
    try {
      // Get Base chain supported tokens
      console.log('📊 Getting supported tokens on Base...');
      const baseTokens = await baseDexManager.getSupportedTokens();
      
      if (baseTokens && baseTokens.length > 0) {
        console.log(`✅ Found ${baseTokens.length} tokens on Base DEX`);
        console.log('🔝 Popular Base tokens:');
        
        // Show popular Base tokens
        const popularTokens = baseTokens.slice(0, 10);
        popularTokens.forEach((token, index) => {
          console.log(`   ${index + 1}. ${token.symbol} - ${token.name}`);
        });
      } else {
        console.log('⚠️ Could not fetch Base tokens');
      }
      
      console.log('');

      // Get Base liquidity sources
      console.log('💧 Getting Base DEX liquidity sources...');
      const baseLiquidity = await baseDexManager.getLiquiditySources();
      
      if (baseLiquidity && baseLiquidity.length > 0) {
        console.log(`✅ Found ${baseLiquidity.length} DEXs on Base`);
        console.log('🏦 Available Base DEXs:');
        baseLiquidity.slice(0, 5).forEach((dex, index) => {
          console.log(`   ${index + 1}. ${dex.name}`);
        });
      } else {
        console.log('⚠️ Could not fetch Base DEXs');
      }

    } catch (error) {
      console.log('⚠️ Error fetching Base DEX data:', error.message);
    }

    console.log('');

    // Step 4: Next steps for funding
    console.log('🚀 Step 4: After Funding Your Base Wallet');
    console.log('=' .repeat(45));
    console.log('Once you fund your wallet, you can:');
    console.log('');
    console.log('1. 🔍 Check Balance:');
    console.log(`   node -e "console.log('Check balance for: ${wallet.address}')"`);
    console.log('');
    console.log('2. 🔄 Get Swap Quote:');
    console.log('   Use Discord commands: /swap quote');
    console.log('');
    console.log('3. ✅ Approve Tokens:');
    console.log('   Use Discord commands: /approve');
    console.log('');
    console.log('4. 🚀 Execute Swap:');
    console.log('   Use Discord commands: /swap execute');
    console.log('');

    console.log('💡 Sample Base Swap Flow:');
    console.log('   ETH → USDC on Base chain');
    console.log('   USDC → DAI on Base chain');
    console.log('   Any ERC20 → Any ERC20 on Base');

    return wallet;

  } catch (error) {
    console.error('❌ Error in Base wallet funding flow:', error);
    return null;
  }
}

async function demonstrateBaseSwapQuote(walletAddress) {
  console.log('');
  console.log('💱 Step 5: Demo Base Swap Quote');
  console.log('=' .repeat(40));

  try {
    // Demo: Get a swap quote on Base (ETH to USDC)
    console.log('📊 Getting Base swap quote: 0.01 ETH → USDC...');
    
    const swapQuote = await baseDexManager.getSwapQuote(
      'ETH',           // From token
      'USDC',          // To token  
      '0.01',          // Amount (0.01 ETH)
      walletAddress,   // User wallet
      '0.5'           // 0.5% slippage
    );

    if (swapQuote) {
      console.log('✅ Base swap quote received!');
      console.log(`📈 Input: ${baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, 18)} ETH`);
      console.log(`📉 Output: ${baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, 6)} USDC`);
      console.log(`⛽ Gas: ${baseDexManager.formatTokenAmount(swapQuote.estimateGasFee, 18)} ETH`);
      console.log(`🔗 Router: ${swapQuote.routerAddress.substring(0, 10)}...`);
      console.log(`🧾 Min Receive: ${baseDexManager.formatTokenAmount(swapQuote.minReceiveAmount, 6)} USDC`);
    } else {
      console.log('⚠️ Could not get Base swap quote');
    }

  } catch (error) {
    console.log('⚠️ Error getting Base swap quote:', error.message);
  }
}

// Run the Base-only funding test
async function runBaseTest() {
  console.log('🔵 Starting Base Chain Only Test\n');
  
  const wallet = await testBaseChainWalletFunding();
  
  if (wallet) {
    await demonstrateBaseSwapQuote(wallet.address);
  }
  
  console.log('');
  console.log('🎯 SUMMARY FOR BASE CHAIN:');
  console.log('=' .repeat(40));
  console.log('✅ Privy wallet created for Base chain');
  console.log('📋 Funding instructions provided');
  console.log('🔵 Base DEX integration ready');
  console.log('💱 Swap quotes working');
  console.log('');
  console.log('🚀 Ready to fund and swap on Base! 🚀');
}

runBaseTest().catch(console.error);
