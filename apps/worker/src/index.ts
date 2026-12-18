// Always-on reminder service (TEC-05). The one-minute loop arrives in a later task.
const log = (message: string): void => {
  console.log(JSON.stringify({ message }));
};

const keepAlive = setInterval(() => {}, 60_000);

process.on('SIGTERM', () => {
  clearInterval(keepAlive);
  log('worker stopping');
  process.exit(0);
});

log('worker started');
