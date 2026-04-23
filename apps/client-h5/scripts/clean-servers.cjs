const fs = require('fs');
const path = require('path');

const targets = [
  path.join(process.cwd(), 'src', 'servers', 'api'),
  path.join(process.cwd(), 'src', 'servers', 'index.ts'),
];

targets.forEach((target) => {
  fs.rmSync(target, { recursive: true, force: true });
});
