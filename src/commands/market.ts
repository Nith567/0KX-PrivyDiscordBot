import { SlashCommandBuilder } from "discord.js";

export const marketCommand = new SlashCommandBuilder()
  .setName("market")
  .setDescription("Get top trading pairs and market overview from OKX");
