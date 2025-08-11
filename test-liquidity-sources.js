import { baseDexManager } from './dist/okx-dex-manager.js';

async function testLiquiditySources() {
  try {
    console.log('🔍 Testing liquidity sources...');
    
    const sources = await baseDexManager.getLiquiditySources();
    
    console.log(`📊 Found ${sources.length} liquidity sources:`);
    console.log('');
    
    sources.slice(0, 10).forEach((source, index) => {
      console.log(`${index + 1}. ${JSON.stringify(source, null, 2)}`);
      console.log('---');
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

testLiquiditySources();
