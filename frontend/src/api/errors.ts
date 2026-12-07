// Every failure the API client reports uses this one error type,
// so components can show a message without knowing how fetch works.

export type ApiErrorKind =
  | 'network' // Flask could not be reached (server down, wrong address or CORS)
  | 'http' // Flask answered with an error status such as 404 or 503
  | 'invalid-json' // Flask answered 200, but the body was not valid JSON
  | 'invalid-response' // valid JSON, but not the shape we expected
  | 'unexpected' // anything else

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number | null
  // Names of the fields Flask rejected in a 400 response (for example "spanish").
  // Only the names are kept, never the server's messages; the form looks up
  // its own message for each known name and ignores unknown names.
  readonly rejectedFields: readonly string[]

  constructor(
    kind: ApiErrorKind,
    message: string,
    status: number | null = null,
    rejectedFields: readonly string[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
    this.rejectedFields = rejectedFields
  }
}
