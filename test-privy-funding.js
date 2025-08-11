import * as dotenv from 'dotenv';
import { privyWalletManager } from './dist/privy-wallet-manager.js';

// Load environment variables
dotenv.config();

async function testPrivyWalletFunding() {
  console.log('💳 Testing Privy Wallet Funding Flow\n');
  console.log('=' .repeat(60));

  try {
    // Step 1: Create a wallet for a test Discord user
    console.log('📱 Step 1: Creating Privy wallet...');
    const discordUserId = 'test-user-12345';
    
    const wallet = await privyWalletManager.createWallet(discordUserId, 'ethereum');
    
    if (!wallet) {
      console.log('❌ Failed to create wallet');
      return;
    }

    console.log('✅ Wallet created successfully!');
    console.log(`📍 Wallet Address: ${wallet.address}`);
    console.log(`🆔 Wallet ID: ${wallet.id}`);
    console.log(`⛓️  Chain Type: ${wallet.chain_type}`);
    console.log(`📅 Created: ${new Date(wallet.created_at * 1000).toLocaleString()}`);
    console.log('');

    // Step 2: Show funding instructions
    console.log('💰 Step 2: FUNDING INSTRUCTIONS');
    console.log('=' .repeat(40));
    console.log('🚨 IMPORTANT: You need to fund this wallet before using it!');
    console.log('');
    console.log('📝 To fund your wallet:');
    console.log(`1. Copy this address: ${wallet.address}`);
    console.log('2. Send ETH to this address for gas fees');
    console.log('3. Send tokens (USDC, USDT, etc.) to swap');
    console.log('');
    console.log('💡 Recommended amounts:');
    console.log('   • 0.01-0.1 ETH for gas fees');
    console.log('   • Any amount of tokens you want to swap');
    console.log('');
    console.log('🔍 You can check your balance at:');
    console.log(`   • Etherscan: https://etherscan.io/address/${wallet.address}`);
    console.log(`   • MetaMask: Add ${wallet.address} as a watch-only wallet`);
    console.log('');

    // Step 3: Simulate checking balance (would need RPC for real check)
    console.log('⚖️  Step 3: Balance Check');
    console.log('=' .repeat(40));
    console.log('🔄 To check if wallet is funded, we would call:');
    console.log('   • eth_getBalance for ETH');
    console.log('   • balanceOf for ERC20 tokens');
    console.log('');
    console.log('💡 Once funded, you can:');
    console.log('   1. Get token approval with /approve command');
    console.log('   2. Execute swaps with /swap command');
    console.log('');

    // Step 4: Show wallet management
    console.log('🔧 Step 4: Wallet Management');
    console.log('=' .repeat(40));
    
    // Get wallet info
    const walletInfo = await privyWalletManager.getWallet(wallet.id);
    if (walletInfo) {
      console.log('✅ Wallet retrieval test passed');
      console.log(`📱 Retrieved wallet: ${walletInfo.address}`);
    }

    // List wallets
    const allWallets = await privyWalletManager.listWallets(10);
    console.log(`📋 Total wallets in account: ${allWallets.length}`);
    
    if (allWallets.length > 0) {
      console.log('🔝 Recent wallets:');
      allWallets.slice(0, 3).forEach((w, i) => {
        console.log(`   ${i + 1}. ${w.address} (${w.chain_type})`);
      });
    }

    console.log('');

    // Step 5: Show next steps for funding
    console.log('🚀 Step 5: Next Steps After Funding');
    console.log('=' .repeat(40));
    console.log('Once your wallet is funded, you can:');
    console.log('');
    console.log('1️⃣ CHECK BALANCE:');
    console.log('   Use Discord command: /wallet balance');
    console.log('');
    console.log('2️⃣ APPROVE TOKENS:');
    console.log('   Use Discord command: /approve <token> <amount>');
    console.log('   Example: /approve USDC 1000');
    console.log('');
    console.log('3️⃣ EXECUTE SWAP:');
    console.log('   Use Discord command: /swap USDC ETH 100');
    console.log('   This will swap 100 USDC for ETH');
    console.log('');
    console.log('4️⃣ CHECK TRANSACTION:');
    console.log('   Monitor on Etherscan using the transaction hash');
    console.log('');

    return {
      success: true,
      wallet: wallet,
      address: wallet.address,
      walletId: wallet.id
    };

  } catch (error) {
    console.error('❌ Error in wallet funding flow:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

async function testMultiChainWallets() {
  console.log('🌐 Testing Multi-Chain Wallet Creation\n');
  
  try {
    console.log('Creating wallets for Ethereum and Base...');
    
    // Create Ethereum wallet
    const ethWallet = await privyWalletManager.createWallet('test-user-eth', 'ethereum');
    if (ethWallet) {
      console.log(`✅ Ethereum wallet: ${ethWallet.address}`);
    }

    // Create Base wallet (Note: Privy might use 'ethereum' for all EVM chains)
    const baseWallet = await privyWalletManager.createWallet('test-user-base', 'ethereum');
    if (baseWallet) {
      console.log(`✅ Base wallet: ${baseWallet.address}`);
    }

    console.log('');
    console.log('💡 Note: Both wallets can be used on different chains');
    console.log('   • Same address works on Ethereum and Base');
    console.log('   • Fund the address on the specific chain you want to use');
    console.log('   • Use chainId parameter in swap commands to specify network');

  } catch (error) {
    console.error('❌ Error creating multi-chain wallets:', error);
  }
}

// Main execution
async function runWalletFundingTests() {
  console.log('🎯 Privy Wallet Funding and Management Tests');
  console.log('🕒 ' + new Date().toLocaleString());
  console.log('=' .repeat(60));
  console.log('');

  // Test main funding flow
  const result = await testPrivyWalletFunding();
  
  console.log('=' .repeat(60));
  
  // Test multi-chain support
  await testMultiChainWallets();
  
  console.log('=' .repeat(60));
  console.log('✨ Wallet funding tests completed!');
  
  if (result.success) {
    console.log('');
    console.log('🎉 SUCCESS! Your test wallet is ready for funding:');
    console.log(`📍 Address: ${result.address}`);
    console.log(`🆔 Wallet ID: ${result.walletId}`);
    console.log('');
    console.log('🔔 NEXT ACTION REQUIRED:');
    console.log('   Send some ETH and tokens to the address above');
    console.log('   Then test the swap functionality!');
  }
}

runWalletFundingTests().catch(console.error);
