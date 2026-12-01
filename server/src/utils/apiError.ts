export interface ErrorDetail {
  field: string;
  message: string;
}

export class ApiError extends Error {
  public statusCode: number;
  public code: string;
  public details?: ErrorDetail[];

  constructor(
    statusCode: number,
    message: string,
    code = "INTERNAL_SERVER_ERROR",
    details?: ErrorDetail[]
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static badRequest(message: string, code = "BAD_REQUEST", details?: ErrorDetail[]) {
    return new ApiError(400, message, code, details);
  }

  static unauthorized(message = "Tidak terautentikasi", code = "UNAUTHORIZED") {
    return new ApiError(401, message, code);
  }

  static forbidden(message = "Akses ditolak", code = "FORBIDDEN") {
    return new ApiError(403, message, code);
  }

  static notFound(message = "Resource tidak ditemukan", code = "NOT_FOUND") {
    return new ApiError(404, message, code);
  }

  static conflict(message: string, code = "CONFLICT", details?: ErrorDetail[]) {
    return new ApiError(409, message, code, details);
  }

  static unprocessableEntity(message: string, code = "BUSINESS_RULE_VIOLATION", details?: ErrorDetail[]) {
    return new ApiError(422, message, code, details);
  }

  static internal(message = "Terjadi kesalahan internal pada server", code = "INTERNAL_SERVER_ERROR") {
    return new ApiError(500, message, code);
  }
}

