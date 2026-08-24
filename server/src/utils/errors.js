/** 构造带 HTTP 状态码的业务错误（统一错误中间件识别 status） */
export function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}
