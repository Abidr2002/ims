// Memungkinkan BigInt diserialisasi menjadi string secara otomatis pada JSON.stringify
declare global {
  interface BigInt {
    toJSON(): string;
  }
}

BigInt.prototype.toJSON = function () {
  return this.toString();
};

