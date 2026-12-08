import { createApp } from './app.js';
import { gameConfig, port } from './config.js';
import type { Store } from './store.js';

const store: Store = new Map();
const app = createApp(store, gameConfig);

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port} (house edge ${gameConfig.houseEdgeBps / 100}%)`);
});
