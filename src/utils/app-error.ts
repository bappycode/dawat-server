// Names the form field that is wrong, so the web form can show the message under that box
export type FieldError = { field: string; message: string };

export class AppError extends Error {
  statusCode: number;
  errors?: FieldError[];

  constructor(message: string, statusCode: number, errors?: FieldError[]) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}
