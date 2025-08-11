import { SlashCommandBuilder } from "discord.js";

export const gasCommand = new SlashCommandBuilder()
  .setName("gas")
  .setDescription("Get current gas prices for a specific blockchain")
  .addStringOption((option) =>
    option
      .setName("chain")
      .setDescription("Chain ID (1 for Ethereum, 56 for BSC, 137 for Polygon)")
      .setRequired(false)
  );
