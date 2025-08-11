import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { baseDexManager } from "../okx-dex-manager.js";

export const supportedTokensCommand = new SlashCommandBuilder()
  .setName("supported-tokens")
  .setDescription("Show all tokens supported by OKX DEX on Base chain")
  .addStringOption((option) =>
    option
      .setName("search")
      .setDescription("Search for specific tokens (optional)")
      .setRequired(false)
  );

export async function executeSupportedTokens(interaction: ChatInputCommandInteraction) {
  try {
    await interaction.deferReply();

    const searchQuery = interaction.options.getString("search")?.toLowerCase();

    // Get supported tokens from OKX DEX
    const supportedTokens = await baseDexManager.getSupportedTokens();
    
    let tokensToShow = supportedTokens;
    
    // Filter by search query if provided
    if (searchQuery) {
      tokensToShow = supportedTokens.filter(token => 
        token.symbol.toLowerCase().includes(searchQuery) ||
        token.name.toLowerCase().includes(searchQuery)
      );
      
      if (tokensToShow.length === 0) {
        await interaction.editReply({
          content: `❌ No tokens found matching "${searchQuery}". Try a different search term.`
        });
        return;
      }
    }

    // Sort tokens by symbol
    tokensToShow.sort((a, b) => a.symbol.localeCompare(b.symbol));

    // Create embeds (Discord has 25 field limit per embed)
    const embedsData = [];
    const itemsPerEmbed = 20;
    
    for (let i = 0; i < tokensToShow.length; i += itemsPerEmbed) {
      const chunk = tokensToShow.slice(i, i + itemsPerEmbed);
      
      const embed = new EmbedBuilder()
        .setTitle(searchQuery ? `🔍 Search Results: "${searchQuery}"` : "💰 Supported Tokens on Base")
        .setColor(0x0099ff)
        .setFooter({ 
          text: `${tokensToShow.length} total tokens • Page ${Math.floor(i/itemsPerEmbed) + 1}/${Math.ceil(tokensToShow.length/itemsPerEmbed)}` 
        });

      // Add token fields
      chunk.forEach(token => {
        const tokenInfo = `**${token.symbol}** (${token.decimals} decimals)\n` +
                         `\`${token.contractAddress.substring(0, 8)}...\``;
        embed.addFields({
          name: token.name || token.symbol,
          value: tokenInfo,
          inline: true
        });
      });

      embedsData.push(embed);
    }

    // Send first embed
    await interaction.editReply({ embeds: [embedsData[0]] });

    // Send additional embeds if needed
    if (embedsData.length > 1) {
      for (let i = 1; i < embedsData.length; i++) {
        await interaction.followUp({ embeds: [embedsData[i]] });
      }
    }

    // Add usage example if no search
    if (!searchQuery && tokensToShow.length > 0) {
      const examples = [
        "`24 degen to usdc`",
        "`0.1 eth to degen`", 
        "`100 usdc to degen`",
        "`5 degen to eth`"
      ];
      
      await interaction.followUp({
        content: "**💡 Swap Examples:**\n" + 
                 examples.map(ex => `• \`/swap ${ex}\``).join('\n') + 
                 "\n\n**📝 Format:** `/swap [amount] [from_token] to [to_token]`"
      });
    }

  } catch (error) {
    console.error("Supported tokens error:", error);
    await interaction.editReply({
      content: `❌ Failed to fetch supported tokens: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }
}
