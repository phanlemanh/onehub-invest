// vocab-error.mjs — lỗi có tên của sổ từ vựng, dùng chung cho vocab-core.mjs và quyen-nguon.mjs.
export class VocabError extends Error {
  constructor(message, axis = null, code = null) {
    super(message);
    this.name = "VocabError";
    this.axis = axis;
    this.code = code;
  }
}
