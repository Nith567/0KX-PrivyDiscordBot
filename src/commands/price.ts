import { SlashCommandBuilder } from "discord.js";

export const priceCommand = new SlashCommandBuilder()
  .setName("price")
  .setDescription("Get the current price of a trading pair from OKX")
  .addStringOption((option) =>
    option
      .setName("symbol")
      .setDescription("Trading pair symbol (e.g., BTC-USDT, ETH-USDT)")
      .setRequired(true)
  );
