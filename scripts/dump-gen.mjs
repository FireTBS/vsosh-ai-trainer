const m = await import('../src/data/academy/gen.ts')
process.stdout.write(JSON.stringify(m.generated(Number(process.argv[2] ?? 120))))
