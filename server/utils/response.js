function sendSuccess(res, status, message, data) {
  const body = { success: true, message };
  if (data !== undefined) body.data = data;
  return res.status(status).json(body);
}

function sendError(res, status, message) {
  return res.status(status).json({ success: false, message });
}

module.exports = { sendSuccess, sendError };
