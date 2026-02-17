/**
 * Standard API Response Format
 */
const sendResponse = (
  res,
  statusCode = 200,
  message = 'Success',
  data = null,
  meta = {}
) => {
  const response = {
    success: statusCode < 400,
    statusCode,
    message,
    data,
    ...(Object.keys(meta).length > 0 && { meta }),
    timestamp: new Date().toISOString(),
  };

  return res.status(statusCode).json(response);
};

/**
 * Paginated Response
 */
const sendPaginatedResponse = (
  res,
  statusCode = 200,
  message = 'Success',
  data = [],
  pagination = {}
) => {
  const response = {
    success: statusCode < 400,
    statusCode,
    message,
    data,
    pagination: {
      currentPage: pagination.page || 1,
      pageSize: pagination.limit || 20,
      totalRecords: pagination.total || 0,
      totalPages: Math.ceil((pagination.total || 0) / (pagination.limit || 20)),
    },
    timestamp: new Date().toISOString(),
  };

  return res.status(statusCode).json(response);
};

/**
 * Error Response
 */
const sendErrorResponse = (
  res,
  statusCode = 500,
  message = 'Internal Server Error',
  errors = []
) => {
  const response = {
    success: false,
    statusCode,
    message,
    ...(errors.length > 0 && { errors }),
    timestamp: new Date().toISOString(),
  };

  return res.status(statusCode).json(response);
};

module.exports = {
  sendResponse,
  sendPaginatedResponse,
  sendErrorResponse,
};
