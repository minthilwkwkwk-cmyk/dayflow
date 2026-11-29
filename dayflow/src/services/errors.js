/** Galat validasi dengan pesan per field (dipakai form tugas & kategori). */
export class ValidationError extends Error {
  constructor(errors, message = 'Data tidak valid.') {
    super(message);
    this.errors = errors;
  }
}
