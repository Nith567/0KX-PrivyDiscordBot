import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { getDexManagerForChain } from "../okx-dex-manager.js";

export const liquiditySourcesCommand = new SlashCommandBuilder()
  .setName("liquidity-sources")
  .setDescription("Show all DEX liquidity sources available on blockchain networks")
  .addStringOption(option =>
    option
      .setName('chain')
      .setDescription('Blockchain network (default: Base)')
      .setRequired(false)
      .addChoices(
        { name: 'Base', value: '8453' },
        { name: 'Ethereum', value: '1' },
        { name: 'BSC', value: '56' },
        { name: 'Polygon', value: '137' },
        { name: 'Arbitrum', value: '42161' },
        { name: 'Optimism', value: '10' }
      )
  );

export async function executeLiquiditySources(interaction: ChatInputCommandInteraction) {
  try {
    await interaction.deferReply();

    const chainIdStr = interaction.options.getString('chain') || '8453'; // Default to Base
    const chainId = parseInt(chainIdStr);
    
    // Get chain name for display
    const chainNames: { [key: number]: string } = {
      1: 'Ethereum',
      8453: 'Base',
      56: 'BSC',
      137: 'Polygon',
      42161: 'Arbitrum',
      10: 'Optimism'
    };
    
    const chainName = chainNames[chainId] || `Chain ${chainId}`;
    
    // Get DEX manager for the specific chain
    const dexManager = getDexManagerForChain(chainId);

    // Get liquidity sources from OKX DEX
    const liquiditySources = await dexManager.getLiquiditySources();
    
    if (liquiditySources.length === 0) {
      await interaction.editReply({
        content: `❌ No liquidity sources found for ${chainName} chain.`
      });
      return;
    }

    // Create embed
    const embed = new EmbedBuilder()
      .setTitle(`🏦 Available DEX Liquidity Sources - ${chainName}`)
      .setDescription(`These DEXs are aggregated by OKX for the best swap rates on ${chainName} chain`)
      .setColor(0x00ff99)
      .setFooter({ 
        text: `${liquiditySources.length} liquidity sources available on ${chainName}` 
      })
      .setTimestamp();

    // Add DEX fields (max 25 fields per embed)
    const maxSources = Math.min(liquiditySources.length, 24);
    
    for (let i = 0; i < maxSources; i++) {
      const source = liquiditySources[i];
      const dexName = source.name || source.id; // Use name if available, fallback to id
      embed.addFields({
        name: `${i + 1}. ${dexName}`,
        value: `**ID:** \`${source.id}\`${source.logo ? `\n[🔗 Logo](${source.logo})` : ''}`,
        inline: true
      });
    }

    // Add info about aggregation
    embed.addFields({
      name: "💡 How It Works",
      value: "OKX DEX aggregates liquidity from these sources to find the best rates for your swaps. " +
             "When you use `/swap`, OKX automatically routes through the most efficient DEXs.",
      inline: false
    });

    await interaction.editReply({ embeds: [embed] });

    // If there are more sources, send additional info
    if (liquiditySources.length > maxSources) {
      await interaction.followUp({
        content: `📋 **Additional DEXs:** ${liquiditySources.length - maxSources} more liquidity sources available.\n` +
                 `**Total:** ${liquiditySources.length} DEX integrations on ${chainName} chain.`
      });
    }

    // Add usage examples
    await interaction.followUp({
      content: `**🚀 Ready to swap on ${chainName}?** Try these commands:\n` +
               "• `/swap 24 degen to usdc` - Swap DEGEN to USDC\n" +
               "• `/swap 0.1 eth to degen` - Swap ETH to DEGEN\n" +
               "• `/supported-tokens` - See all available tokens\n\n" +
               `**✨ OKX automatically finds the best route across all ${liquiditySources.length} DEXs on ${chainName}!**`
    });

  } catch (error) {
    console.error("Liquidity sources error:", error);
    await interaction.editReply({
      content: `❌ Failed to fetch liquidity sources: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }
}
