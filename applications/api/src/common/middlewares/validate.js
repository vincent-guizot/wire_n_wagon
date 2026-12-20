export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function validate(schema, where = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[where]);
    if (!result.success) return next(result.error);
    req.valid = { ...(req.valid ?? {}), [where]: result.data };
    return next();
  };
}
