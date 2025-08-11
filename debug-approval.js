import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Let's debug the approval amount
console.log('🔍 DEBUGGING APPROVAL AMOUNT');
console.log('=' .repeat(40));

// Check what 50 DEGEN should be in raw format
const degenDecimals = 18;
const approvalAmount = '50';
const approvalWithDecimals = (parseFloat(approvalAmount) * Math.pow(10, degenDecimals)).toString();

console.log(`📊 Approval Analysis:`);
console.log(`   Amount: ${approvalAmount} DEGEN`);
console.log(`   Decimals: ${degenDecimals}`);
console.log(`   Raw Amount: ${approvalWithDecimals}`);
console.log('');

// Check what 36 DEGEN is in raw format  
const swapAmount = '36';
const swapWithDecimals = (parseFloat(swapAmount) * Math.pow(10, degenDecimals)).toString();

console.log(`📊 Swap Analysis:`);
console.log(`   Amount: ${swapAmount} DEGEN`);
console.log(`   Decimals: ${degenDecimals}`);
console.log(`   Raw Amount: ${swapWithDecimals}`);
console.log('');

console.log(`✅ Comparison:`);
console.log(`   Approved: ${approvalWithDecimals}`);
console.log(`   Needed:   ${swapWithDecimals}`);
console.log(`   Sufficient: ${BigInt(approvalWithDecimals) >= BigInt(swapWithDecimals)}`);
console.log('');

console.log('🔗 Check the actual approval on BaseScan:');
console.log('📱 https://basescan.org/tx/0xd0110c88189b66a6a6ae44b365f01887715f2540fef49b3f3c4fc5f31ae483e2');
console.log('');
console.log('🔍 Look for the "approve" function call and check the amount parameter');
