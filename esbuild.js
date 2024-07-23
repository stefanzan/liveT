const esbuild = require('esbuild');

const args = process.argv.slice(2);
const watch = args.includes('--watch');

const options = {
  entryPoints: ['./src/extension.ts'],
  bundle: true,
  outdir: 'dist',
  platform: 'node',
  external: ['vscode']
};

async function build() {
  if (watch) {
    const ctx = await esbuild.context(options);
    await ctx.watch();
    console.log('Watching for changes...');
  } else {
    await esbuild.build(options);
  }
}

build().catch(() => process.exit(1));
