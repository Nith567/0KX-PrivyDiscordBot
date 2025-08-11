import * as dotenv from 'dotenv';
import { baseDexManager } from './dist/okx-dex-manager.js';

// Load environment variables
dotenv.config();

async function testApprovalData() {
  console.log('🔍 Testing OKX Approval Data Generation\n');

  try {
    // Get USDC token details
    const supportedTokens = await baseDexManager.getSupportedTokens();
    const usdcToken = supportedTokens.find(token => 
      token.symbol.toLowerCase() === 'usdc'
    );

    if (!usdcToken) {
      throw new Error('USDC token not found');
    }

    console.log('📋 USDC Token Details:');
    console.log(`   Contract: ${usdcToken.contractAddress}`);
    console.log(`   Decimals: ${usdcToken.decimals}`);
    console.log('');

    // Test different approval amounts
    const testAmounts = [
      '100000', // 0.1 USDC (6 decimals)
      '1000000', // 1 USDC
      '100', // 0.0001 USDC
    ];

    for (const amount of testAmounts) {
      console.log(`🔐 Testing approval for ${amount} raw units...`);
      
      try {
        const approvalData = await baseDexManager.getApprovalTransaction(
          usdcToken.contractAddress,
          amount
        );

        if (approvalData) {
          console.log('✅ Approval data generated successfully!');
          console.log(`   DEX Contract: ${approvalData.dexContractAddress}`);
          console.log(`   Amount: ${approvalData.amount}`);
          console.log(`   TX Data Length: ${approvalData.txData.length}`);
          console.log(`   TX Data Preview: ${approvalData.txData.substring(0, 50)}...`);
          
          // Parse the approval data to see what's in it
          console.log('   Raw approval data:');
          console.log('   ', JSON.stringify(approvalData, null, 4));
        } else {
          console.log('❌ No approval data returned');
        }
      } catch (error) {
        console.error(`❌ Error generating approval for ${amount}:`, error.message);
      }
      
      console.log('');
    }

  } catch (error) {
    console.error('💥 Test failed:', error.message);
  }
}

testApprovalData().catch(console.error);
