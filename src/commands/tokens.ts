import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { getDexManagerForChain, type FormattedToken, type OKXDexManager } from '../okx-dex-manager.js';

export const data = new SlashCommandBuilder()
  .setName('tokens')
  .setDescription('Get supported tokens for trading on OKX DEX')
  .addSubcommand(subcommand =>
    subcommand
      .setName('list')
      .setDescription('List top supported tokens')
      .addStringOption(option =>
        option
          .setName('chain')
          .setDescription('Blockchain network')
          .setRequired(false)
          .addChoices(
            { name: 'Ethereum', value: '1' },
            { name: 'Base', value: '8453' },
            { name: 'Optimism', value: '10' },
            { name: 'xLayer', value: '196' },
            { name: 'BSC', value: '56' },
            { name: 'Polygon', value: '137' }
          )
      )
      .addIntegerOption(option =>
        option
          .setName('limit')
          .setDescription('Number of tokens to show (default: 20, max: 50)')
          .setRequired(false)
          .setMinValue(5)
          .setMaxValue(50)
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('search')
      .setDescription('Search for a specific token')
      .addStringOption(option =>
        option
          .setName('query')
          .setDescription('Token symbol or name to search for')
          .setRequired(true)
      )
      .addStringOption(option =>
        option
          .setName('chain')
          .setDescription('Blockchain network')
          .setRequired(false)
          .addChoices(
            { name: 'Ethereum', value: '1' },
            { name: 'Base', value: '8453' },
            { name: 'Optimism', value: '10' },
            { name: 'xLayer', value: '196' },
            { name: 'BSC', value: '56' },
            { name: 'Polygon', value: '137' }
          )
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('info')
      .setDescription('Get detailed information about a token')
      .addStringOption(option =>
        option
          .setName('token')
          .setDescription('Token symbol or contract address')
          .setRequired(true)
      )
      .addStringOption(option =>
        option
          .setName('chain')
          .setDescription('Blockchain network')
          .setRequired(false)
          .addChoices(
            { name: 'Ethereum', value: '1' },
            { name: 'Base', value: '8453' },
            { name: 'Optimism', value: '10' },
            { name: 'xLayer', value: '196' },
            { name: 'BSC', value: '56' },
            { name: 'Polygon', value: '137' }
          )
      )
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  const subcommand = interaction.options.getSubcommand();
  const chainIdStr = interaction.options.getString('chain') || '1';
  const chainId = parseInt(chainIdStr);

  await interaction.deferReply();

  try {
    const chainNames: { [key: number]: string } = {
      1: 'Ethereum',
      8453: 'Base',
      10: 'Optimism',
      196: 'xLayer',
      56: 'BSC',
      137: 'Polygon'
    };
    
    const chainName = chainNames[chainId] || `Chain ${chainId}`;
    const dexManager = getDexManagerForChain(chainId);

    switch (subcommand) {
      case 'list':
        await handleListTokens(interaction, dexManager, chainId, chainName);
        break;
      case 'search':
        await handleSearchTokens(interaction, dexManager, chainId, chainName);
        break;
      case 'info':
        await handleTokenInfo(interaction, dexManager, chainId, chainName);
        break;
      default:
        await interaction.editReply({ content: 'Unknown subcommand!' });
    }
  } catch (error) {
    console.error('Error in tokens command:', error);
    
    const errorEmbed = new EmbedBuilder()
      .setColor('#FF0000')
      .setTitle('❌ Error')
      .setDescription('Failed to fetch token information. Please try again later.')
      .addFields(
        { name: 'Error Details', value: error instanceof Error ? error.message : 'Unknown error', inline: false }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [errorEmbed] });
  }
}

async function handleListTokens(
  interaction: ChatInputCommandInteraction,
  dexManager: OKXDexManager,
  chainId: number,
  chainName: string
) {
  const limit = interaction.options.getInteger('limit') || 20;

  console.log(`📋 Fetching top ${limit} tokens for ${chainName}`);

  const tokens = await dexManager.getSupportedTokens();
  
  if (!tokens || tokens.length === 0) {
    const embed = new EmbedBuilder()
      .setColor('#FFA500')
      .setTitle('⚠️ No Tokens Found')
      .setDescription(`No supported tokens found for ${chainName}`)
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
    return;
  }

  // Sort tokens by symbol and take the requested limit
  const sortedTokens = tokens
    .sort((a: FormattedToken, b: FormattedToken) => a.symbol.localeCompare(b.symbol))
    .slice(0, limit);

  // Create token list
  let tokenList = '';
  sortedTokens.forEach((token: FormattedToken, index: number) => {
    tokenList += `**${index + 1}.** ${token.symbol} - ${token.name}\n`;
    tokenList += `    \`${token.contractAddress}\`\n`;
  });

  const embed = new EmbedBuilder()
    .setColor('#0099FF')
    .setTitle(`🪙 Top ${limit} Supported Tokens - ${chainName}`)
    .setDescription(tokenList.length > 4096 ? tokenList.substring(0, 4093) + '...' : tokenList)
    .addFields(
      { name: '📊 Total Available', value: tokens.length.toString(), inline: true },
      { name: '📋 Showing', value: sortedTokens.length.toString(), inline: true },
      { name: '⛓️ Chain', value: chainName, inline: true }
    )
    .setFooter({ text: 'Use /tokens search <symbol> to find specific tokens' })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}

async function handleSearchTokens(
  interaction: ChatInputCommandInteraction,
  dexManager: OKXDexManager,
  chainId: number,
  chainName: string
) {
  const query = interaction.options.getString('query')!;

  console.log(`🔍 Searching for tokens matching "${query}" on ${chainName}`);

  const tokens = await dexManager.getSupportedTokens();
  const searchQuery = query.toLowerCase();

  // Search tokens by symbol or name
  const matchingTokens = tokens.filter((token: FormattedToken) => 
    token.symbol.toLowerCase().includes(searchQuery) ||
    token.name.toLowerCase().includes(searchQuery)
  );

  if (matchingTokens.length === 0) {
    const embed = new EmbedBuilder()
      .setColor('#FFA500')
      .setTitle('🔍 No Matches Found')
      .setDescription(`No tokens found matching "${query}" on ${chainName}`)
      .addFields(
        { name: '💡 Search Tips', value: 'Try searching for:\n• Token symbol (e.g., "USDC", "ETH")\n• Token name (e.g., "Ethereum", "Circle")\n• Partial matches work too!', inline: false }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
    return;
  }

  // Sort by relevance (exact symbol match first, then by symbol length)
  const sortedMatches = matchingTokens.sort((a: FormattedToken, b: FormattedToken) => {
    const aExact = a.symbol.toLowerCase() === searchQuery;
    const bExact = b.symbol.toLowerCase() === searchQuery;
    
    if (aExact && !bExact) return -1;
    if (!aExact && bExact) return 1;
    
    return a.symbol.length - b.symbol.length;
  });

  // Take top 10 matches
  const topMatches = sortedMatches.slice(0, 10);

  let resultList = '';
  topMatches.forEach((token: FormattedToken, index: number) => {
    resultList += `**${index + 1}.** ${token.symbol} - ${token.name}\n`;
    resultList += `    📍 \`${token.contractAddress}\`\n`;
    resultList += `    🔢 Decimals: ${token.decimals}\n\n`;
  });

  const embed = new EmbedBuilder()
    .setColor('#00FF00')
    .setTitle(`🔍 Search Results for "${query}" - ${chainName}`)
    .setDescription(resultList)
    .addFields(
      { name: '📊 Matches Found', value: matchingTokens.length.toString(), inline: true },
      { name: '📋 Showing', value: topMatches.length.toString(), inline: true },
      { name: '⛓️ Chain', value: chainName, inline: true }
    )
    .setFooter({ text: 'Use /tokens info <symbol> for detailed token information' })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}

async function handleTokenInfo(
  interaction: ChatInputCommandInteraction,
  dexManager: OKXDexManager,
  chainId: number,
  chainName: string
) {
  const tokenInput = interaction.options.getString('token')!;

  console.log(`ℹ️ Getting info for token "${tokenInput}" on ${chainName}`);

  // Try to find the token
  const token = await dexManager.findTokenBySymbol(tokenInput) || 
                await dexManager.findTokenByAddress(tokenInput);

  if (!token) {
    const embed = new EmbedBuilder()
      .setColor('#FF0000')
      .setTitle('❌ Token Not Found')
      .setDescription(`Token "${tokenInput}" not found on ${chainName}`)
      .addFields(
        { name: '💡 Try This', value: '• Use `/tokens search <query>` to find similar tokens\n• Check if you\'re on the correct network\n• Verify the token symbol or address', inline: false }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
    return;
  }

  const embed = new EmbedBuilder()
    .setColor('#00FF00')
    .setTitle(`🪙 Token Information - ${token.symbol}`)
    .setThumbnail(token.logoUrl || null)
    .addFields(
      { name: '🏷️ Symbol', value: token.symbol, inline: true },
      { name: '📛 Name', value: token.name, inline: true },
      { name: '⛓️ Network', value: chainName, inline: true },
      { name: '📍 Contract Address', value: `\`${token.contractAddress}\``, inline: false },
      { name: '🔢 Decimals', value: token.decimals.toString(), inline: true },
      { name: '🆔 Chain ID', value: chainId.toString(), inline: true },
      { name: '🔗 OKX Support', value: '✅ Supported for trading', inline: true }
    )
    .setFooter({ text: `You can use "${token.symbol}" in swap commands` })
    .setTimestamp();

  // Add logo if available
  if (token.logoUrl) {
    embed.setThumbnail(token.logoUrl);
  }

  await interaction.editReply({ embeds: [embed] });
}
