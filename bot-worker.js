const mineflayer = require('mineflayer');

const HOST = process.env.MC_HOST || 'aternossmpAT.aternos.me';
const PORT = Number(process.env.MC_PORT || 25565);
const AUTH = process.env.MC_AUTH || 'offline';
const VERSION = process.env.MC_VERSION || false;
const REPORT_BOT_NAME = process.env.REPORT_BOT_NAME || 'Site_Report';
const MARKET_BOT_NAME = process.env.MARKET_BOT_NAME || 'Site_Market';

let queue = Promise.resolve();

function enqueueBotTask(task) {
  const run = queue.then(() => runOneTask(task));
  // Keep the queue usable even if one task fails.
  queue = run.catch(() => {});
  return run;
}

function runOneTask(task) {
  return new Promise((resolve, reject) => {
    const botName = task.bot === 'report' ? REPORT_BOT_NAME : MARKET_BOT_NAME;
    const command = task.bot === 'report'
      ? `/report ${task.target} ${task.reason}`
      : `/report ${task.product} ${task.username}`;

    console.log(`[${botName}] Connecting to ${HOST}:${PORT}`);
    let bot;
    let finished = false;
    let commandSent = false;

    const timeout = setTimeout(() => finish(new Error('Minecraft bot connection timed out')), 25000);

    function finish(error) {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      try { if (bot && bot.quit) bot.quit('Task complete'); } catch (_) {}
      if (error) reject(error);
      else resolve();
    }

    try {
      bot = mineflayer.createBot({
        host: HOST,
        port: PORT,
        username: botName,
        auth: AUTH,
        version: VERSION
      });
    } catch (err) {
      return finish(err);
    }

    bot.once('login', () => console.log(`[${botName}] Logged in`));
    bot.once('spawn', () => {
      if (commandSent || finished) return;
      commandSent = true;
      console.log(`[${botName}] Sending configured report command`);
      bot.chat(command);
      // Give the server a moment to process the command before disconnecting.
      setTimeout(() => finish(), 1800);
    });

    bot.on('kicked', reason => {
      console.error(`[${botName}] Kicked:`, reason);
      finish(new Error('Bot was kicked by the server'));
    });
    bot.on('error', err => {
      console.error(`[${botName}] Error:`, err.message);
      finish(err);
    });
    bot.on('end', () => {
      if (!finished && !commandSent) finish(new Error('Connection ended before spawn'));
    });
  });
}

module.exports = { enqueueBotTask };
