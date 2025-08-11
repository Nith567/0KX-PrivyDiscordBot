import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { getDexManagerForChain } from '../okx-dex-manager.js';

export const data = new SlashCommandBuilder()
  .setName('swap')
  .setDescription('Get a swap quote between two tokens using OKX DEX')
  .addStringOption(option =>
    option
      .setName('from')
      .setDescription('Token to swap from (symbol like USDC or contract address)')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('to')
      .setDescription('Token to swap to (symbol like ETH or contract address)')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('amount')
      .setDescription('Amount to swap')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('chain')
      .setDescription('Blockchain network')
      .setRequired(false)
      .addChoices(
        { name: 'Ethereum', value: '1' },
        { name: 'Base', value: '8453' }
      )
  )
  .addStringOption(option =>
    option
      .setName('slippage')
      .setDescription('Slippage tolerance (default: 0.5%)')
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('wallet')
      .setDescription('Your wallet address (for accurate quote)')
      .setRequired(false)
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  try {
    const fromToken = interaction.options.getString('from')!;
    const toToken = interaction.options.getString('to')!;
    const amount = interaction.options.getString('amount')!;
    const chainIdStr = interaction.options.getString('chain') || '1';
    const slippage = interaction.options.getString('slippage') || '0.5';
    const walletAddress = interaction.options.getString('wallet') || '0x0000000000000000000000000000000000000000';

    const chainId = parseInt(chainIdStr);
    
    const chainNames: { [key: number]: string } = {
      1: 'Ethereum',
      8453: 'Base',
      10: 'Optimism',
      196: 'xLayer',
      56: 'BSC',
      137: 'Polygon'
    };
    
    const chainName = chainNames[chainId] || `Chain ${chainId}`;
    
    console.log(`🔄 Getting swap quote: ${amount} ${fromToken} → ${toToken} on ${chainName}`);
    
    // Get DEX manager for the chain
    const dexManager = getDexManagerForChain(chainId);
    
    // Get swap quote (this will automatically resolve token symbols)
    const quote = await dexManager.getSwapQuote(
      fromToken,
      toToken,
      amount,
      walletAddress,
      slippage
    );
    
    // Get the resolved tokens for display
    const fromTokenInfo = await dexManager.findTokenBySymbol(fromToken) || 
                          await dexManager.findTokenByAddress(fromToken);
    const toTokenInfo = await dexManager.findTokenBySymbol(toToken) || 
                        await dexManager.findTokenByAddress(toToken);
    
    if (!fromTokenInfo || !toTokenInfo) {
      const embed = new EmbedBuilder()
        .setColor('#FF0000')
        .setTitle('❌ Token Not Found')
        .setDescription('One or both tokens are not supported on this network')
        .addFields(
          { name: 'From Token', value: fromToken, inline: true },
          { name: 'To Token', value: toToken, inline: true },
          { name: 'Network', value: chainName, inline: true }
        )
        .setFooter({ text: 'Use /tokens search to find supported tokens' })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
      return;
    }
    
    // Format amounts for display
    const fromAmountFormatted = dexManager.formatTokenAmount(quote.fromTokenAmount, fromTokenInfo.decimals);
    const toAmountFormatted = dexManager.formatTokenAmount(quote.toTokenAmount, toTokenInfo.decimals);
    const minReceiveFormatted = dexManager.formatTokenAmount(quote.minReceiveAmount, toTokenInfo.decimals);
    
    // Calculate price impact and exchange rate
    const fromAmountFloat = parseFloat(fromAmountFormatted);
    const toAmountFloat = parseFloat(toAmountFormatted);
    const exchangeRate = fromAmountFloat > 0 ? toAmountFloat / fromAmountFloat : 0;
    
    const embed = new EmbedBuilder()
      .setColor('#00FF00')
      .setTitle('💱 Swap Quote from OKX DEX')
      .setDescription(`Best route found for swapping **${fromTokenInfo.symbol}** to **${toTokenInfo.symbol}** on ${chainName}`)
      .addFields(
        { name: '📤 From', value: `${fromAmountFormatted} ${fromTokenInfo.symbol}`, inline: true },
        { name: '📥 To', value: `${toAmountFormatted} ${toTokenInfo.symbol}`, inline: true },
        { name: '📈 Rate', value: `1 ${fromTokenInfo.symbol} = ${exchangeRate.toFixed(6)} ${toTokenInfo.symbol}`, inline: true },
        { name: '🛡️ Min Receive', value: `${minReceiveFormatted} ${toTokenInfo.symbol}`, inline: true },
        { name: '📊 Slippage', value: `${slippage}%`, inline: true },
        { name: '⛽ Est. Gas', value: quote.estimateGasFee || 'N/A', inline: true },
        { name: '🔗 Router', value: `\`${quote.routerAddress}\``, inline: false },
        { name: '⛓️ Network', value: chainName, inline: true },
        { name: '🆔 Chain ID', value: chainId.toString(), inline: true }
      )
      .setFooter({ text: 'Quote only. To execute: Fund your Privy wallet and use wallet commands.' })
      .setTimestamp();

    // Add token logos if available
    if (fromTokenInfo.logoUrl) {
      embed.setThumbnail(fromTokenInfo.logoUrl);
    }
    
    await interaction.editReply({ embeds: [embed] });

  } catch (error) {
    console.error('Error getting swap quote:', error);
    
    const errorEmbed = new EmbedBuilder()
      .setColor('#FF0000')
      .setTitle('❌ Error Getting Swap Quote')
      .setDescription('Failed to get swap quote. Please check your inputs and try again.')
      .addFields(
        { name: 'Error Details', value: error instanceof Error ? error.message : 'Unknown error', inline: false },
        { name: '💡 Tips', value: '• Check token symbols or addresses\n• Verify the network is correct\n• Try with a different amount\n• Use `/tokens search` to find valid tokens', inline: false }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [errorEmbed] });
  }
}
