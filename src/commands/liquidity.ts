import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { getDexManagerForChain } from '../okx-dex-manager.js';

export const data = new SlashCommandBuilder()
  .setName('liquidity')
  .setDescription('Get supported liquidity sources (DEXs) from OKX aggregator')
  .addStringOption(option =>
    option
      .setName('chain')
      .setDescription('Blockchain network')
      .setRequired(false)
      .addChoices(
        { name: 'Ethereum', value: '1' },
        { name: 'Base', value: '8453' }
      )
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  try {
    const chainIdStr = interaction.options.getString('chain') || '8453';//Default to base
    const chainId = parseInt(chainIdStr);
    
    // Get chain name for display
    const chainNames: { [key: number]: string } = {
      1: 'Ethereum',
      8453: 'Base'
    };
    
    const chainName = chainNames[chainId] || `Chain ${chainId}`;
    
    // Get DEX manager for the chain
    const dexManager = getDexManagerForChain(chainId);
    
    console.log(`🔍 Fetching liquidity sources for ${chainName} (${chainId})`);
    
    // Get liquidity sources
    const sources = await dexManager.getLiquiditySources();
    
    if (!sources || sources.length === 0) {
      const embed = new EmbedBuilder()
        .setColor('#FFA500')
        .setTitle('⚠️ No Liquidity Sources Found')
        .setDescription(`No liquidity sources found for ${chainName}`)
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
      return;
    }
    
    // Format the sources for display
    const formattedSources = dexManager.formatLiquiditySources(sources);
    
    // Create embed with the formatted sources
    const embed = new EmbedBuilder()
      .setColor('#0099FF')
      .setTitle(`🔄 DEX Liquidity Sources - ${chainName}`)
      .setDescription(formattedSources.length > 4096 ? formattedSources.substring(0, 4093) + '...' : formattedSources)
      .addFields(
        { name: '📊 Total Sources', value: sources.length.toString(), inline: true },
        { name: '⛓️ Chain ID', value: chainId.toString(), inline: true },
        { name: '🔗 Network', value: chainName, inline: true }
      )
      .setFooter({ text: 'OKX DEX Aggregator automatically routes through these sources for optimal swaps' })
      .setTimestamp();

    // If description is too long, split into multiple embeds or use fields
    if (formattedSources.length > 4096) {
      const chunks = formattedSources.match(/.{1,4093}/g) || [];
      const embeds = chunks.map((chunk, index) => {
        const chunkEmbed = new EmbedBuilder()
          .setColor('#0099FF')
          .setDescription(chunk)
          .setTimestamp();
        
        if (index === 0) {
          chunkEmbed.setTitle(`🔄 DEX Liquidity Sources - ${chainName}`);
          chunkEmbed.addFields(
            { name: '📊 Total Sources', value: sources.length.toString(), inline: true },
            { name: '⛓️ Chain ID', value: chainId.toString(), inline: true },
            { name: '🔗 Network', value: chainName, inline: true }
          );
        }
        
        if (index === chunks.length - 1) {
          chunkEmbed.setFooter({ text: 'OKX DEX Aggregator automatically routes through these sources for optimal swaps' });
        }
        
        return chunkEmbed;
      });
      
      await interaction.editReply({ embeds: embeds.slice(0, 10) }); // Discord allows max 10 embeds
    } else {
      await interaction.editReply({ embeds: [embed] });
    }

  } catch (error) {
    console.error('Error fetching liquidity sources:', error);
    
    const errorEmbed = new EmbedBuilder()
      .setColor('#FF0000')
      .setTitle('❌ Error')
      .setDescription('Failed to fetch liquidity sources. Please try again later.')
      .addFields(
        { name: 'Error Details', value: error instanceof Error ? error.message : 'Unknown error', inline: false }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [errorEmbed] });
  }
}
