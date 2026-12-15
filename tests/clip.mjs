export const wave = Buffer.alloc(64044);
wave.write("RIFF");
wave.writeUInt32LE(wave.length - 8, 4);
wave.write("WAVEfmt ", 8);
for (const [offset, value] of [
  [16, 16],
  [20, 1],
  [22, 1],
  [32, 2],
  [34, 16],
])
  wave.writeUInt16LE(value, offset);
wave.writeUInt32LE(16000, 24);
wave.writeUInt32LE(32000, 28);
wave.write("data", 36);
wave.writeUInt32LE(64000, 40);
for (let i = 0; i < 32000; i++) wave.writeInt16LE(Math.round(500 * Math.sin(i * 0.17)), 44 + i * 2);
